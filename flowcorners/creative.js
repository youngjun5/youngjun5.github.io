"use strict";
function bindCreativeActions(setMore) {
  for (const [id, handler] of [
    ["filmLibrary", filmLibraryDialog],
    ["localImage", generateImageDialog],
    ["sequenceImage", sequenceDialog],
    ["autoLayout", layoutDialog],
  ])
    $(id).onclick = () => {
      setMore(false);
      handler();
    };
}
let filmCatalog;
async function filmLibraryDialog() {
  const project = current;
  try {
    filmCatalog ||= await api("/api/frames");
  } catch (err) {
    return notice(err.message);
  }
  if (current !== project || dlg.open) return;
  let selected = null;
  modal(
    "영화 프레임 라이브러리",
    '<div class="film-filters"><input id="findFilm" type="search" aria-label="프레임 검색" placeholder="작품·구도·빛 검색"><select id="filmShot" aria-label="촬영 구도"><option value="">모든 구도</option>' +
      [...new Set(filmCatalog.map((r) => r.shot))]
        .map((s) => "<option>" + escapeHtml(s) + "</option>")
        .join("") +
      '</select></div><div id="filmResults" class="film-results"></div><p id="filmCredit" class="hint"></p>',
    "선택한 프레임 담기",
    async () => {
      if (!selected) throw Error("프레임을 선택해 주세요.");
      const f = selected;
      const body = [
        f.film,
        f.edition || "",
        filmTime(f.seconds),
        f.shot,
        f.light,
        f.credit,
        f.license + " · 프레임 발췌 및 축소",
        f.source,
        f.licenseURL,
      ].filter(Boolean).join("\n");
      const card = {
        ...material("link", f.title, body, nextPlace()),
        image: f.image,
        url: f.source,
        credit: f.credit,
        rights: f.license + " " + f.licenseURL,
        provider: f.film,
      };
      await persist({ ...current, cards: [...current.cards, card] });
      focusCard(card);
    },
  );
  function paint() {
    selected = null;
    $("submit").disabled = true;
    $("filmCredit").textContent = "";
    const q = $("findFilm").value.toLowerCase().trim(),
      shot = $("filmShot").value;
    const rows = filmCatalog.filter(
      (f) =>
        (!shot || f.shot === shot) &&
        q
          .split(/\s+/)
          .every((word) =>
            [f.film, f.title, f.shot, f.light]
              .join(" ")
              .toLowerCase()
              .includes(word),
          ),
    );
    $("filmResults").innerHTML =
      rows
        .map(
          (f) =>
            '<button type="button" data-film="' +
            filmCatalog.indexOf(f) +
            '"><img src="' +
            f.image +
            '" alt=""><strong>' +
            escapeHtml(f.title) +
            "</strong><small>" +
            escapeHtml([f.film, f.edition].filter(Boolean).join(" · ")) +
            " · " +
            filmTime(f.seconds) +
            "</small></button>",
        )
        .join("") || "<p>검색 결과가 없습니다.</p>";
  }
  $("filmResults").onclick = (e) => {
    const b = e.target.closest("[data-film]");
    if (!b) return;
    selected = filmCatalog[+b.dataset.film];
    for (const node of $("filmResults").children)
      node.classList.toggle("chosen", node === b);
    $("filmCredit").textContent =
      [selected.shot, selected.light, selected.credit].filter(Boolean).join(" · ") + " · " + selected.license + " · 프레임 발췌 및 축소";
    $("submit").disabled = false;
  };
  $("findFilm").oninput = $("filmShot").onchange = paint;
  paint();
  $("findFilm").focus();
}
function filmTime(s) {
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
function generateImageDialog(targetId) {
  const projectId = current.id;
  const shot =
    typeof targetId === "string"
      ? current.shots.find((s) => s.id === targetId)
      : null;
  const prompt = shot
    ? [shot.title, shot.action, shot.camera, current.memory?.look]
        .filter(Boolean)
        .join("\n")
        .slice(0, 1500)
    : "";
  let image = null,
    alive = true,
    requestText = "";
  modal(
    shot ? "컷 이미지 · " + shot.title : "AI 이미지",
    area("imagePrompt", "이미지 설명", prompt, 4, 1500) +
      '<label for="imageShape">화면 비율</label><select id="imageShape"><option value="wide">가로</option><option value="square">정사각</option><option value="portrait">세로</option></select><div class="rich-actions"><button type="button" id="runImage">이 Mac에서 생성</button></div><div id="genResult" role="status"></div>',
    shot ? "이 컷에 적용" : "보드에 담기",
    async () => {
      if (!image) throw Error("이미지를 먼저 생성해 주세요.");
      if (current.id !== projectId)
        throw Error("프로젝트가 변경되었습니다. 다시 열어 주세요.");
      if (shot) {
        const target = current.shots.find((s) => s.id === shot.id);
        if (!target || target.image !== shot.image)
          throw Error("컷 이미지가 변경되었습니다. 다시 열어 주세요.");
        await persist({
          ...current,
          shots: current.shots.map((s) =>
            s.id === shot.id ? { ...s, image: image.image } : s,
          ),
        });
        notice("컷 이미지를 적용했습니다.");
        return;
      }
      const card = {
        ...material(
          "image",
          requestText.slice(0, 120),
          requestText + "\n" + image.model,
          nextPlace(),
        ),
        image: image.image,
      };
      await persist({ ...current, cards: [...current.cards, card] });
      focusCard(card);
    },
  );
  cleanUp = () => {
    alive = false;
  };
  $("submit").disabled = true;
  const formPrompt = $("imagePrompt"),
    formShape = $("imageShape");
  formPrompt.oninput = formShape.onchange = () => {
    image = null;
    $("submit").disabled = true;
    $("genResult").replaceChildren();
  };
  $("runImage").onclick = async (e) => {
    const b = e.currentTarget;
    requestText = $("imagePrompt").value.trim();
    if (!requestText) {
      $("imagePrompt").focus();
      return;
    }
    image = null;
    $("submit").disabled = true;
    b.disabled = formPrompt.disabled = formShape.disabled = true;
    $("genResult").textContent = "로컬 모델에서 이미지를 생성하고 있습니다…";
    try {
      const result = await api("/api/creative/image", {
        prompt: requestText,
        shape: $("imageShape").value,
      });
      if (!alive) return;
      image = result;
      $("genResult").innerHTML =
        '<img class="generated-still" alt="생성한 레퍼런스" src="' +
        image.image +
        '">';
      $("submit").disabled = false;
    } catch (err) {
      if (alive) $("genResult").textContent = err.message;
    } finally {
      if (alive) b.disabled = formPrompt.disabled = formShape.disabled = false;
    }
  };
}
function layoutDialog() {
  const snapshot = current,
    items = boardItems(current),
    index = new Map(items.map((i) => [i.id, i])),
    used = new Set(),
    blocks = [];
  function add(label, rows) {
    const x = Math.min(...rows.map((r) => r.x)),
      y = Math.min(...rows.map((r) => r.y));
    const right = Math.max(...rows.map((r) => r.x + (r.width || 238))),
      bottom = Math.max(
        ...rows.map(
          (r) =>
            r.y +
            (r.height ||
              document.querySelector('[data-tile="' + r.id + '"]')
                ?.offsetHeight ||
              220),
        ),
      );
    blocks.push({ label, rows, x, y, w: right - x, h: bottom - y });
  }
  for (const g of current.groups || []) {
    const rows = g.members.map((id) => index.get(id)).filter(Boolean);
    if (rows.length) {
      add(g.title, rows);
      rows.forEach((r) => used.add(r.id));
    }
  }
  items.filter((r) => !used.has(r.id)).forEach((r) => add(r.title, [r]));
  if (!blocks.length) return notice("먼저 보드에 카드를 추가해 주세요.");
  let plan = null,
    alive = true;
  modal(
    "AI 보드 배치",
    area(
      "layoutPrompt",
      "배치 기준",
      "제작 단계와 소재별로 분류해 줘.",
      2,
      500,
    ) +
      '<div class="rich-actions"><button type="button" id="runLayout">배치안 만들기</button></div><div id="layoutResult" role="status"></div>',
    "배치 적용",
    async () => {
      if (current !== snapshot || !plan)
        throw Error("현재 보드에 맞는 배치안을 다시 생성해 주세요.");
      const updates = new Map();
      let x = 45;
      for (const col of plan) {
        let y = 65,
          w = 0;
        for (const i of col.blocks) {
          const b = blocks[i];
          for (const r of b.rows)
            updates.set(r.id, { x: x + r.x - b.x, y: y + r.y - b.y });
          y += b.h + 70;
          w = Math.max(w, b.w);
        }
        x += w + 70;
      }
      const move = (r) =>
        updates.has(r.id) ? { ...r, ...updates.get(r.id) } : r;
      await persist({
        ...current,
        cards: current.cards.map(move),
        shots: current.shots.map(move),
      });
      $("fit")?.click();
    },
  );
  cleanUp = () => {
    alive = false;
  };
  $("submit").disabled = true;
  $("runLayout").onclick = async (e) => {
    const b = e.currentTarget;
    b.disabled = true;
    $("submit").disabled = true;
    $("layoutResult").textContent = "보드의 제목과 내용을 읽고 있습니다…";
    try {
      const result = await api("/api/creative/layout", {
        instruction: $("layoutPrompt").value,
        blocks: blocks.map((b) =>
          (
            b.label +
            " · " +
            b.rows.map((r) => r.body || r.action || r.title).join(" ")
          ).slice(0, 240),
        ),
      });
      if (!alive) return;
      plan = result.columns;
      $("layoutResult").innerHTML = plan
        .map(
          (col) =>
            "<article><strong>" +
            escapeHtml(col.title) +
            "</strong><p>" +
            col.blocks.map((i) => escapeHtml(blocks[i].label)).join(" · ") +
            "</p></article>",
        )
        .join("");
      $("submit").disabled = false;
    } catch (err) {
      if (alive) $("layoutResult").textContent = err.message;
    } finally {
      if (alive) b.disabled = false;
    }
  };
}
