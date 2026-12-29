"use strict";
const artSizes = {
  wide: [1280, 720],
  square: [1080, 1080],
  portrait: [1080, 1350],
};
async function artPaint(canvas, page, shape) {
  const [width, height] = artSizes[shape];
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = page.bg;
  ctx.fillRect(0, 0, width, height);
  for (const layer of page.layers) {
    const [x, y, w, h] = [
      (layer.x * width) / 1000,
      (layer.y * height) / 1000,
      (layer.w * width) / 1000,
      (layer.h * height) / 1000,
    ];
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.fillStyle = layer.color || "#000000";
    if (layer.type === "image") {
      const img = new Image();
      img.src = layer.image;
      await img.decode();
      const scale = Math.max(w / img.width, h / img.height);
      ctx.drawImage(
        img,
        x + (w - img.width * scale) / 2,
        y + (h - img.height * scale) / 2,
        img.width * scale,
        img.height * scale,
      );
    } else if (layer.type === "text") {
      ctx.font = layer.size + 'px "Apple SD Gothic Neo",sans-serif';
      ctx.textBaseline = "top";
      let line = "",
        top = y;
      for (const c of layer.text) {
        if (c === "\n" || (line && ctx.measureText(line + c).width > w)) {
          ctx.fillText(line, x, top);
          line = "";
          top += layer.size * 1.26;
          if (top >= y + h) break;
        }
        if (c !== "\n") line += c;
      }
      if (top < y + h) ctx.fillText(line, x, top);
    } else ctx.fillRect(x, y, w, h);
    ctx.restore();
  }
}
async function artExport(pages, shape, name, kind) {
  if (kind === "pptx") {
    await loadExportScript("slides");
    const [w, h] = artSizes[shape],
      ppt = new PptxGenJS();
    ppt.defineLayout({ name: "artboard", width: w / 144, height: h / 144 });
    ppt.layout = "artboard";
    ppt.title = name;
    ppt.author = "flowcorners";
    for (const page of pages) {
      const slide = ppt.addSlide();
      slide.background = { color: page.bg.slice(1) };
      for (const l of page.layers) {
        const pos = {
          x: (l.x * w) / 144000,
          y: (l.y * h) / 144000,
          w: (l.w * w) / 144000,
          h: (l.h * h) / 144000,
        };
        if (l.type === "text")
          slide.addText(l.text, {
            ...pos,
            fontFace: "Apple SD Gothic Neo",
            fontSize: l.size / 2,
            color: l.color.slice(1),
            margin: 0,
            valign: "top",
            lineSpacingMultiple: 1.0,
            lang: "ko-KR",
          });
        else if (l.type === "box")
          slide.addShape(ppt.ShapeType.rect, {
            ...pos,
            line: { transparency: 100 },
            fill: { color: l.color.slice(1) },
          });
        else {
          const img = new Image();
          img.src = l.image;
          await img.decode();
          const c = document.createElement("canvas");
          c.width = Math.max(1, Math.round((w * l.w) / 1000));
          c.height = Math.max(1, Math.round((h * l.h) / 1000));
          const scale = Math.max(c.width / img.width, c.height / img.height);
          c.getContext("2d").drawImage(
            img,
            (c.width - img.width * scale) / 2,
            (c.height - img.height * scale) / 2,
            img.width * scale,
            img.height * scale,
          );
          slide.addImage({ ...pos, data: c.toDataURL("image/jpeg", 0.96) });
        }
      }
    }
    await ppt.writeFile({ fileName: name + ".pptx" });
    return;
  }
  if (kind === "png" && pages.length > 1) await loadExportScript("zip");
  if (kind === "pdf") await loadExportScript("pdf");
  const [width, height] = artSizes[shape],
    pdf =
      kind === "pdf"
        ? new jspdf.jsPDF({
            unit: "pt",
            format: [width / 2, height / 2],
            orientation: width > height ? "landscape" : "portrait",
          })
        : null;
  const zip = kind === "png" && pages.length > 1 ? new JSZip() : null;
  for (const [i, page] of pages.entries()) {
    const canvas = document.createElement("canvas");
    await artPaint(canvas, page, shape);
    if (pdf) {
      if (i)
        pdf.addPage(
          [width / 2, height / 2],
          width > height ? "landscape" : "portrait",
        );
      pdf.addImage(
        canvas.toDataURL("image/jpeg", 0.96),
        "JPEG",
        0,
        0,
        width / 2,
        height / 2,
      );
    } else {
      const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
      if (zip) zip.file(String(i + 1).padStart(2, "0") + ".png", blob);
      else downloadFile(blob, name + ".png");
    }
  }
  if (zip)
    downloadFile(await zip.generateAsync({ type: "blob" }), name + ".zip");
  if (pdf) downloadFile(pdf.output("blob"), name + ".pdf");
}
function artboardDialog(item, existing) {
  const empty = () => ({ bg: "#eeeee7", layers: [] }),
    pages = structuredClone(item.pages || [empty()]);
  let page = 0,
    sel = -1,
    epoch = 0,
    drag = null;
  const btn = (id, label) =>
    '<button type="button" id="' + id + '">' + label + "</button>";
  modal(
    "디자인 페이지",
    input("artName", "디자인 이름", item.title || "새 디자인", 150) +
      '<div class="art-layout"><div class="art-stage"><div class="rich-actions"><select aria-label="페이지" id="artPage"></select>' +
      btn("artAddPage", "페이지 추가") +
      btn("artCopyPage", "복제") +
      btn("artDelPage", "페이지 삭제") +
      '</div><div id="artPaper"><canvas id="artPreview"></canvas><div id="artBounds" hidden><i></i></div></div></div><aside class="art-side"><label>화면 비율<select id="artShape"><option value="wide">가로 16:9</option><option value="square">정방형 1:1</option><option value="portrait">세로 4:5</option></select></label><label>배경색<input type="color" id="artBg"></label><div class="rich-actions">' +
      btn("artText", "텍스트") +
      btn("artBox", "도형") +
      btn("artPhoto", "사진 업로드") +
      btn("artSources", "보드 사진") +
      '</div><div id="artSourcesPanel" hidden><div id="artSourceGrid"></div></div><input hidden id="artFile" type="file" accept="image/*"><label>레이어<select id="artLayer"></select></label><div id="artProps"><label id="artWords">텍스트<textarea rows="2" maxlength="3000" id="artContent"></textarea></label><label id="artInk">색상<input type="color" id="artColor"></label><label id="artFont">글자 크기<input type="number" id="artSize" min="8" max="120"></label><div class="art-coords">' +
      ["x", "y", "w", "h"]
        .map(
          (k, i) =>
            "<label>" +
            ["가로 위치", "세로 위치", "폭", "높이"][i] +
            ' ‰<input type="number" data-art-coord="' +
            k +
            '" min="0" max="1000"></label>',
        )
        .join("") +
      '</div><div class="rich-actions">' +
      btn("artUp", "앞으로") +
      btn("artDown", "뒤로") +
      btn("artDelete", "레이어 삭제") +
      '</div></div><div class="rich-actions">' +
      btn("artPng", "PNG 출력") +
      btn("artPdf", "PDF 출력") +
      btn("artSlides", "PowerPoint 출력") +
      "</div></aside></div>",
    "보드에 저장",
    async () => {
      const title = $("artName").value.trim();
      if (!title) throw Error("디자인 이름을 입력해 주세요.");
      const c = document.createElement("canvas");
      await artPaint(c, pages[0], $("artShape").value);
      const image = (
        await api("/api/assets", await jpegFrom(c, c.width, c.height), true)
      ).image;
      const next = {
        ...item,
        title,
        image,
        pages,
        shape: $("artShape").value,
        body: pages.length + "페이지",
      };
      await persist({
        ...current,
        cards: existing
          ? current.cards.map((x) => (x.id === item.id ? next : x))
          : [...current.cards, next],
      });
      focusCard(next);
    },
  );
  dlg.classList.add("art-dialog");
  cleanUp = () => {
    epoch++;
    dlg.classList.remove("art-dialog");
  };
  $("artShape").value = item.shape || "wide";
  const active = () => pages[page].layers[sel],
    limit = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(v)));
  function paint() {
    const ticket = ++epoch,
      shape = $("artShape").value,
      [w, h] = artSizes[shape],
      paper = $("artPaper"),
      l = active(),
      box = $("artBounds");
    paper.style.aspectRatio = w + "/" + h;
    paper.style.width = "min(100%, " + (w / h) * 48 + "vh)";
    box.hidden = !l;
    if (l)
      Object.assign(box.style, {
        left: l.x / 10 + "%",
        top: l.y / 10 + "%",
        width: l.w / 10 + "%",
        height: l.h / 10 + "%",
      });
    const c = document.createElement("canvas");
    artPaint(c, structuredClone(pages[page]), shape)
      .then(() => {
        if (epoch !== ticket) return;
        const pic = $("artPreview");
        pic.width = w;
        pic.height = h;
        pic.getContext("2d").drawImage(c, 0, 0);
      })
      .catch((e) => {
        if (epoch === ticket) $("formError").textContent = e.message;
      });
  }
  function show() {
    const p = pages[page],
      l = active(),
      labels = { text: "텍스트", box: "도형", image: "이미지" };
    $("artPage").replaceChildren(
      ...pages.map((_, i) => new Option(i + 1 + "페이지", i)),
    );
    $("artPage").value = page;
    $("artLayer").replaceChildren(
      ...p.layers.map(
        (v, i) =>
          new Option(
            i +
              1 +
              " · " +
              (v.type === "text"
                ? v.text.slice(0, 16) || "텍스트"
                : labels[v.type]),
            i,
          ),
      ),
    );
    $("artLayer").selectedIndex = sel;
    $("artBg").value = p.bg;
    $("artDelPage").disabled = pages.length === 1;
    $("artProps").hidden = !l;
    if (l) {
      $("artWords").hidden = $("artFont").hidden = l.type !== "text";
      $("artInk").hidden = l.type === "image";
      $("artColor").value = l.color || "#ffffff";
      $("artSize").value = l.size || 42;
      $("artContent").value = l.text || "";
      for (const n of dlg.querySelectorAll("[data-art-coord]"))
        n.value = l[n.dataset.artCoord];
    }
    paint();
  }
  const add = (l) => {
    if (pages[page].layers.length >= 120)
      throw Error("페이지당 최대 120개입니다.");
    pages[page].layers.push(l);
    sel = pages[page].layers.length - 1;
    show();
  };
  const shape = { x: 100, y: 120, w: 650, h: 260 };
  $("artText").onclick = () =>
    add({
      ...shape,
      type: "text",
      text: "제목을 입력하세요",
      size: 64,
      color: "#26332e",
    });
  $("artBox").onclick = () =>
    add({ ...shape, type: "box", w: 340, color: "#879a8c" });
  const sources = new Map(
    projectReferences()
      .filter((r) => r.key !== item.id)
      .map((r) => [r.key, r]),
  );
  const sourceGrid = $("artSourceGrid"),
    sourceButton = $("artSources");
  sourceButton.setAttribute("aria-expanded", "false");
  sourceButton.setAttribute("aria-controls", "artSourcesPanel");
  function addSource(key, x = 120, y = 150) {
    const ref = sources.get(key);
    if (!ref) return;
    try {
      add({
        type: "image",
        image: ref.image,
        x,
        y,
        w: Math.min(530, 1000 - x),
        h: Math.min(500, 1000 - y),
      });
    } catch (e) {
      $("formError").textContent = e.message;
    }
  }
  sourceButton.onclick = () => {
    const panel = $("artSourcesPanel");
    panel.hidden = !panel.hidden;
    sourceButton.setAttribute("aria-expanded", String(!panel.hidden));
    if (panel.hidden || sourceGrid.childElementCount) return;
    for (const r of sources.values()) {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.dataset.artSource = r.key;
      tile.draggable = true;
      tile.title = r.title;
      tile.innerHTML =
        '<img alt="" loading="lazy" src="' +
        escapeHtml(r.image) +
        '"><span>' +
        escapeHtml(r.title) +
        "</span>";
      tile.onclick = () => addSource(r.key);
      tile.ondragstart = (e) => {
        e.dataTransfer.effectAllowed = "copy";
        e.dataTransfer.setData("application/x-flowcorners-art-image", r.key);
      };
      sourceGrid.append(tile);
    }
    if (!sources.size)
      sourceGrid.textContent =
        "프로젝트 보드에 사진을 넣으면 여기에 표시됩니다.";
  };
  $("artPaper").ondragover = (e) => {
    if (e.dataTransfer.types.includes("application/x-flowcorners-art-image")) {
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
    }
  };
  $("artPaper").ondrop = (e) => {
    const key = e.dataTransfer.getData("application/x-flowcorners-art-image");
    if (!sources.has(key)) return;
    e.preventDefault();
    const [x, y] = point(e);
    addSource(key, limit(x - 190, 0, 620), limit(y - 160, 0, 680));
  };
  $("artPhoto").onclick = () => $("artFile").click();
  $("artFile").onchange = async () => {
    try {
      const f = $("artFile").files[0];
      if (f) add({ ...shape, type: "image", image: await uploadBoardImage(f) });
    } catch (e) {
      $("formError").textContent = e.message;
    }
  };
  $("artContent").oninput = (e) => {
    active().text = e.target.value;
    $("artLayer").options[sel].text =
      sel + 1 + " · " + e.target.value.slice(0, 16);
    paint();
  };
  $("artColor").oninput = (e) => {
    active().color = e.target.value;
    paint();
  };
  $("artSize").onchange = (e) => {
    active().size = limit(+e.target.value, 8, 120);
    show();
  };
  $("artBg").oninput = (e) => {
    pages[page].bg = e.target.value;
    paint();
  };
  $("artShape").onchange = paint;
  for (const n of dlg.querySelectorAll("[data-art-coord]"))
    n.onchange = () => {
      const l = active(),
        k = n.dataset.artCoord,
        size = k === "w" || k === "h",
        opts = { x: "w", y: "h", w: "x", h: "y" };
      l[k] = limit(+n.value, size ? 1 : 0, 1000 - l[opts[k]]);
      show();
    };
  $("artLayer").onchange = (e) => {
    sel = +e.target.value;
    show();
  };
  $("artPage").onchange = (e) => {
    page = +e.target.value;
    sel = -1;
    show();
  };
  for (const [id, copy] of [
    ["artAddPage", false],
    ["artCopyPage", true],
  ])
    $(id).onclick = () => {
      if (pages.length === 40) return notice("최대 40페이지입니다.");
      pages.splice(page + 1, 0, copy ? structuredClone(pages[page]) : empty());
      page++;
      sel = -1;
      show();
    };
  $("artDelPage").onclick = () => {
    if (pages.length > 1) {
      pages.splice(page, 1);
      page = Math.min(page, pages.length - 1);
      sel = -1;
      show();
    }
  };
  $("artDelete").onclick = () => {
    pages[page].layers.splice(sel, 1);
    sel = -1;
    show();
  };
  for (const [id, step] of [
    ["artUp", 1],
    ["artDown", -1],
  ])
    $(id).onclick = () => {
      const a = pages[page].layers,
        j = sel + step;
      if (j >= 0 && j < a.length) {
        [a[j], a[sel]] = [a[sel], a[j]];
        sel = j;
        show();
      }
    };
  const paper = $("artPaper"),
    point = (e) => {
      const r = paper.getBoundingClientRect();
      return [
        (1000 * (e.clientX - r.left)) / r.width,
        (1000 * (e.clientY - r.top)) / r.height,
      ];
    };
  paper.onpointerdown = (e) => {
    const [x, y] = point(e),
      resize = e.target.tagName === "I";
    if (!resize)
      sel = pages[page].layers.findLastIndex(
        (l) => x >= l.x && x <= l.x + l.w && y >= l.y && y <= l.y + l.h,
      );
    if (active()) {
      drag = { x, y, resize, l: { ...active() } };
      paper.setPointerCapture(e.pointerId);
    }
    show();
  };
  paper.onpointermove = (e) => {
    if (!drag) return;
    const [x, y] = point(e),
      d = drag,
      l = active();
    if (d.resize) {
      l.w = limit(d.l.w + x - d.x, 1, 1000 - l.x);
      l.h = limit(d.l.h + y - d.y, 1, 1000 - l.y);
    } else {
      l.x = limit(d.l.x + x - d.x, 0, 1000 - l.w);
      l.y = limit(d.l.y + y - d.y, 0, 1000 - l.h);
    }
    paint();
  };
  paper.onpointerup = paper.onpointercancel = () => {
    if (drag) {
      drag = null;
      show();
    }
  };
  for (const [id, kind] of [
    ["artPdf", "pdf"],
    ["artPng", "png"],
    ["artSlides", "pptx"],
  ])
    $(id).onclick = async (e) => {
      const b = e.currentTarget;
      b.disabled = true;
      try {
        await artExport(
          structuredClone(pages),
          $("artShape").value,
          $("artName").value || "디자인",
          kind,
        );
      } catch (err) {
        $("formError").textContent = err.message;
      } finally {
        b.disabled = false;
      }
    };
  show();
}
