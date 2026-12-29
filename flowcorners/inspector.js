"use strict";
const inspectorDrafts = new Map();
function hexColors(text) {
  return String(text)
    .split(/\s+/)
    .filter((c) => /^#[a-f0-9]{6}$/i.test(c))
    .slice(0, 8);
}
function paletteStrip(text) {
  return (
    '<div class="palette-strip">' +
    hexColors(text)
      .map(
        (c) => '<span style="background:' + c + '" title="' + c + '"></span>',
      )
      .join("") +
    "</div>"
  );
}
async function imageColors(image) {
  await image.decode();
  const canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d", { willReadFrequently: true });
  canvas.width = 72;
  canvas.height = 72;
  ctx.drawImage(image, 0, 0, 72, 72);
  const { data } = ctx.getImageData(0, 0, 72, 72),
    bins = new Map();
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i],
      g = data[i + 1],
      b = data[i + 2];
    const key = (r >> 5) * 64 + (g >> 5) * 8 + (b >> 5);
    const bin = bins.get(key) || [0, 0, 0, 0];
    bin[0]++;
    bin[1] += r;
    bin[2] += g;
    bin[3] += b;
    bins.set(key, bin);
  }
  const candidates = [...bins.values()]
    .sort((a, b) => b[0] - a[0])
    .map(([count, r, g, b]) => [r, g, b].map((x) => Math.round(x / count)));
  const chosen = [];
  for (const rgb of candidates) {
    if (
      chosen.every(
        (prev) =>
          prev.reduce((sum, v, i) => sum + (v - rgb[i]) ** 2, 0) > 35 ** 2,
      )
    )
      chosen.push(rgb);
    if (chosen.length === 5) break;
  }
  return chosen.map(
    (rgb) =>
      "#" +
      rgb
        .map((n) => n.toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase(),
  );
}

function mountInspector(container, items, tiles, state, lines, signal) {
  const panel = document.createElement("section");
  panel.className = "card-inspector";
  panel.setAttribute("aria-label", "카드 속성");
  panel.hidden = true;
  container.append(panel);
  const index = new Map(items.map((i) => [i.id, i])),
    prefix = current.id + "/";
  for (const key of inspectorDrafts.keys())
    if (
      key.startsWith(prefix) &&
      ![...current.shots, ...current.cards].some(
        (x) => x.id === key.slice(prefix.length),
      )
    )
      inspectorDrafts.delete(key);
  function close() {
    state.inspected = null;
    panel.hidden = true;
    panel.replaceChildren();
    for (const t of tiles.values()) t.classList.remove("inspected");
  }
  function inspect(id, reveal = false) {
    const item = index.get(id),
      tile = tiles.get(id);
    if (!item || !tile || tile.inert) {
      close();
      return;
    }
    const key = prefix + id,
      shot = item.kind === "shot",
      fields = shot
        ? ["title", "camera", "seconds", "status", "action", "audio", "notes"]
        : ["title", "body", ...(item.kind === "link" ? ["url"] : [])];
    const viewport = $("viewport"),
      previousWidth = viewport.clientWidth,
      opening = panel.hidden;
    state.inspected = id;
    panel.hidden = false;
    if (opening && reveal)
      viewport.scrollLeft += (previousWidth - viewport.clientWidth) / 2;
    for (const [tid, t] of tiles) t.classList.toggle("inspected", tid === id);
    const labels = {
      title: "제목",
      camera: "카메라",
      seconds: "길이 (초)",
      status: "촬영 상태",
      action: "화면과 액션",
      audio: "오디오",
      notes: "촬영 메모",
      body:
        item.kind === "palette"
          ? "색상 코드"
          : item.kind === "tasks"
            ? "할 일 · 한 줄에 한 항목"
            : "내용",
      url: "링크 주소",
    };
    const limits = {
      title: 150,
      camera: 200,
      action: 12000,
      audio: 4000,
      notes: 4000,
      body: 30000,
      url: 4000,
    };
    const type = shot ? "컷 " + num(item.order) : materialTypes[item.kind],
      esc = escapeHtml;
    const value = (f) => inspectorDrafts.get(key)?.changes[f] ?? item[f] ?? "";
    function field(f) {
      const attrs = ' id="inspect-' + f + '" name="' + f + '"';
      let control;
      if (f === "status")
        control =
          "<select" +
          attrs +
          ">" +
          ["초안", "촬영 준비", "촬영 완료"]
            .map(
              (s) =>
                "<option " +
                (value(f) === s ? "selected" : "") +
                ">" +
                s +
                "</option>",
            )
            .join("") +
          "</select>";
      else if (f === "seconds")
        control =
          "<input" +
          attrs +
          ' type="number" min="0" max="3600" step="1" required value="' +
          esc(value(f)) +
          '">';
      else if (["body", "action", "audio", "notes"].includes(f))
        control =
          "<textarea" +
          attrs +
          ' rows="' +
          (shot ? 2 : 5) +
          '" maxlength="' +
          limits[f] +
          '">' +
          esc(value(f)) +
          "</textarea>";
      else
        control =
          "<input" +
          attrs +
          ' maxlength="' +
          limits[f] +
          '" ' +
          (f === "title" ? "required" : "") +
          ' value="' +
          esc(value(f)) +
          '">';
      return (
        '<label class="if-' +
        f +
        '" for="inspect-' +
        f +
        '">' +
        labels[f] +
        control +
        "</label>"
      );
    }
    const selectedGroup = (current.groups || []).find((g) =>
      g.members.includes(id),
    );
    panel.innerHTML =
      '<div class="inspector-head"><strong>' +
      surfaceIcon(shot ? "timeline" : item.kind) +
      " " +
      type +
      "</strong><span>" +
      esc(selectedGroup?.title || "") +
      "</span>" +
      (shot
        ? '<div class="inspect-nav"><button type="button" aria-label="이전 컷" title="이전 컷">‹</button><button type="button" aria-label="다음 컷" title="다음 컷">›</button></div>'
        : "") +
      '<button type="button" id="inspectorClose" aria-label="카드 속성 닫기">' +
      surfaceIcon("close") +
      "</button></div>" +
      '<form class="inspector-form"><div class="inspector-scroll">' +
      (item.image
        ? '<figure class="inspect-image"><img alt="' +
          esc(item.title) +
          '" src="' +
          esc(item.image) +
          '"></figure><div class="reference-palette" hidden></div>'
        : "") +
      (shot
        ? '<button type="button" class="inspect-image-ai">이 컷의 AI 이미지 만들기</button>'
        : "") +
      (item.kind === "palette" ? paletteStrip(value("body")) : "") +
      '<div class="inspector-fields">' +
      fields.map(field).join("") +
      "</div></div>" +
      '<div class="inspector-foot"><output aria-live="polite"></output><div><button type="button" class="inspect-details">상세 편집</button><button type="button" class="inspect-ai">AI 편집</button><button type="button" class="discard-inspect" hidden>입력 취소</button><button type="submit" class="save-inspect">저장</button></div></div></form>';
    const form = panel.querySelector("form"),
      out = panel.querySelector("output"),
      save = panel.querySelector(".save-inspect"),
      discard = panel.querySelector(".discard-inspect"),
      detail = panel.querySelector(".inspect-details");
    for (const [i, button] of [
      ...panel.querySelectorAll(".inspect-nav button"),
    ].entries()) {
      const next = items.find(
        (o) => o.kind === "shot" && o.order === item.order + (i ? 1 : -1),
      );
      button.disabled = !next || tiles.get(next.id).inert;
      if (!button.disabled) button.onclick = () => inspect(next.id, true);
    }
    const ai = panel.querySelector(".inspect-ai");
    const imageAI = panel.querySelector(".inspect-image-ai");
    if (imageAI) imageAI.onclick = () => generateImageDialog(item.id);
    ai.onclick = () => {
      boardAssistant();
      $("aiMode").value = "edit";
      $("aiTarget").value = item.id;
      const ref = $("referenceChecks").querySelector(
        'input[value="' + item.id + '"]',
      );
      if (ref) ref.checked = true;
      $("aiMode").dispatchEvent(new Event("change"));
    };
    function tools() {
      const dirty = inspectorDrafts.has(key);
      save.disabled = !dirty;
      discard.hidden = !dirty;
      ai.disabled = detail.disabled = dirty;
      if (imageAI) imageAI.disabled = dirty;
      out.textContent = dirty ? "저장 전 변경사항" : "";
    }
    function track(e) {
      const f = e.target.name;
      if (!fields.includes(f)) return;
      const draft = inspectorDrafts.get(key) || { base: {}, changes: {} };
      if (!(f in draft.base)) draft.base[f] = item[f] ?? "";
      if (String(draft.base[f]) === e.target.value) {
        delete draft.base[f];
        delete draft.changes[f];
      } else draft.changes[f] = e.target.value;
      if (Object.keys(draft.changes).length) inspectorDrafts.set(key, draft);
      else inspectorDrafts.delete(key);
      tools();
      if (item.kind === "palette" && f === "body")
        panel.querySelector(".palette-strip").outerHTML = paletteStrip(
          e.target.value,
        );
    }
    form.oninput = track;
    form.onchange = track;
    discard.onclick = () => {
      inspectorDrafts.delete(key);
      inspect(id);
    };
    $("inspectorClose").onclick = () => {
      if (inspectorDrafts.has(key))
        notice("입력한 내용은 이 창에서 카드를 다시 열면 이어 쓸 수 있습니다.");
      close();
      tile.querySelector(".tile-title").focus({ preventScroll: true });
    };
    detail.onclick = () => (shot ? editShot(id) : editMaterial(id));
    form.onsubmit = async (e) => {
      e.preventDefault();
      const draft = inspectorDrafts.get(key);
      if (!draft || save.disabled) return;
      const prop = shot ? "shots" : "cards",
        row = current[prop].find((x) => x.id === id);
      if (
        !row ||
        Object.keys(draft.changes).some(
          (f) => String(row[f] ?? "") !== String(draft.base[f]),
        )
      ) {
        out.textContent =
          "원본이 바뀌었습니다. 내용을 복사한 뒤 입력 취소로 최신 값을 확인해 주세요.";
        return;
      }
      const changes = { ...draft.changes };
      if ("title" in changes && !(changes.title = changes.title.trim())) {
        out.textContent = "제목을 입력해 주세요.";
        return;
      }
      if ("seconds" in changes) changes.seconds = Number(changes.seconds);
      form.inert = true;
      save.disabled = true;
      inspectorDrafts.delete(key);
      try {
        await persist({
          ...current,
          [prop]: current[prop].map((r) =>
            r.id === id ? { ...r, ...changes } : r,
          ),
        });
        notice("카드 변경사항을 저장했습니다.");
      } catch (error) {
        form.inert = false;
        inspectorDrafts.set(key, draft);
        tools();
        out.textContent = error.message;
      }
    };
    form.onkeydown = (e) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        form.requestSubmit();
      }
    };
    tools();
    attachBoardMove(panel, item);
    if (item.image) {
      const target = panel.querySelector(".reference-palette"),
        img = panel.querySelector("img");
      imageColors(img)
        .then((colors) => {
          if (!target.isConnected || !colors.length) return;
          target.hidden = false;
          target.innerHTML =
            '<div><span>레퍼런스 색상</span><button type="button" class="save-palette">팔레트로 저장</button></div>' +
            '<div class="palette-strip">' +
            colors
              .map(
                (hex) =>
                  '<button type="button" data-hex="' +
                  hex +
                  '" aria-label="' +
                  hex +
                  ' 복사" title="' +
                  hex +
                  ' 복사" style="background:' +
                  hex +
                  '"></button>',
              )
              .join("") +
            "</div>";
          for (const chip of target.querySelectorAll("[data-hex]"))
            chip.onclick = async () => {
              try {
                await navigator.clipboard.writeText(chip.dataset.hex);
                notice(chip.dataset.hex + " 복사했습니다.");
              } catch {
                notice("색상 코드 " + chip.dataset.hex);
              }
            };
          target.querySelector("button").onclick = async (e) => {
            const b = e.currentTarget;
            b.disabled = true;
            const xy = findSpace(
              {
                x: Math.min(98000, item.x + (item.width || 238) + 28),
                y: item.y,
              },
              boardItems(current),
            );
            const p = material(
              "palette",
              (item.title + " 팔레트").slice(0, 150),
              colors.join(" "),
              xy,
            );
            try {
              await persist({
                ...current,
                cards: [...current.cards, p],
                edges: [...current.edges, [item.id, p.id]],
              });
              notice("원본과 연결된 색상 팔레트를 보드에 저장했습니다.");
            } catch (err) {
              b.disabled = false;
              notice(err.message);
            }
          };
        })
        .catch(() => {
          target.hidden = true;
        });
    }
    if (reveal && matchMedia("(min-width:761px)").matches) {
      const v = $("viewport"),
        r = tile.getBoundingClientRect(),
        a = v.getBoundingClientRect();
      if (r.right > a.right - 15 || r.left < a.left + 10)
        v.scrollLeft += r.left + (r.width - a.width) / 2 - a.left;
    }
  }
  function storeSize(tile, width, height) {
    const id = tile.dataset.tile,
      prop = index.get(id).kind === "shot" ? "shots" : "cards";
    return persist({
      ...current,
      [prop]: current[prop].map((r) =>
        r.id === id ? { ...r, width, height } : r,
      ),
    }).catch((err) => {
      render();
      notice(err.message);
    });
  }
  const clamp = (v, min, max) => Math.min(max, Math.max(min, Math.round(v)));
  for (const tile of tiles.values()) {
    const grip = tile.querySelector(".size-grip");
    const item = index.get(tile.dataset.tile);
    const minWidth=item.kind==="link"?160:172;
    const maxWidth=item.appearance==="heading"?2400:640;
    const minHeight=item.appearance==="heading"?32:100;
    grip.onpointerdown = (e) => {
      if (e.button !== 0 || state.connect || state.selecting) return;
      e.preventDefault();
      e.stopPropagation();
      grip.setPointerCapture(e.pointerId);
      const sx = e.clientX,
        sy = e.clientY,
        w = tile.offsetWidth,
        h = tile.offsetHeight;
      grip.onpointermove = (m) => {
        tile.style.width =
          clamp(w + (m.clientX - sx) / state.zoom, minWidth, maxWidth) + "px";
        tile.style.height =
          clamp(h + (m.clientY - sy) / state.zoom, minHeight, 880) + "px";
        tile.style.setProperty("--card-h", tile.style.height);
        lines();
      };
      function end() {
        grip.onpointermove = grip.onpointerup = grip.onpointercancel = null;
      }
      grip.onpointerup = () => {
        end();
        if (tile.offsetWidth !== w || tile.offsetHeight !== h)
          storeSize(tile, tile.offsetWidth, tile.offsetHeight);
      };
      grip.onpointercancel = () => {
        end();
        render();
      };
    };
    grip.onkeydown = (e) => {
      const step = {
        ArrowRight: [8, 0],
        ArrowLeft: [-8, 0],
        ArrowUp: [0, -8],
        ArrowDown: [0, 8],
      }[e.key];
      if (!step || state.connect || state.selecting) return;
      e.preventDefault();
      storeSize(
        tile,
        clamp(tile.offsetWidth + step[0], minWidth, maxWidth),
        clamp(tile.offsetHeight + step[1], minHeight, 880),
      );
    };
  }
  document.addEventListener(
    "keydown",
    (e) => {
      if (
        e.key === "Escape" &&
        !panel.hidden &&
        !document.querySelector("dialog[open]") &&
        !state.selecting &&
        !state.connect
      ) {
        e.preventDefault();
        $("inspectorClose").click();
      }
    },
    { signal },
  );
  if (state.inspected) inspect(state.inspected);
  return inspect;
}
