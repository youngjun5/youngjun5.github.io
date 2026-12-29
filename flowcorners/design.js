"use strict";
const sizes = {
  wide: [1920, 1080],
  portrait: [1080, 1350],
  square: [1080, 1080],
};
const formats = {
  wide: "발표 · 16:9",
  portrait: "캐러셀 · 4:5",
  square: "정사각 · 1:1",
};
const palettes = {
  ink: ["차콜", "#20251f", "#faf8ed", "#d4a77c"],
  paper: ["페이퍼", "#f7f2e7", "#24281f", "#99623e"],
  clay: ["테라코타", "#91452e", "#fff5e8", "#f1c495"],
  forest: ["포레스트", "#314c41", "#fcf8e8", "#bace9f"],
};
const slideLayouts = {
  split: "이미지 분할",
  photo: "사진 전면",
  type: "텍스트 중심",
};
const designViews = new Map(),
  imageLoads = new Map(),
  exportScripts = new Map();
function newPage(source = {}) {
  return {
    id: crypto.randomUUID(),
    title: (source.title || "새 페이지").slice(0, 180),
    body: (source.action || source.body || "").slice(0, 1600),
    image: source.image || "",
    credit:
      [source.credit, source.rights]
        .filter(Boolean)
        .join(" · ")
        .slice(0, 600) ||
      (source.image?.startsWith("/media/") ? "NASA / Apollo" : ""),
    source: source.url || "",
    layout: source.image ? "split" : "type",
    position: 48,
    crop: 50,
  };
}
function assetsForPages() {
  return [...current.shots, ...current.cards];
}
function deckState() {
  const s = designViews.get(current.id) || { file: null, page: null };
  designViews.set(current.id, s);
  return s;
}
function selectOptions(values, chosen) {
  return Object.entries(values)
    .map(
      ([k, n]) =>
        '<option value="' +
        escapeHtml(k) +
        '" ' +
        (k === chosen ? "selected" : "") +
        ">" +
        escapeHtml(n) +
        "</option>",
    )
    .join("");
}
function themeOptions(theme) {
  return selectOptions(
    Object.fromEntries(Object.entries(palettes).map(([k, v]) => [k, v[0]])),
    theme,
  );
}
function fileDialog(existing = null, format = "wide") {
  const sources = assetsForPages();
  const name =
    existing?.name ||
    current.name + (format === "wide" ? " 피치덱" : " 캐러셀");
  let fields =
    input("designName", "디자인 이름", name, 120) +
    '<div class="row"><div><label for="designFormat">화면 비율</label><select id="designFormat">' +
    selectOptions(formats, existing?.format || format) +
    '</select></div><div><label for="designTheme">색상 테마</label><select id="designTheme">' +
    themeOptions(existing?.theme || "ink") +
    "</select></div></div>";
  if (!existing)
    fields +=
      '<fieldset class="source-pick"><legend>페이지로 가져올 보드 자료</legend>' +
      sources
        .map(
          (s, i) =>
            '<label><input type="checkbox" value="' +
            i +
            '" ' +
            (i < 12 && (current.shots.includes(s) || !current.shots.length)
              ? "checked"
              : "") +
            ">" +
            escapeHtml(s.title) +
            "</label>",
        )
        .join("") +
      "</fieldset>";
  modal(
    existing ? "디자인 설정" : "보드에서 디자인 만들기",
    fields,
    existing ? "설정 저장" : "디자인 만들기",
    async () => {
      const title = $("designName").value.trim();
      if (!title) throw Error("이름을 입력해 주세요.");
      const file = existing
        ? structuredClone(existing)
        : { id: crypto.randomUUID(), slides: [] };
      Object.assign(file, {
        name: title,
        format: $("designFormat").value,
        theme: $("designTheme").value,
      });
      if (!existing) {
        const picked = [
          ...$("fields").querySelectorAll("input[type=checkbox]:checked"),
        ].map((e) => sources[Number(e.value)]);
        if (picked.length > 79)
          throw Error("표지를 포함해 80페이지까지 만들 수 있습니다.");
        const cover = newPage(picked.find((s) => s.image) || {});
        Object.assign(cover, {
          title: current.name,
          body: "",
          layout: cover.image ? "photo" : "type",
          position: 76,
        });
        file.slides = [cover, ...picked.map((s) => newPage(s))];
      }
      deckState().file = file.id;
      if (!existing) deckState().page = file.slides[0].id;
      await saveDeck(file);
      notice(
        existing
          ? "디자인 설정을 저장했습니다."
          : "보드 자료로 디자인을 만들었습니다.",
      );
    },
  );
}
async function saveDeck(deck) {
  const decks = current.decks || [],
    exists = decks.some((d) => d.id === deck.id);
  await persist({
    ...current,
    decks: exists
      ? decks.map((d) => (d.id === deck.id ? deck : d))
      : [...decks, deck],
  });
}
function loadPhoto(url) {
  if (!imageLoads.has(url)) {
    const img = new Image();
    img.src = url;
    imageLoads.set(
      url,
      img
        .decode()
        .then(() => img)
        .catch((e) => {
          imageLoads.delete(url);
          throw Error("페이지 이미지를 불러오지 못했습니다.");
        }),
    );
    if (imageLoads.size > 30) imageLoads.delete(imageLoads.keys().next().value);
  }
  return imageLoads.get(url);
}
function wrap(ctx, str, limit) {
  const rows = [];
  for (const para of str.trim().split(/\r?\n/)) {
    if (!para) {
      rows.push("");
      continue;
    }
    let line = "";
    for (const token of para.match(/\s+|[^\s]+/gu) || []) {
      if (line && ctx.measureText(line + token).width > limit) {
        rows.push(line.trimEnd());
        line = "";
      }
      if (!line && !token.trim()) continue;
      if (ctx.measureText(token).width <= limit) {
        line += token;
        continue;
      }
      for (const ch of token) {
        if (line && ctx.measureText(line + ch).width > limit) {
          rows.push(line);
          line = "";
        }
        line += ch;
      }
    }
    if (line) rows.push(line.trimEnd());
  }
  return rows;
}
function buildLayout(ctx, deck, page) {
  const [w, h] = sizes[deck.format],
    small = Math.min(w, h),
    t = palettes[deck.theme];
  const split = page.layout === "split" && page.image,
    vertical = deck.format !== "wide",
    photo = page.layout === "photo" && page.image;
  let imageBox = null,
    textX = w * 0.07,
    textTop = h * 0.09,
    textW = w * 0.86,
    textH = h * 0.78;
  if (photo) imageBox = { x: 0, y: 0, w, h };
  if (split) {
    if (vertical) {
      imageBox = { x: 0, y: 0, w, h: h * 0.48 };
      textTop = h * 0.52;
      textH = h * 0.38;
    } else {
      imageBox = { x: w * 0.51, y: 0, w: w * 0.49, h };
      textW = w * 0.385;
      textX = w * 0.06;
    }
  }
  const fg = photo ? "#fffdf6" : t[2],
    accent = photo ? "#fffdf6" : t[3];
  let titleRows, bodyRows, titleSize, bodySize, used;
  const typeface = '"Apple SD Gothic Neo","Malgun Gothic",Inter,sans-serif';
  for (let step = 0; step <= 35; step++) {
    const scale = 1 - step * 0.023;
    titleSize = Math.round(small * (photo ? 0.089 : 0.073) * scale);
    bodySize = Math.round(small * 0.032 * scale);
    ctx.font = "700 " + titleSize + "px " + typeface;
    titleRows = page.title ? wrap(ctx, page.title, textW) : [];
    ctx.font = "400 " + bodySize + "px " + typeface;
    bodyRows = page.body ? wrap(ctx, page.body, textW) : [];
    used =
      titleRows.length * titleSize * 1.23 +
      bodyRows.length * bodySize * 1.53 +
      (bodyRows.length && titleRows.length ? small * 0.024 : 0);
    if (used <= textH) break;
  }
  const y = textTop + (Math.max(0, textH - used) * page.position) / 100;
  const rows = [];
  function add(lines, size, lineH, top, bold, color) {
    if (lines.length)
      rows.push({
        lines,
        size,
        lineH,
        x: textX,
        y: top,
        width: textW,
        bold,
        color,
      });
  }
  add(titleRows, titleSize, titleSize * 1.23, y, true, fg);
  add(
    bodyRows,
    bodySize,
    bodySize * 1.53,
    y +
      titleRows.length * titleSize * 1.23 +
      (titleRows.length ? small * 0.024 : 0),
    false,
    fg,
  );
  return {
    w,
    h,
    background: t[1],
    imageBox,
    photo,
    rows,
    typeface,
    fg,
    accent,
    overflow: used > textH,
  };
}
async function paintPage(canvas, deck, page, drawText = true) {
  const [w, h] = sizes[deck.format];
  const photo =
    page.image && page.layout !== "type" ? await loadPhoto(page.image) : null;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  const layout = buildLayout(ctx, deck, page);
  ctx.fillStyle = layout.background;
  ctx.fillRect(0, 0, w, h);
  if (photo && layout.imageBox) {
    const b = layout.imageBox,
      scale = Math.max(b.w / photo.width, b.h / photo.height),
      cw = b.w / scale,
      ch = b.h / scale;
    ctx.drawImage(
      photo,
      ((photo.width - cw) * page.crop) / 100,
      ((photo.height - ch) * page.crop) / 100,
      cw,
      ch,
      b.x,
      b.y,
      b.w,
      b.h,
    );
    if (layout.photo) {
      ctx.fillStyle = "rgba(8,14,12,.30)";
      ctx.fillRect(0, 0, w, h);
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "rgba(9,16,12,.05)");
      grad.addColorStop(1, "rgba(9,16,12,.74)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
  }
  if (drawText) {
    ctx.textBaseline = "top";
    for (const r of layout.rows) {
      ctx.font = (r.bold ? "700 " : "400 ") + r.size + "px " + layout.typeface;
      ctx.fillStyle = r.color;
      r.lines.forEach((line, i) => ctx.fillText(line, r.x, r.y + i * r.lineH));
    }
  }
  return layout;
}
function preview(canvas, deck, page) {
  const token = crypto.randomUUID();
  canvas.dataset.paint = token;
  const temp = document.createElement("canvas");
  paintPage(temp, deck, page)
    .then(() => {
      if (canvas.dataset.paint !== token || !canvas.isConnected) return;
      canvas.width = temp.width;
      canvas.height = temp.height;
      canvas.getContext("2d").drawImage(temp, 0, 0);
      canvas.dataset.ready = "yes";
    })
    .catch((e) => notice(e.message));
}
function drawDesign(c) {
  const decks = current.decks || [],
    s = deckState();
  const deck = decks.find((d) => d.id === s.file) || decks[0];
  if (!deck) {
    const photo = assetsForPages().find((x) => x.image)?.image;
    c.innerHTML =
      '<section class="design-landing"><div><h2>보드에서 디자인 만들기</h2><p>컷과 레퍼런스를 선택해 발표 자료나 캐러셀로 편집하세요.</p><div class="actions"><button id="makeWide" class="primary">발표 자료 만들기</button><button id="makePortrait" class="outline">캐러셀 만들기</button></div></div>' +
      (photo
        ? '<figure><img src="' +
          escapeHtml(photo) +
          '" alt="현재 프로젝트의 첫 번째 레퍼런스"></figure>'
        : "") +
      "</section>";
    $("makeWide").onclick = () => fileDialog(null, "wide");
    $("makePortrait").onclick = () => fileDialog(null, "portrait");
    return;
  }
  s.file = deck.id;
  const page = deck.slides.find((p) => p.id === s.page) || deck.slides[0];
  s.page = page.id;
  const idx = deck.slides.indexOf(page);
  c.innerHTML =
    '<section class="designer"><div class="design-bar"><div class="design-title"><select id="deckPick" aria-label="디자인 파일">' +
    decks
      .map(
        (d) =>
          '<option value="' +
          d.id +
          '" ' +
          (d.id === deck.id ? "selected" : "") +
          ">" +
          escapeHtml(d.name) +
          "</option>",
      )
      .join("") +
    "</select><small>" +
    formats[deck.format] +
    " · " +
    deck.slides.length +
    '페이지</small></div><div class="actions"><button class="outline" id="deckNew">새 디자인</button><button class="outline" id="deckSettings">설정</button><button class="outline" id="present">발표 ▶</button><button class="primary" id="exportDeck">내보내기 ↗</button></div></div><div class="design-work"><div class="page-strip" aria-label="페이지 목록">' +
    deck.slides
      .map(
        (p, i) =>
          '<button data-page="' +
          p.id +
          '" class="' +
          (p === page ? "sel" : "") +
          '" aria-label="' +
          (i + 1) +
          "페이지 " +
          escapeHtml(p.title) +
          '"><small>' +
          num(i + 1) +
          "</small><span>" +
          escapeHtml(p.title || "빈 페이지") +
          "</span></button>",
      )
      .join("") +
    '<button id="pageNew">＋ 페이지 추가</button></div><div class="page-wrap"><button class="page-screen" id="pageEditCanvas" aria-label="현재 페이지 편집"><canvas id="pageCanvas"></canvas></button></div></div><div class="design-bottom"><span>' +
    num(idx + 1) +
    " / " +
    num(deck.slides.length) +
    '</span><div class="actions"><button class="outline" id="pageUp" ' +
    (idx === 0 ? "disabled" : "") +
    '>앞으로</button><button class="outline" id="pageDown" ' +
    (idx === deck.slides.length - 1 ? "disabled" : "") +
    '>뒤로</button><button class="outline" id="pageDuplicate">복제</button><button class="outline" id="pageDelete" ' +
    (deck.slides.length === 1 ? "disabled" : "") +
    '>삭제</button><button class="primary" id="pageEdit">페이지 편집</button></div></div></section>';
  preview($("pageCanvas"), deck, page);
  $("deckPick").onchange = (e) => {
    s.file = e.target.value;
    s.page = null;
    render();
  };
  c.querySelector(".page-strip").onclick = (e) => {
    const b = e.target.closest("[data-page]");
    if (b) {
      s.page = b.dataset.page;
      render();
    }
  };
  $("pageNew").onclick = () => editPage(deck, null);
  $("pageEditCanvas").onclick = $("pageEdit").onclick = () =>
    editPage(deck, page);
  $("deckNew").onclick = () => fileDialog(null);
  $("deckSettings").onclick = () => fileDialog(deck);
  $("present").onclick = () => presentDeck(deck, idx);
  $("exportDeck").onclick = () => exportDialog(deck);
  async function move(to) {
    const pages = deck.slides.slice();
    pages.splice(to, 0, ...pages.splice(idx, 1));
    await saveDeck({ ...deck, slides: pages });
  }
  $("pageUp").onclick = () => move(idx - 1).catch((e) => notice(e.message));
  $("pageDown").onclick = () => move(idx + 1).catch((e) => notice(e.message));
  $("pageDuplicate").onclick = async () => {
    const copy = { ...page, id: crypto.randomUUID() };
    const slides = deck.slides.slice();
    slides.splice(idx + 1, 0, copy);
    s.page = copy.id;
    try {
      await saveDeck({ ...deck, slides });
    } catch (e) {
      notice(e.message);
    }
  };
  $("pageDelete").onclick = async () => {
    if (!confirm("이 디자인에서 현재 페이지를 삭제할까요?")) return;
    try {
      s.page = deck.slides[idx === 0 ? 1 : idx - 1].id;
      await saveDeck({
        ...deck,
        slides: deck.slides.filter((p) => p.id !== page.id),
      });
    } catch (e) {
      notice(e.message);
    }
  };
}
function editPage(deck, original) {
  let page = original ? { ...original } : newPage();
  const sources = assetsForPages(),
    imgs = sources.filter((x) => x.image);
  if (page.image && !imgs.some((x) => x.image === page.image))
    imgs.push({
      title: "현재 이미지",
      image: page.image,
      credit: page.credit,
      url: page.source,
    });
  let fields =
    '<div class="page-modal"><div class="edit-preview"><canvas id="editCanvas"></canvas></div><div class="page-inputs">';
  if (!original)
    fields +=
      '<label for="pageFrom">보드 자료 가져오기</label><select id="pageFrom"><option value="">빈 페이지</option>' +
      sources
        .map(
          (o, i) =>
            '<option value="' + i + '">' + escapeHtml(o.title) + "</option>",
        )
        .join("") +
      "</select>";
  fields +=
    input("pageTitle", "제목", page.title, 180) +
    area("pageBody", "본문", page.body, 4, 1600) +
    '<label for="pageLayout">레이아웃</label><select id="pageLayout">' +
    selectOptions(slideLayouts, page.layout) +
    '</select><label for="pageImage">이미지</label><select id="pageImage"><option value="">이미지 없음</option>' +
    imgs
      .map(
        (o, i) =>
          '<option value="' +
          i +
          '" ' +
          (o.image === page.image ? "selected" : "") +
          ">" +
          escapeHtml(o.title) +
          "</option>",
      )
      .join("") +
    '</select><div class="row"><div><label for="textPos">글 세로 위치</label><input id="textPos" type="range" min="0" max="100" value="' +
    page.position +
    '"></div><div><label for="cropPos">이미지 초점</label><input id="cropPos" type="range" min="0" max="100" value="' +
    page.crop +
    '"></div></div></div></div>';
  function values() {
    return {
      ...page,
      title: $("pageTitle").value,
      body: $("pageBody").value,
      layout: $("pageLayout").value,
      position: +$("textPos").value,
      crop: +$("cropPos").value,
    };
  }
  modal(
    original ? "페이지 편집" : "페이지 추가",
    fields,
    "페이지 저장",
    async () => {
      const changed = values();
      if (!changed.title.trim() && !changed.body.trim() && !changed.image)
        throw Error("이미지 또는 글을 입력해 주세요.");
      const slides = original
        ? deck.slides.map((p) => (p.id === original.id ? changed : p))
        : [...deck.slides, changed];
      deckState().page = changed.id;
      await saveDeck({ ...deck, slides });
    },
  );
  dlg.classList.add("page-dialog");
  cleanUp = () => dlg.classList.remove("page-dialog");
  function redraw() {
    preview($("editCanvas"), deck, values());
  }
  $("pageImage").onchange = (e) => {
    const pic = e.target.value === "" ? null : imgs[+e.target.value];
    page.image = pic?.image || "";
    page.credit =
      [pic?.credit, pic?.rights].filter(Boolean).join(" · ").slice(0, 600) ||
      (page.image.startsWith("/media/") ? "NASA / Apollo" : "");
    page.source = pic?.url || "";
    redraw();
  };
  if (!original)
    $("pageFrom").onchange = (e) => {
      if (e.target.value === "") return;
      const src = sources[+e.target.value],
        filled = newPage(src);
      page = { ...filled, id: page.id };
      $("pageTitle").value = page.title;
      $("pageBody").value = page.body;
      $("pageLayout").value = page.layout;
      const i = imgs.findIndex((x) => x.image === page.image);
      $("pageImage").value = i < 0 ? "" : String(i);
      redraw();
    };
  $("fields").oninput = redraw;
  const prevCleanup = cleanUp;
  cleanUp = () => {
    $("fields").oninput = null;
    prevCleanup();
  };
  redraw();
}
function presentDeck(deck, start) {
  const overlay = document.createElement("dialog");
  overlay.className = "presenter";
  overlay.innerHTML =
    '<canvas aria-label="발표 슬라이드"></canvas><div><button data-back>이전</button><span></span><button data-next>다음</button><button data-end>종료</button></div>';
  document.body.append(overlay);
  overlay.showModal();
  let i = start;
  function update() {
    preview(overlay.querySelector("canvas"), deck, deck.slides[i]);
    overlay.querySelector("span").textContent =
      i + 1 + " / " + deck.slides.length;
    overlay.querySelector("[data-back]").disabled = i === 0;
    overlay.querySelector("[data-next]").disabled =
      i === deck.slides.length - 1;
  }
  function step(delta) {
    i = Math.max(0, Math.min(deck.slides.length - 1, i + delta));
    update();
  }
  overlay.querySelector("[data-back]").onclick = () => step(-1);
  overlay.querySelector("[data-next]").onclick = () => step(1);
  overlay.querySelector("[data-end]").onclick = () => overlay.close();
  overlay.onkeydown = (e) => {
    if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
      e.preventDefault();
      step(e.key === "ArrowRight" ? 1 : -1);
    }
  };
  overlay.onclose = () => overlay.remove();
  update();
}
function loadExportScript(name) {
  if (!exportScripts.has(name)) {
    const task = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "/vendor/" + name + ".js";
      script.onload = resolve;
      script.onerror = () => reject(Error("출력 도구를 열 수 없습니다."));
      document.head.append(script);
    });
    exportScripts.set(
      name,
      task.catch((e) => {
        exportScripts.delete(name);
        throw e;
      }),
    );
  }
  return exportScripts.get(name);
}
function downloadFile(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name.replace(/[\\/:*?"<>|]/g, "_");
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
function exportDialog(deck) {
  const kinds = {
    pptx: "PowerPoint · 글자 편집 가능",
    png: "PNG 이미지 묶음 · ZIP",
    pdf: "PDF 문서",
  };
  modal(
    "디자인 내보내기",
    '<p class="hint">' +
      escapeHtml(deck.name) +
      " · " +
      formats[deck.format] +
      " · " +
      deck.slides.length +
      '페이지</p><label for="exportType">파일 형식</label><select id="exportType">' +
      selectOptions(kinds, deck.format === "wide" ? "pptx" : "png") +
      '</select><div id="exportStatus" aria-live="polite"></div>',
    "파일 저장",
    async () => {
      const kind = $("exportType").value;
      await exportDesign(
        deck,
        kind,
        (msg) => ($("exportStatus").textContent = msg),
      );
      notice("파일 다운로드를 시작했습니다.");
    },
  );
}
async function exportDesign(deck, kind, status) {
  const [w, h] = sizes[deck.format],
    inch = w / 144,
    high = h / 144;
  await loadExportScript({ pptx: "slides", png: "zip", pdf: "pdf" }[kind]);
  let file;
  if (kind === "pptx") {
    file = new PptxGenJS();
    file.defineLayout({ name: "flowcorners", width: inch, height: high });
    file.layout = "flowcorners";
    file.title = deck.name;
    file.author = "flowcorners";
    file.theme = {
      headFontFace: "Apple SD Gothic Neo",
      bodyFontFace: "Apple SD Gothic Neo",
      lang: "ko-KR",
    };
  } else if (kind === "pdf") {
    file = new jspdf.jsPDF({
      orientation: w > h ? "landscape" : "portrait",
      unit: "pt",
      format: [w / 2, h / 2],
      compress: true,
    });
    file.setProperties({ title: deck.name });
  } else file = new JSZip();
  const sources = [];
  for (const [i, page] of deck.slides.entries()) {
    status(i + 1 + " / " + deck.slides.length + "페이지 출력 중…");
    const canvas = document.createElement("canvas");
    const layout = await paintPage(canvas, deck, page, kind !== "pptx");
    if (layout.overflow)
      throw Error(
        i +
          1 +
          "페이지의 글이 영역을 넘습니다. 본문을 줄이거나 페이지를 나눠 주세요.",
      );
    if (page.credit || page.source)
      sources.push(
        [i + 1, page.title, page.credit, page.source]
          .filter(Boolean)
          .join(" · "),
      );
    if (kind === "pptx") {
      const slide = file.addSlide();
      slide.background = { color: layout.background.slice(1) };
      if (layout.imageBox)
        slide.addImage({
          data: canvas.toDataURL("image/jpeg", 0.94),
          x: 0,
          y: 0,
          w: inch,
          h: high,
          altText: page.title,
        });
      for (const r of layout.rows) {
        slide.addText(r.lines.join("\n"), {
          x: r.x / 144,
          y: r.y / 144,
          w: r.width / 144 + 0.02,
          h: (r.lines.length * r.lineH) / 144 + 0.025,
          margin: 0,
          fontSize: r.size / 2,
          bold: r.bold,
          color: r.color.slice(1),
          fontFace: "Apple SD Gothic Neo",
          lang: "ko-KR",
          breakLine: false,
          wrap: false,
          paraSpaceAfter: 0,
          valign: "top",
          lineSpacing: r.lineH / 2,
        });
      }
      slide.addNotes(
        [page.credit, page.source].filter(Boolean).join("\n") || page.title,
      );
    } else if (kind === "pdf") {
      if (i) file.addPage([w / 2, h / 2], w > h ? "landscape" : "portrait");
      file.addImage(
        canvas.toDataURL("image/jpeg", 0.94),
        "JPEG",
        0,
        0,
        w / 2,
        h / 2,
      );
      if (page.source) file.link(0, 0, w / 2, h / 2, { url: page.source });
    } else {
      const blob = await new Promise((resolve, reject) =>
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(Error("PNG 변환에 실패했습니다."))),
          "image/png",
        ),
      );
      file.file(num(i + 1) + ".png", await blob.arrayBuffer());
    }
    canvas.width = 1;
    canvas.height = 1;
  }
  if (kind === "pptx")
    downloadFile(await file.write({ outputType: "blob" }), deck.name + ".pptx");
  else if (kind === "pdf") {
    file.setProperties({ subject: sources.join(" / ") });
    downloadFile(file.output("blob"), deck.name + ".pdf");
  } else {
    if (sources.length) file.file("출처.txt", sources.join("\n"));
    downloadFile(
      await file.generateAsync({ type: "blob" }),
      deck.name + ".zip",
    );
  }
}
