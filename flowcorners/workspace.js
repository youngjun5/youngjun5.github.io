"use strict";
const researchSessions = new Map();
const memoryFields = {
  audience: "대상과 목적",
  voice: "문장과 말투",
  look: "화면·색감·구도",
  decisions: "확정된 결정",
};
const archiveNames = {
  commons: "Wikimedia Commons",
  wiki: "한국어 위키백과",
  nasa: "NASA 이미지",
};
function navigateStudio(viewName) {
  view = viewName;
  render();
}
function memoryDialog() {
  const values = current.memory || {};
  modal(
    "프로젝트 기억",
    '<p class="hint">이 프로젝트에서 AI가 제안을 만들 때마다 참고할 내용을 저장하세요.</p>' +
      Object.entries(memoryFields)
        .map(([key, label]) =>
          area("mem-" + key, label, values[key] || "", 2, 600),
        )
        .join(""),
    "기억 저장",
    async () => {
      const memory = Object.fromEntries(
        Object.keys(memoryFields).map((k) => [k, $("mem-" + k).value.trim()]),
      );
      await persist({ ...current, memory });
      notice("프로젝트 기억을 저장했습니다.");
    },
  );
}
async function historyDialog() {
  const id = current.id,
    rev = current.revision;
  try {
    const list = await api("/api/projects/" + id + "/versions");
    if (current.id !== id || dlg.open) return;
    let picked = null,
      ticket = 0;
    const options = list
      .map(
        (v) =>
          '<option value="' +
          v.revision +
          '">v' +
          v.revision +
          " · " +
          escapeHtml(new Date(v.updated).toLocaleString("ko-KR")) +
          " · " +
          v.shots +
          "컷 · 디자인 " +
          v.decks +
          "개</option>",
      )
      .join("");
    modal(
      "버전 기록",
      '<p class="hint">현재 v' +
        rev +
        " · 최근 저장본 30개까지 보관합니다. 선택한 버전을 복원하면 새 버전으로 저장됩니다.</p>" +
        (options
          ? '<label for="versionPick">저장 시점</label><select id="versionPick">' +
            options +
            '</select><div id="versionDetails" class="version-preview"></div>'
          : "<p>다음 변경을 저장하면 현재 버전이 여기에 표시됩니다.</p>"),
      "이 버전 복원",
      async () => {
        if (!picked || current.id !== id || current.revision !== rev)
          throw Error("프로젝트가 변경되었습니다. 기록을 다시 열어 주세요.");
        if (!allowLeave()) throw Error("대본을 먼저 저장해 주세요.");
        await persist({ ...picked, id, revision: rev });
        draft = current.script;
        render();
        notice("선택한 버전을 복원했습니다.");
      },
    );
    $("submit").disabled = true;
    if (!list.length) return;
    const preview = async () => {
      const seq = ++ticket;
      picked = null;
      $("submit").disabled = true;
      try {
        const p = await api(
          "/api/projects/" + id + "/versions/" + $("versionPick").value,
        );
        if (seq !== ticket || !dlg.open || !$("versionDetails")) return;
        picked = p;
        $("versionDetails").innerHTML =
          "<strong>" +
          escapeHtml(p.name) +
          "</strong><p>자료 " +
          p.cards.length +
          "개 · 컷 " +
          p.shots.length +
          "개 · 디자인 " +
          p.decks.length +
          "개</p><ul>" +
          [...p.shots, ...p.cards, ...p.decks]
            .slice(0, 8)
            .map((x) => "<li>" + escapeHtml(x.title || x.name) + "</li>")
            .join("") +
          "</ul>";
        $("submit").disabled = false;
      } catch (err) {
        if (dlg.open) $("formError").textContent = err.message;
      }
    };
    $("versionPick").onchange = preview;
    await preview();
  } catch (err) {
    notice(err.message);
  }
}
function drawResearch(container) {
  const projectId = current.id;
  const state = researchSessions.get(projectId) || {
    provider: "commons",
    query: "",
    rows: [],
    ran: false,
    loading: false,
    error: "",
    sequence: 0,
  };
  researchSessions.set(projectId, state);
  const isLive = () =>
    current.id === projectId && view === "research" && $("researchResults");
  const saved = current.cards.filter((c) => c.kind === "link");
  container.innerHTML =
    '<section class="research"><div class="section-head"><div><h2>레퍼런스 검색</h2><p>이미지와 문서를 찾아 출처와 함께 보드에 담으세요.</p></div></div><form class="research-form" id="researchForm"><select id="archive" aria-label="자료 제공처">' +
    Object.entries(archiveNames)
      .map(
        ([k, n]) =>
          '<option value="' +
          k +
          '" ' +
          (k === state.provider ? "selected" : "") +
          ">" +
          n +
          "</option>",
      )
      .join("") +
    '</select><input id="researchQuery" aria-label="검색어" maxlength="160" required placeholder="찾고 싶은 장면이나 주제" value="' +
    escapeHtml(state.query) +
    '"><button class="primary">검색</button></form><div id="researchResults" aria-live="polite"></div><div class="saved-sources"><h3>보드에 담은 출처 <span>' +
    saved.length +
    "</span></h3><div>" +
    saved
      .map(
        (c) =>
          '<a target="_blank" rel="noopener noreferrer" href="' +
          escapeHtml(c.url) +
          '">' +
          escapeHtml(c.title) +
          " ↗</a>",
      )
      .join("") +
    "</div></div></section>";
  const results = () => {
    if (!isLive()) return;
    const el = $("researchResults");
    if (state.loading) {
      el.innerHTML = '<p class="research-state">자료를 검색하고 있습니다…</p>';
      return;
    }
    if (state.error) {
      el.textContent = state.error;
      return;
    }
    if (!state.rows.length) {
      el.innerHTML =
        '<p class="research-state">' +
        (state.ran
          ? "검색 결과가 없습니다. 다른 키워드로 검색해 보세요."
          : "검색어를 입력하면 선택한 아카이브에서 자료를 찾습니다.") +
        "</p>";
      return;
    }
    const urls = new Set(current.cards.map((c) => c.url));
    el.innerHTML =
      '<div class="source-grid">' +
      state.rows
        .map(
          (r, i) =>
            '<article class="source-card">' +
            (r.thumb
              ? '<img loading="lazy" referrerpolicy="no-referrer" alt="" src="' +
                escapeHtml(r.thumb) +
                '">'
              : "") +
            "<div><small>" +
            escapeHtml(r.provider) +
            "</small><h3>" +
            escapeHtml(r.title) +
            "</h3><p>" +
            escapeHtml(r.summary) +
            '</p><footer><a href="' +
            escapeHtml(r.url) +
            '" target="_blank" rel="noopener noreferrer">원문 ↗</a><button data-source="' +
            i +
            '" class="outline" ' +
            (urls.has(r.url) ? "disabled" : "") +
            ">" +
            (urls.has(r.url) ? "보드에 저장됨" : "＋ 보드에 담기") +
            "</button></footer></div></article>",
        )
        .join("") +
      "</div>";
  };
  results();
  $("researchForm").onsubmit = async (ev) => {
    ev.preventDefault();
    const seq = ++state.sequence;
    state.query = $("researchQuery").value.trim();
    state.provider = $("archive").value;
    state.loading = true;
    state.ran = true;
    state.error = "";
    results();
    try {
      const rows = await api("/api/research", {
        source: state.provider,
        query: state.query,
      });
      if (seq === state.sequence) state.rows = rows;
    } catch (err) {
      if (seq === state.sequence) {
        state.rows = [];
        state.error = err.message;
      }
    } finally {
      if (seq === state.sequence) {
        state.loading = false;
        results();
      }
    }
  };
  $("researchResults").onclick = async (ev) => {
    const b = ev.target.closest("[data-source]");
    if (!b) return;
    const r = state.rows[Number(b.dataset.source)];
    b.disabled = true;
    b.textContent = "저장 중…";
    try {
      let image = "",
        miss = false;
      if (r.thumb) {
        try {
          const response = await fetch("/api/research/image", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url: r.thumb }),
          });
          if (!response.ok) throw Error();
          image = await uploadBoardImage(await response.blob());
        } catch {
          miss = true;
        }
      }
      if (current.id !== projectId) return;
      if (current.cards.some((c) => c.url === r.url)) {
        results();
        return;
      }
      const c = {
        ...material("link", r.title.slice(0, 150), r.summary, nextPlace()),
        url: r.url,
        provider: r.provider,
        credit: r.credit,
        rights: r.rights,
        image,
      };
      await persist({ ...current, cards: [...current.cards, c] });
      notice(
        miss
          ? "이미지를 받을 수 없어 설명과 출처를 저장했습니다."
          : "레퍼런스를 보드에 저장했습니다.",
      );
    } catch (err) {
      notice(err.message);
      results();
    }
  };
}
document.addEventListener("DOMContentLoaded", () => {
  $("openResearch").onclick = () => navigateStudio("research");
  $("openDesign").onclick = () => navigateStudio("design");
  $("openMemory").onclick = memoryDialog;
  $("openHistory").onclick = historyDialog;
});
function setupSelection(stage, items, tiles, state, lines) {
  const selected = new Set(
    (state.selected || []).filter(
      (id) => tiles.has(id) && !tiles.get(id).inert,
    ),
  );
  const controls = document.createElement("div");
  controls.className = "select-controls";
  stage.closest("#content").querySelector(".board-tools").after(controls);
  controls.innerHTML =
    '<span id="selectCount"></span><button id="groupSelection">장면으로 묶기</button><button id="arrangeSelection">격자 정렬</button><button id="duplicateSelection">선택 복제</button><button id="clearSelection">해제</button>';
  let block = false;
  function paint() {
    controls.hidden = !state.selecting;
    state.selected = [...selected];
    $("multiSelect").setAttribute("aria-pressed", String(!!state.selecting));
    $("selectCount").textContent = selected.size
      ? selected.size + "개 선택"
      : "카드를 누르거나 빈 공간을 드래그해 선택하세요.";
    $("arrangeSelection").disabled = selected.size < 2;
    $("duplicateSelection").disabled = !selected.size;
    $("groupSelection").disabled = !selected.size;
    for (const [id, t] of tiles)
      t.classList.toggle("multi-picked", !!state.selecting && selected.has(id));
  }
  function reset() {
    state.selecting = false;
    selected.clear();
    paint();
  }
  $("multiSelect").onclick = () => {
    state.selecting = !state.selecting;
    if (state.selecting && state.connect) $("connectMode").click();
    if (!state.selecting) selected.clear();
    paint();
  };
  $("clearSelection").onclick = reset;
  $("groupSelection").onclick = () => sceneEditor(null, [...selected]);
  $("connectMode").addEventListener("click", () => {
    if (state.connect) reset();
  });
  stage.addEventListener(
    "click",
    (e) => {
      if (e.target.closest(".scene-wall") || (!state.selecting && !e.shiftKey))
        return;
      e.stopImmediatePropagation();
      e.preventDefault();
      if (block) {
        block = false;
        return;
      }
      const tile = e.target.closest(".tile");
      if (!tile) return;
      state.selecting = true;
      const id = tile.dataset.tile;
      if (selected.has(id)) selected.delete(id);
      else selected.add(id);
      paint();
    },
    true,
  );
  function patched(coords) {
    const change = (row) =>
      coords.has(row.id) ? { ...row, ...coords.get(row.id) } : row;
    return {
      ...current,
      shots: current.shots.map(change),
      cards: current.cards.map(change),
    };
  }
  $("arrangeSelection").onclick = async () => {
    const seq = items.filter((x) => selected.has(x.id)),
      left = Math.min(...seq.map((x) => x.x)),
      top = Math.min(...seq.map((x) => x.y));
    const columns = Math.min(4, Math.ceil(Math.sqrt(seq.length))),
      height = Math.max(...seq.map((x) => tiles.get(x.id).offsetHeight)) + 26;
    const coords = new Map(
      seq.map((o, i) => [
        o.id,
        {
          x: left + (i % columns) * 264,
          y: top + Math.floor(i / columns) * height,
        },
      ]),
    );
    try {
      await persist(patched(coords));
    } catch (e) {
      notice(e.message);
    }
  };
  $("duplicateSelection").onclick = async () => {
    const copy = new Map([...selected].map((id) => [id, crypto.randomUUID()]));
    const from = new Map(items.map((x) => [x.id, x]));
    const clone = (rows) =>
      rows
        .filter((o) => selected.has(o.id))
        .map((o) => ({
          ...o,
          id: copy.get(o.id),
          x: from.get(o.id).x + 42,
          y: from.get(o.id).y + 48,
        }));
    const edges = current.edges
      .filter(([a, b]) => copy.has(a) && copy.has(b))
      .map((e) => e.map((id) => copy.get(id)));
    try {
      state.selected = [...copy.values()];
      await persist({
        ...current,
        cards: [...current.cards, ...clone(current.cards)],
        shots: [...current.shots, ...clone(current.shots)],
        edges: [...current.edges, ...edges],
      });
    } catch (e) {
      paint();
      notice(e.message);
    }
  };
  stage.closest(".viewport").addEventListener(
    "pointerdown",
    (ev) => {
      if (
        ev.target.closest(".scene-wall") ||
        (!state.selecting && !ev.shiftKey) ||
        ev.button !== 0
      )
        return;
      ev.stopImmediatePropagation();
      state.selecting = true;
      paint();
      block = false;
      const tile = ev.target.closest(".tile"),
        rect = stage.getBoundingClientRect();
      const x0 = (ev.clientX - rect.left) / state.zoom,
        y0 = (ev.clientY - rect.top) / state.zoom;
      const initial = new Set(selected),
        coords = new Map();
      let box = null,
        drag = false;
      if (!tile) {
        box = document.createElement("div");
        box.className = "selection-box";
        stage.append(box);
      }
      const captor = tile || stage;
      captor.setPointerCapture(ev.pointerId);
      const move = (e) => {
        const dx = Math.round((e.clientX - ev.clientX) / state.zoom),
          dy = Math.round((e.clientY - ev.clientY) / state.zoom);
        if (Math.abs(dx) + Math.abs(dy) < 4 && !drag) return;
        drag = true;
        if (tile) {
          if (!selected.has(tile.dataset.tile)) {
            selected.clear();
            selected.add(tile.dataset.tile);
          }
          const group = items.filter((o) => selected.has(o.id));
          const mx = Math.max(
            -Math.min(...group.map((o) => o.x)),
            Math.min(dx, 100000 - Math.max(...group.map((o) => o.x))),
          );
          const my = Math.max(
            -Math.min(...group.map((o) => o.y)),
            Math.min(dy, 100000 - Math.max(...group.map((o) => o.y))),
          );
          group.forEach((o) => {
            const pos = { x: o.x + mx, y: o.y + my };
            coords.set(o.id, pos);
            tiles.get(o.id).style.left = pos.x + "px";
            tiles.get(o.id).style.top = pos.y + "px";
          });
          lines();
        } else {
          const x = Math.min(x0, x0 + dx),
            y = Math.min(y0, y0 + dy),
            w = Math.abs(dx),
            h = Math.abs(dy);
          Object.assign(box.style, {
            left: x + "px",
            top: y + "px",
            width: w + "px",
            height: h + "px",
          });
          selected.clear();
          if (ev.shiftKey) initial.forEach((id) => selected.add(id));
          for (const [id, t] of tiles)
            if (
              !t.inert &&
              t.offsetLeft < x + w &&
              t.offsetTop < y + h &&
              t.offsetLeft + t.offsetWidth > x &&
              t.offsetTop + t.offsetHeight > y
            )
              selected.add(id);
        }
        paint();
      };
      const finish = () => {
        box?.remove();
        captor.removeEventListener("pointermove", move);
        captor.removeEventListener("pointerup", up);
        captor.removeEventListener("pointercancel", cancel);
      };
      const up = async () => {
        finish();
        block = drag;
        if (coords.size)
          try {
            await persist(patched(coords));
          } catch (e) {
            render();
            notice(e.message);
          }
      };
      const cancel = () => {
        finish();
        state.selected = [...initial];
        render();
      };
      captor.addEventListener("pointermove", move);
      captor.addEventListener("pointerup", up);
      captor.addEventListener("pointercancel", cancel);
    },
    true,
  );
  paint();
}
