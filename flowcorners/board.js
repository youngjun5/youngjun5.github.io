"use strict";
const materialTypes = {
  artboard: "디자인 페이지",
  folder: "하위 보드",
  sketch: "스케치",
  table: "표",
  kanban: "칸반",
  palette: "팔레트",
  note: "메모",
  document: "문서",
  tasks: "체크리스트",
  link: "링크",
  image: "이미지",
  file: "파일",
};
const materialColors = {
  cream: "크림",
  sage: "세이지",
  lavender: "라벤더",
  blue: "블루",
  white: "화이트",
};
const defaultColor = {
  artboard: "white",
  folder: "blue",
  sketch: "white",
  table: "white",
  kanban: "sage",
  palette: "white",
  note: "cream",
  document: "lavender",
  tasks: "sage",
  link: "blue",
  image: "white",
  file: "blue",
};
const templates = [
  {
    name: "영상 프리프로덕션",
    items: [
      ["document", "제작 브리프", "핵심 메시지\n\n관객\n\n영상 길이·비율"],
      ["note", "비주얼 방향", "빛과 컬러\n\n카메라 움직임"],
      [
        "tasks",
        "촬영 준비",
        "[ ] 로케이션 확인\n[ ] 출연자 일정 확인\n[ ] 장비·소품 점검",
      ],
    ],
  },
  {
    name: "숏폼 기획",
    items: [
      ["note", "오프닝 훅", "첫 2초에 보여 줄 화면과 첫 마디"],
      [
        "document",
        "전개와 전환",
        "시청자가 궁금해할 질문\n\n질문을 풀어 줄 세 장면",
      ],
      [
        "tasks",
        "게시 전 확인",
        "[ ] 세로 화면 점검\n[ ] 자막 가독성\n[ ] 마지막 행동 유도",
      ],
    ],
  },
  {
    name: "캠페인 기획",
    items: [
      ["document", "캠페인 브리프", "대상\n\n해결할 문제\n\n핵심 메시지"],
      ["note", "크리에이티브 가설", "누구에게 어떤 표현이 반응을 만들까?"],
      [
        "tasks",
        "소재 제작",
        "[ ] 메시지 두 가지 작성\n[ ] 레퍼런스 수집\n[ ] 제작 일정 합의",
      ],
    ],
  },
];
function boardItems(p, scoped = true) {
  const hasBrief = p.shots[0]?.image === "/media/launch.jpg";
  return [
    ...p.cards,
    ...p.shots.map((s, i) => ({
      ...s,
      kind: "shot",
      x: s.x ?? 38 + (i % 4) * 264,
      y: s.y ?? (hasBrief ? 283 : 35) + Math.floor(i / 4) * 255,
      order: i + 1,
    })),
  ].filter(
    (item) =>
      !scoped || view !== "canvas" || (item.folder || "") === boardFolder(p),
  );
}
function nextPlace(offset = 0) {
  const items = boardItems(current);
  const bottom = items.length ? Math.max(...items.map((e) => e.y)) + 260 : 35;
  return {
    x: 38 + (offset % 3) * 264,
    y: bottom + Math.floor(offset / 3) * 250,
  };
}
function material(kind, title, body, place) {
  return {
    id: crypto.randomUUID(),
    ...newCardLocation(),
    kind,
    title,
    body,
    color: defaultColor[kind],
    ...place,
  };
}
function taskLine(line) {
  const match = line.match(/^\s*(?:[-*]\s*)?\[([ xX])\]\s*(.*)$/);
  return match
    ? { done: match[1].toLowerCase() === "x", text: match[2] }
    : { done: false, text: line };
}
function cardMarkup(item) {
  const e = escapeHtml,
    shot = item.kind === "shot",
    type = shot ? "컷 " + num(item.order) : materialTypes[item.kind];
  const label = shot
    ? "<span>" + item.seconds + "초</span>"
    : surfaceIcon(item.kind);
  let body = richCardPreview(item);
  if (item.kind === "palette") body += paletteStrip(item.body);
  if (item.image)
    body +=
      '<img class="board-photo" src="' +
      e(item.image) +
      '" draggable="false" alt="' +
      e(item.title) +
      '">';
  else if(item.kind==="image") body += '<button type="button" class="image-placeholder" data-rich-edit>'+surfaceIcon("image")+'사진 넣기</button>';
  const editAttr = shot
    ? 'data-shot="' + item.id + '"'
    : 'data-edit="' + item.id + '"';
  body +=
    '<button class="tile-title" ' +
    editAttr +
    ">" +
    e(item.title) +
    "</button>";
  if (shot)
    body +=
      '<div class="shot-caption"><p class="tile-excerpt">' +
      e(item.camera || item.action) +
      '</p><span class="tile-state" data-status="' +
      e(item.status) +
      '">' +
      e(item.status) +
      "</span></div>";
  else if (item.kind === "tasks") {
    body +=
      '<div class="tasklines">' +
      item.body
        .split("\n")
        .slice(0, 6)
        .map((line, i) => {
          const task = taskLine(line);
          return line.trim()
            ? '<label><input type="checkbox" data-task="' +
                item.id +
                '" data-index="' +
                i +
                '" ' +
                (task.done ? "checked" : "") +
                "> <span>" +
                e(task.text) +
                "</span></label>"
            : "";
        })
        .join("") +
      "</div>";
  } else if (item.kind === "file") {
    const player = item.mime.startsWith("audio/")
      ? "audio"
      : item.mime.startsWith("video/")
        ? "video"
        : null;
    if (player)
      body +=
        "<" +
        player +
        ' controls preload="metadata" src="' +
        e(item.file) +
        '"></' +
        player +
        ">";
    body +=
      '<a class="link-out" href="' +
      e(item.file) +
      '" target="_blank" rel="noopener">원본 열기 ↗</a>';
  } else if (item.kind === "link") {
    body +=
      '<a class="link-out" href="' +
      e(item.url) +
      '" target="_blank" rel="noopener noreferrer">' +
      e(new URL(item.url).hostname) +
      " ↗</a>";
  } else if (item.body && item.kind !== "palette")
    body += '<p class="tile-excerpt">' + e(item.body) + "</p>";
  return (
    '<article class="tile material ' +
    (shot ? "shot" : item.color) + (item.appearance ? " card-" + e(item.appearance) : "") +
    '" data-tile="' +
    item.id +
    '" style="left:' +
    item.x +
    "px;top:" +
    item.y +
    "px;" +
    (item.width ? "width:" + item.width + "px;" : "") +
    (item.height
      ? "height:" + item.height + "px;--card-h:" + item.height + "px;"
      : "") +
    '"><div class="handle">' +
    '<span class="type-label">' +
    e(type) +
    "</span>" +
    label +
    "</div>" +
    body +
    '<button type="button" class="size-grip" title="크기 조절 · 방향키로 미세 조정" aria-label="카드 크기 조절"></button></article>'
  );
}
const boardInset = 880;
let boardBindings;

function boardDock() {
  const tool = (label, icon, attrs, key = "") =>
    '<button type="button" ' +
    attrs +
    ' aria-label="' +
    label +
    '" title="' +
    label +
    (key ? " (" + key + ")" : "") +
    '">' +
    surfaceIcon(icon) +
    "<span>" +
    label +
    "</span></button>";
  const insert = (kind, key) =>
    tool(materialTypes[kind], kind, 'data-insert="' + kind + '"', key);
  return (
    '<div class="board-tools"><div class="board-insert" role="toolbar" aria-label="보드 도구">' +
    tool("다중 선택", "select", 'id="multiSelect" aria-pressed="false"') +
    tool("연결선", "line", 'id="connectMode" aria-pressed="false"', "L") +
    '<span class="tool-div"></span>' +
    insert("note", "N") +
    insert("document", "D") +
    insert("tasks", "T") +
    insert("image") +
    '<span class="tool-div"></span>' +
    tool(
      "더 보기",
      "more",
      'id="moreBoardTools" aria-expanded="false" aria-controls="extraTools"',
    ) +
    '<div id="extraTools" hidden>' +
    '<span class="menu-category">자료</span>' +
    insert("link", "I") +
    insert("file") +
    '<span class="menu-category">만들기</span>' +
    insert("artboard") +
    insert("folder") +
    insert("sketch") +
    insert("table") +
    insert("kanban") +
    '<span class="menu-category">레퍼런스와 AI</span>' +
    tool("영상 프레임", "timeline", 'id="captureFrame"') +
    tool("영화 프레임", "image", 'id="filmLibrary"') +
    tool("AI 이미지", "spark", 'id="localImage"') +
    tool("연속 AI 콘티", "spark", 'id="sequenceImage"') +
    tool("AI 배치", "canvas", 'id="autoLayout"') +
    '<span class="menu-category">기획 도구</span>' +
    insert("palette") +
    tool("템플릿", "templates", 'id="blueprints"') +
    "</div></div>" +
    '<div class="zoom">' +
    tool("축소", "minus", 'id="zoomOut"') +
    '<output id="scale"></output>' +
    tool("확대", "plus", 'id="zoomIn"') +
    tool("모든 카드 보기", "fit", 'id="fit"') +
    "</div></div>"
  );
}

function drawCanvas(container) {
  boardBindings = new AbortController();
  const { signal } = boardBindings;
  const state = canvasViews.get(boardViewKey(current)) || {
    zoom: null,
    left: 0,
    top: 0,
    connect: false,
    from: null,
  };
  canvasViews.set(boardViewKey(current), state);
  const items = boardItems(current),
    width = Math.max(2000, ...items.map((p) => p.x + (p.width || 238) + 325)),
    height = Math.max(1200, ...items.map((p) => p.y + (p.height || 215) + 305));
  const visibleIds = new Set(items.map((i) => i.id));
  container.innerHTML =
    boardDock() +
    '<div class="viewport" id="viewport" tabindex="-1" aria-label="작업 보드"><div id="extent"><div id="stage"><svg id="wires" aria-hidden="true"></svg>' +
    items.map(cardMarkup).join("") +
    '</div></div></div><div class="mini-map"><canvas id="boardMap" width="228" height="112" tabindex="0" role="group" aria-label="보드 미니맵. 방향키로 이동"></canvas></div><div class="board-status"><span id="modeText"></span><span>자료 ' +
    items.filter((i) => i.kind !== "shot").length +
    " · 컷 " +
    items.filter((i) => i.kind === "shot").length +
    " · 연결 " +
    current.edges.filter((pair) => pair.every((id) => visibleIds.has(id)))
      .length +
    "</span></div>";
  if (!items.length) {
    const start = document.createElement("div");
    start.className = "empty-board";
    start.innerHTML = '<h2>첫 장면을 어디서 시작할까요?</h2><div><button type="button" data-start="plan">보드 구성안 보기</button><button type="button" data-start="shot">첫 컷 쓰기</button></div>';
    container.append(start);
    start.querySelector('[data-start="plan"]').onclick = () => {
      shelfView="plans";toggleShelf(true);$("shelfBody").querySelector("button")?.focus();
    };
    start.querySelector('[data-start="shot"]').onclick = () => $("add").click();
  }
  const v = $("viewport"),
    stage = $("stage"),
    extent = $("extent");
  stage.style.width = width + "px";
  stage.style.height = height + "px";
  stage.style.left = stage.style.top = boardInset + "px";
  const firstVisit = state.zoom === null;
  const tiles = new Map(
    [...stage.querySelectorAll(".tile")].map((t) => [t.dataset.tile, t]),
  );
  mountBoardPath(container);
  bindCreativeActions(setMore);
  $("captureFrame").onclick = () => {
    setMore(false);
    frameCaptureDialog();
  };
  const sceneLayer = mountScenes(stage, tiles, state, lines);
  function lines() {
    sceneLayer.layout();
    const lines = [];
    for (const [a, b] of current.edges) {
      const start = sceneLayer.anchor(a),
        end = sceneLayer.anchor(b);
      if (!start || !end || start === end) continue;
      const cx = (t) => t.offsetLeft + t.offsetWidth / 2,
        cy = (t) => t.offsetTop + t.offsetHeight / 2;
      lines.push(
        '<line x1="' +
          cx(start) +
          '" y1="' +
          cy(start) +
          '" x2="' +
          cx(end) +
          '" y2="' +
          cy(end) +
          '"/>',
      );
    }
    $("wires").innerHTML = lines.join("");
    queueMap();
  }
  function scale() {
    extent.style.width = width * state.zoom + 2 * boardInset + "px";
    extent.style.height = height * state.zoom + 2 * boardInset + "px";
    stage.style.transform = "scale(" + state.zoom + ")";
    $("scale").textContent = Math.round(state.zoom * 100) + "%";
  }
  function toolState() {
    $("connectMode").setAttribute("aria-pressed", String(state.connect));
    stage.classList.toggle("connecting", state.connect);
    for (const [id, t] of tiles)
      t.classList.toggle("picked", state.connect && id === state.from);
    $("modeText").textContent = state.connect
      ? state.from
        ? "두 번째 카드를 선택하세요. 같은 두 카드를 다시 선택하면 연결이 해제됩니다."
        : "연결할 첫 번째 카드를 선택하세요."
      : "자료를 끌어 놓거나 카드 상단을 잡아 위치를 바꾸세요.";
  }
  function zoomAt(next, x = v.clientWidth / 2, y = v.clientHeight / 2) {
    const old = state.zoom;
    const left = (v.scrollLeft + x - boardInset) / old;
    const top = (v.scrollTop + y - boardInset) / old;
    state.zoom = Math.min(2.5, Math.max(0.03, next));
    scale();
    v.scrollTo(
      boardInset + left * state.zoom - x,
      boardInset + top * state.zoom - y,
    );
    remember();
  }
  function bounds() {
    if (!tiles.size) return { x: 0, y: 0, w: 600, h: 360 };
    const all = sceneLayer.visible();
    const x = Math.min(...all.map((t) => t.offsetLeft)),
      y = Math.min(...all.map((t) => t.offsetTop));
    return {
      x,
      y,
      w: Math.max(...all.map((t) => t.offsetLeft + t.offsetWidth)) - x,
      h: Math.max(...all.map((t) => t.offsetTop + t.offsetHeight)) - y,
    };
  }
  function frame(initial) {
    const b = bounds();
    const availableW = Math.max(
      120,
      v.clientWidth - (v.clientWidth < 600 ? 34 : 116),
    );
    const availableH = Math.max(
      100,
      v.clientHeight - (v.clientHeight < 510 ? 76 : 154),
    );
    const fitZoom = Math.min(1.2, availableW / b.w, availableH / b.h);
    state.zoom = initial
      ? Math.max(v.clientWidth < 600 ? 0.95 : 0.72, Math.min(1.12, fitZoom))
      : Math.max(0.03, fitZoom);
    scale();
    const gapX = Math.max(18, (v.clientWidth - b.w * state.zoom) / 2);
    const gapY = Math.max(18, (v.clientHeight - 70 - b.h * state.zoom) / 2);
    v.scrollTo(
      boardInset + b.x * state.zoom - gapX,
      boardInset + b.y * state.zoom - gapY,
    );
    remember();
  }
  const map = $("boardMap");
  let mapWorld,
    mapFrame = 0;
  function redrawMap() {
    mapFrame = 0;
    if (!map.isConnected || !map.offsetWidth) return;
    const b = bounds(),
      z = state.zoom;
    const left = (v.scrollLeft - boardInset) / z,
      top = (v.scrollTop - boardInset) / z;
    const vw = v.clientWidth / z,
      vh = v.clientHeight / z;
    const x = Math.min(b.x - 60, left),
      y = Math.min(b.y - 60, top);
    const right = Math.max(b.x + b.w + 60, left + vw),
      bottom = Math.max(b.y + b.h + 60, top + vh);
    const ratio = Math.min(
      (map.width - 14) / (right - x),
      (map.height - 12) / (bottom - y),
    );
    const dx = (map.width - (right - x) * ratio) / 2 - x * ratio,
      dy = (map.height - (bottom - y) * ratio) / 2 - y * ratio;
    const ctx = map.getContext("2d");
    ctx.clearRect(0, 0, map.width, map.height);
    for (const t of sceneLayer.visible()) {
      ctx.fillStyle =
        getComputedStyle(t).getPropertyValue("--chip").trim() || "#85938c";
      ctx.fillRect(
        dx + t.offsetLeft * ratio,
        dy + t.offsetTop * ratio,
        t.offsetWidth * ratio,
        t.offsetHeight * ratio,
      );
    }
    ctx.strokeStyle = "#bac8c1";
    ctx.lineWidth = 1.6;
    ctx.strokeRect(dx + left * ratio, dy + top * ratio, vw * ratio, vh * ratio);
    mapWorld = { dx, dy, ratio };
  }
  function queueMap() {
    if (!mapFrame) mapFrame = requestAnimationFrame(redrawMap);
  }
  function remember() {
    state.left = v.scrollLeft;
    state.top = v.scrollTop;
    queueMap();
  }
  map.onkeydown = (e) => {
    const move = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[e.key];
    if (move) {
      e.preventDefault();
      v.scrollBy(move[0] * v.clientWidth * 0.3, move[1] * v.clientHeight * 0.3);
    }
  };
  map.onclick = (e) => {
    if (!mapWorld) return;
    const rect = map.getBoundingClientRect(),
      { dx, dy, ratio } = mapWorld;
    const x = (((e.clientX - rect.left) * map.width) / rect.width - dx) / ratio;
    const y =
      (((e.clientY - rect.top) * map.height) / rect.height - dy) / ratio;
    v.scrollTo(
      boardInset + x * state.zoom - v.clientWidth / 2,
      boardInset + y * state.zoom - v.clientHeight / 2,
    );
  };
  const resize = new ResizeObserver(queueMap);
  resize.observe(v);
  signal.addEventListener("abort", () => {
    resize.disconnect();
    cancelAnimationFrame(mapFrame);
  });
  if (firstVisit) frame(true);
  else {
    scale();
    v.scrollTo(state.left, state.top);
    queueMap();
  }
  lines();
  toolState();
  v.onscroll = () => {
    remember();
    contextMenu.hidden = true;
  };
  $("zoomOut").onclick = () => zoomAt(state.zoom / 1.16);
  $("zoomIn").onclick = () => zoomAt(state.zoom * 1.16);
  $("fit").onclick = () => frame(false);
  v.addEventListener(
    "wheel",
    (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const rect = v.getBoundingClientRect();
      zoomAt(
        state.zoom * Math.exp(-Math.max(-100, Math.min(100, e.deltaY)) * 0.012),
        e.clientX - rect.left,
        e.clientY - rect.top,
      );
    },
    { passive: false },
  );
  $("connectMode").onclick = () => {
    state.connect = !state.connect;
    state.from = null;
    toolState();
  };
  const visible = () => ({
    x: Math.max(0, Math.round((v.scrollLeft - boardInset + 40) / state.zoom)),
    y: Math.max(0, Math.round((v.scrollTop - boardInset + 50) / state.zoom)),
  });
  container.querySelector(".board-insert").onclick = (ev) => {
    const k = ev.target.closest("[data-insert]")?.dataset.insert;
    if (!k) return;
    setMore(false);
    const pt = findSpace(visible(), items);
    editMaterial(null, k, pt);
  };
  const more = $("moreBoardTools"),
    extras = $("extraTools");
  function setMore(open) {
    extras.hidden = !open;
    more.setAttribute("aria-expanded", String(open));
  }
  more.onclick = () => setMore(extras.hidden);
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (!extras.hidden && !e.target.closest("#extraTools,#moreBoardTools"))
        setMore(false);
    },
    { signal },
  );
  $("blueprints").onclick = () => {
    setMore(false);
    templateLibrary();
  };
  const contextMenu = document.createElement("div");
  contextMenu.className = "canvas-menu";
  contextMenu.hidden = true;
  contextMenu.setAttribute("role", "group");
  contextMenu.setAttribute("aria-label", "이 위치에 추가");
  for (const kind of ["note", "tasks", "document", "link"]) {
    const b = document.createElement("button");
    b.type = "button";
    b.innerHTML = surfaceIcon(kind) + materialTypes[kind] + " 추가";
    b.onclick = () => {
      contextMenu.hidden = true;
      editMaterial(null, kind, menuPoint);
    };
    contextMenu.append(b);
  }
  container.append(contextMenu);
  let menuPoint;
  v.oncontextmenu = (e) => {
    if (e.target.closest(".tile")) return;
    e.preventDefault();
    const rect = stage.getBoundingClientRect(),
      area = container.getBoundingClientRect();
    menuPoint = {
      x: Math.max(0, Math.round((e.clientX - rect.left) / state.zoom)),
      y: Math.max(0, Math.round((e.clientY - rect.top) / state.zoom)),
    };
    setMore(false);
    contextMenu.hidden = false;
    contextMenu.style.left =
      Math.max(
        4,
        Math.min(
          e.clientX - area.left,
          area.width - contextMenu.offsetWidth - 5,
        ),
      ) + "px";
    contextMenu.style.top =
      Math.max(
        4,
        Math.min(
          e.clientY - area.top,
          area.height - contextMenu.offsetHeight - 5,
        ),
      ) + "px";
    contextMenu.firstElementChild.focus({ preventScroll: true });
  };
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (!contextMenu.contains(e.target)) contextMenu.hidden = true;
    },
    { signal },
  );
  let spacePan = false;
  function stopSpace() {
    spacePan = false;
    v.classList.remove("space-pan");
  }
  window.addEventListener("blur", stopSpace, { signal });
  document.addEventListener(
    "keyup",
    (e) => {
      if (e.code === "Space") stopSpace();
    },
    { signal },
  );
  v.addEventListener(
    "pointerdown",
    (e) => {
      if (!spacePan || e.button !== 0) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      const x = e.clientX,
        y = e.clientY,
        left = v.scrollLeft,
        top = v.scrollTop;
      const move = (m) => v.scrollTo(left + x - m.clientX, top + y - m.clientY);
      v.setPointerCapture(e.pointerId);
      v.addEventListener("pointermove", move);
      v.addEventListener(
        "lostpointercapture",
        () => v.removeEventListener("pointermove", move),
        { once: true },
      );
    },
    true,
  );
  let cursor;
  v.addEventListener("pointermove", (e) => {
    const rect = stage.getBoundingClientRect();
    cursor = {
      x: Math.max(0, Math.round((e.clientX - rect.left) / state.zoom)),
      y: Math.max(0, Math.round((e.clientY - rect.top) / state.zoom)),
    };
  });
  v.onpointerleave = () => {
    cursor = null;
  };
  document.addEventListener(
    "keydown",
    (e) => {
      if (
        e.defaultPrevented ||
        e.isComposing ||
        e.altKey ||
        e.repeat ||
        document.querySelector("dialog[open]") ||
        e.target.closest("input,textarea,select,[contenteditable=true]") ||
        (document.body.classList.contains("nav-open") &&
          matchMedia("(max-width:760px)").matches)
      )
        return;
      const key = e.key.toLowerCase();
      if (e.metaKey || e.ctrlKey) {
        if (key === "k") {
          e.preventDefault();
          $("sceneFinder").click();
          return;
        }
        if (!["0", "=", "+", "-"].includes(key)) return;
        e.preventDefault();
        if (key === "0") frame(false);
        else zoomAt(state.zoom * (key === "-" ? 1 / 1.16 : 1.16));
        return;
      }
      if (key === " " && !e.target.closest("button,a")) {
        e.preventDefault();
        spacePan = true;
        v.classList.add("space-pan");
        return;
      }
      if (key === "escape") {
        if (!contextMenu.hidden) {
          contextMenu.hidden = true;
          v.focus({ preventScroll: true });
        }
        if (!extras.hidden) {
          setMore(false);
          more.focus();
        }
        if (state.connect) $("connectMode").click();
        if (state.selecting) $("clearSelection").click();
        return;
      }
      if (!contextMenu.hidden) return;
      if (key === "l") {
        $("connectMode").click();
        return;
      }
      const kind = { n: "note", d: "document", t: "tasks", i: "link" }[key];
      if (kind) {
        e.preventDefault();
        setMore(false);
        editMaterial(null, kind, cursor || findSpace(visible(), items));
      }
    },
    { signal },
  );
  setupSelection(stage, items, tiles, state, lines);
  const inspect = mountInspector(container, items, tiles, state, lines, signal);
  mountSceneTools(container, items, state, sceneLayer, (element) => {
    const zoom = Math.max(
      0.8,
      Math.min(1.15, v.clientWidth / (element.offsetWidth + 50)),
    );
    state.zoom = element.classList.contains("scene-wall")
      ? Math.max(
          0.1,
          Math.min(
            zoom,
            (v.clientHeight - 135) / (element.offsetHeight + 35),
            v.clientWidth / (element.offsetWidth + 40),
          ),
        )
      : zoom;
    scale();
    v.scrollTo(
      boardInset +
        (element.offsetLeft + element.offsetWidth / 2) * state.zoom -
        v.clientWidth / 2,
      boardInset +
        (element.offsetTop + element.offsetHeight / 2) * state.zoom -
        (v.clientHeight - 55) / 2,
    );
    remember();
    element.classList.remove("found-on-board");
    void element.offsetWidth;
    element.classList.add("found-on-board");
  });
  stage.addEventListener(
    "click",
    async (ev) => {
      const tile = ev.target.closest("[data-tile]");
      if (!tile) return;
      if (state.connect) {
        ev.preventDefault();
        ev.stopPropagation();
        const id = tile.dataset.tile;
        if (!state.from) {
          state.from = id;
          return toolState();
        }
        if (state.from === id) {
          state.from = null;
          return toolState();
        }
        const pair = [state.from, id],
          old = current.edges.find(
            (e) => e.includes(id) && e.includes(state.from),
          );
        state.from = null;
        state.connect = false;
        try {
          await persist({
            ...current,
            edges: old
              ? current.edges.filter((e) => e !== old)
              : [...current.edges, pair],
          });
        } catch (err) {
          notice(err.message);
          toolState();
        }
        return;
      }
      if (ev.target.closest("[data-open-folder]")) {
        ev.stopPropagation();
        enterFolder(tile.dataset.tile);
        return;
      }
      if (ev.target.closest("[data-rich-edit]")) {
        ev.stopPropagation();
        editMaterial(tile.dataset.tile);
        return;
      }
      if (
        ev.target.closest("a,input,label,audio,video,.size-grip") ||
        state.selecting
      )
        return;
      if (
        ev.target.closest(
          ".tile-title,.board-photo,.tile-excerpt,.handle,.tile",
        )
      ) {
        ev.stopPropagation();
        if (!suppressTileClick) inspect(tile.dataset.tile, true);
      }
    },
    true,
  );
  stage.onchange = async (ev) => {
    const box = ev.target.closest("[data-task]");
    if (!box) return;
    const cards = current.cards.map((c) => {
      if (c.id !== box.dataset.task) return c;
      const lines = c.body.split("\n"),
        i = Number(box.dataset.index);
      lines[i] = (box.checked ? "[x] " : "[ ] ") + taskLine(lines[i]).text;
      return { ...c, body: lines.join("\n") };
    });
    try {
      await persist({ ...current, cards });
    } catch (err) {
      render();
      notice(err.message);
    }
  };
  let suppressTileClick = false;
  v.onpointerdown = (ev) => {
    suppressTileClick = false;
    if (
      ev.button !== 0 ||
      state.connect ||
      ev.target.closest("button,a,input,label,audio,video,.scene-wall header")
    )
      return;
    const tile = ev.target.closest(".tile"),
      large = !tile;
    const initialX = large ? v.scrollLeft : tile.offsetLeft,
      initialY = large ? v.scrollTop : tile.offsetTop;
    const sx = ev.clientX,
      sy = ev.clientY;
    const handle = tile || v;
    handle.setPointerCapture(ev.pointerId);
    handle.onpointermove = (m) => {
      if (Math.abs(m.clientX - sx) + Math.abs(m.clientY - sy) > 5)
        suppressTileClick = true;
      if (large) {
        v.scrollLeft = initialX - (m.clientX - sx);
        v.scrollTop = initialY - (m.clientY - sy);
        return;
      }
      tile.style.left =
        Math.round(
          Math.max(
            0,
            Math.min(
              100000,
              width - tile.offsetWidth,
              initialX + (m.clientX - sx) / state.zoom,
            ),
          ),
        ) + "px";
      tile.style.top =
        Math.round(
          Math.max(
            0,
            Math.min(
              100000,
              height - tile.offsetHeight,
              initialY + (m.clientY - sy) / state.zoom,
            ),
          ),
        ) + "px";
      lines();
    };
    const end = () => {
      handle.onpointermove = handle.onpointerup = handle.onpointercancel = null;
    };
    handle.onpointercancel = () => {
      end();
      if (tile) {
        tile.style.left = initialX + "px";
        tile.style.top = initialY + "px";
        lines();
      }
    };
    handle.onpointerup = async () => {
      end();
      if (
        !tile ||
        (tile.offsetLeft === initialX && tile.offsetTop === initialY)
      )
        return;
      const id = tile.dataset.tile,
        field = current.cards.some((c) => c.id === id) ? "cards" : "shots";
      const rows = current[field].map((c) =>
        c.id === id ? { ...c, x: tile.offsetLeft, y: tile.offsetTop } : c,
      );
      try {
        await persist({ ...current, [field]: rows });
      } catch (err) {
        render();
        notice(err.message);
      }
    };
  };
  v.ondragover = (e) => {
    e.preventDefault();
  };
  v.ondrop = async (e) => {
    e.preventDefault();
    const r = stage.getBoundingClientRect(),
      pt = {
        x: Math.max(0, Math.round((e.clientX - r.left) / state.zoom)),
        y: Math.max(0, Math.round((e.clientY - r.top) / state.zoom)),
      };
    const ref=e.dataTransfer.getData("application/x-flowcorners-reference");
    if(ref)return dropShelfReference(ref,pt);
    await importFiles([...e.dataTransfer.files], pt);
  };
  async function importFiles(files, pt) {
    if (!files.length) return;
    const snapshot = current;
    try {
      const added = [];
      for (const [i, file] of files.entries()) {
        const kind = file.type.startsWith("image/") ? "image" : "file";
        const asset =
          kind === "image"
            ? { image: await uploadBoardImage(file) }
            : await uploadMedia(file);
        added.push({
          ...material(kind, file.name.slice(0, 150), "", {
            x: pt.x + (i % 3) * 255,
            y: pt.y + Math.floor(i / 3) * 230,
          }),
          ...asset,
        });
      }
      if (current !== snapshot)
        throw Error("보드가 변경되었습니다. 이미지를 다시 놓아 주세요.");
      await persist({ ...current, cards: [...current.cards, ...added] });
    } catch (err) {
      notice(err.message);
    }
  }
  document.addEventListener(
    "paste",
    async (e) => {
      if (
        e.defaultPrevented ||
        document.querySelector("dialog[open]") ||
        e.target.closest("input,textarea,select,[contenteditable=true]") ||
        window.getSelection()?.toString()
      )
        return;
      const files = [...e.clipboardData.files],
        text = e.clipboardData.getData("text/plain").trim();
      if (!files.length && !text) return;
      e.preventDefault();
      const pt = findSpace(cursor || visible(), items);
      if (files.length) return importFiles(files, pt);
      try {
        let url;
        try {
          const u = new URL(text);
          if (["https:", "http:"].includes(u.protocol) && !/\s/.test(text))
            url = u;
        } catch {}
        if (text.length > (url ? 4000 : 30000))
          throw Error("붙여 넣을 내용이 너무 깁니다.");
        const card = material(
          url ? "link" : "note",
          url ? url.hostname : text.split("\n")[0].slice(0, 150),
          url ? "" : text,
          pt,
        );
        if (url) card.url = url.href;
        await persist({ ...current, cards: [...current.cards, card] });
        focusCard(card);
        notice("클립보드에서 보드에 추가했습니다.");
      } catch (error) {
        notice(error.message);
      }
    },
    { signal },
  );
}
function findSpace(pt, items) {
  const bounds = items.map((item) => {
    const tile = document.querySelector('[data-tile="' + item.id + '"]');
    return {
      left: item.x,
      top: item.y,
      right: item.x + (item.width || 238),
      bottom: item.y + (item.height || tile?.offsetHeight || 210),
    };
  });
  function scan(startX, startY) {
    let x = startX,
      y = startY;
    while (y <= 100000) {
      const overlaps = bounds.filter(
        (b) =>
          x < b.right + 12 &&
          x + 250 > b.left &&
          y < b.bottom + 12 &&
          y + 220 > b.top,
      );
      if (!overlaps.length) return { x, y };
      const nextX = Math.max(...overlaps.map((b) => b.right)) + 22;
      if (nextX <= Math.min(100000, startX + 900)) {
        x = nextX;
        continue;
      }
      x = startX;
      y = Math.min(...overlaps.map((b) => b.bottom)) + 22;
    }
  }
  const start =
    scan(
      Math.max(0, Math.min(100000, pt.x)),
      Math.max(0, Math.min(100000, pt.y)),
    ) || scan(0, 0);
  if (!start) throw Error("보드에 카드를 놓을 공간을 찾지 못했습니다.");
  return start;
}
function focusCard(card) {
  const state = canvasViews.get(boardViewKey(current));
  if (!state || !$("viewport") || !card) return;
  const v = $("viewport");
  v.scrollLeft = Math.max(0, boardInset + card.x * state.zoom - 40);
  v.scrollTop = Math.max(0, boardInset + card.y * state.zoom - 45);
}
async function uploadBoardImage(file) {
  if (!file || !file.type.startsWith("image/"))
    throw Error("이미지 파일을 선택해 주세요.");
  const bitmap = await createImageBitmap(file);
  try {
    return (
      await api(
        "/api/assets",
        await jpegFrom(bitmap, bitmap.width, bitmap.height),
        true,
      )
    ).image;
  } finally {
    bitmap.close();
  }
}
async function uploadMedia(file) {
  if (file.size > 32 * 1024 * 1024)
    throw Error("파일 하나당 32MB까지 지원합니다.");
  const res = await fetch("/api/files", {
    method: "POST",
    headers: { "Content-Type": file.type },
    body: file,
  });
  const data = await res.json();
  if (!res.ok) throw Error(data.error);
  return { file: data.file, mime: file.type };
}
function editMaterial(id, kind, place) {
  const existing = current.cards.find((c) => c.id === id);
  const m = existing || material(kind, "", "", place);
  if (m.kind === "artboard") return artboardDialog(m, Boolean(existing));
  if (["sketch", "table", "kanban"].includes(m.kind))
    return richCardDialog(m, Boolean(existing));
  let html = input("materialTitle", "제목", m.title);
  if (m.kind === "link")
    html += input("materialURL", "웹 주소", m.url || "", 4000);
  if (m.kind === "image")
    html +=
      '<label for="materialFile">이미지 선택</label><input id="materialFile" type="file" accept="image/*">' +
      (m.image ? '<img class="thumb" src="' + m.image + '" alt="">' : "");
  if (m.kind === "file")
    html +=
      '<label for="mediaFile">PDF · 오디오 · 영상 (최대 32MB)</label><input id="mediaFile" type="file" accept=".pdf,.mp3,.wav,.m4a,.mp4,.mov,.webm">';
  html += area(
    "materialBody",
    m.kind === "palette"
      ? "색상 코드 · #RRGGBB 형식, 공백으로 구분"
      : m.kind === "tasks"
        ? "할 일 · 한 줄에 한 항목"
        : "내용",
    m.body,
    m.kind === "document" ? 10 : 5,
    30000,
  );
  html +=
    '<label for="materialColor">카드 색</label><select id="materialColor">' +
    Object.entries(materialColors)
      .map(
        ([key, val]) =>
          '<option value="' +
          key +
          '" ' +
          (key === m.color ? "selected" : "") +
          ">" +
          val +
          "</option>",
      )
      .join("") +
    "</select>";
  if (existing)
    html +=
      '<button id="removeMaterial" type="button" class="danger">카드 삭제</button>';
  modal(
    materialTypes[m.kind] + (existing ? " 편집" : " 추가"),
    html,
    "보드에 저장",
    async () => {
      const title = $("materialTitle").value.trim();
      if (!title) throw Error("카드 제목을 입력해 주세요.");
      const next = {
        ...m,
        title,
        body: $("materialBody").value,
        color: $("materialColor").value,
      };
      if (m.kind === "file") {
        if ($("mediaFile").files.length)
          Object.assign(next, await uploadMedia($("mediaFile").files[0]));
        if (!next.file) throw Error("파일을 선택해 주세요.");
      }
      if (m.kind === "link") next.url = $("materialURL").value.trim();
      if (m.kind === "image" && $("materialFile").files.length)
        next.image = await uploadBoardImage($("materialFile").files[0]);
      if (m.kind === "image" && !next.image)
        throw Error("이미지를 선택해 주세요.");
      await persist({
        ...current,
        cards: existing
          ? current.cards.map((c) => (c.id === id ? next : c))
          : [...current.cards, next],
      });
      if (!existing) focusCard(next);
    },
  );
  if (existing)
    $("removeMaterial").onclick = async () => {
      const child = existing.kind === "folder";
      if (
        !confirm(
          child
            ? "하위 보드를 해제하고 그 안의 카드를 상위 보드에 남길까요?"
            : "이 카드와 연결선을 삭제할까요?",
        )
      )
        return;
      const lift = (row) => {
        if (!child || row.folder !== id) return row;
        const next = { ...row };
        if (existing.folder) next.folder = existing.folder;
        else delete next.folder;
        return next;
      };
      try {
        await persist({
          ...current,
          cards: current.cards.filter((c) => c.id !== id).map(lift),
          shots: current.shots.map(lift),
        });
        dlg.close();
      } catch (err) {
        $("formError").textContent = err.message;
      }
    };
}
function boardAssistant() {
  const base = current,
    items = boardItems(base);
  let proposal = null,
    sessionOpen = true;
  const modes = {
    shot: "콘티 컷 만들기",
    note: "기획 메모 만들기",
    tasks: "체크리스트 만들기",
    edit: "기존 카드 수정",
    answer: "보드에 질문하기",
  };
  const html =
    '<div class="ai-info"><i></i> 이 Mac에서 실행 · Qwen3 1.7B</div><label for="aiMode">작업</label><select id="aiMode">' +
    Object.entries(modes)
      .map(
        ([k, s]) =>
          '<option value="' +
          k +
          '" ' +
          (k === "edit" && !items.length ? "disabled" : "") +
          ">" +
          s +
          "</option>",
      )
      .join("") +
    '</select><div id="targetRow" hidden><label for="aiTarget">수정할 카드</label><select id="aiTarget">' +
    items
      .map(
        (c) =>
          '<option value="' + c.id + '">' + escapeHtml(c.title) + "</option>",
      )
      .join("") +
    "</select></div>" +
    (Object.values(base.memory || {}).some(Boolean)
      ? '<p class="memory-tag">저장된 프로젝트 기억을 함께 참고합니다.</p>'
      : "") +
    '<details class="ai-sources"><summary>참고 카드 지정</summary><div id="referenceChecks">' +
    items
      .map(
        (o) =>
          '<label><input type="checkbox" value="' +
          o.id +
          '">' +
          escapeHtml(o.title) +
          "</label>",
      )
      .join("") +
    "</div></details>" +
    '<div id="aiCountRow"><label for="aiCount">생성할 카드 수</label><select id="aiCount">' +
    [0, 1, 2, 3, 4, 5, 6]
      .map(
        (n) =>
          '<option value="' +
          n +
          '">' +
          (n ? n + "개" : "요청에 맞춤") +
          "</option>",
      )
      .join("") +
    "</select></div>" +
    area("aiInstruction", "보드에 무엇을 만들까요?", "", 3, 1500) +
    '<button type="button" class="assist" id="generate">✦ 제안 생성</button><div id="aiPreview" aria-live="polite"></div>';
  modal("보드 AI", html, "선택한 제안 적용", async () => {
    if (
      !proposal ||
      current.id !== base.id ||
      current.revision !== proposal.revision
    )
      throw Error("보드가 변경되었습니다. 제안을 다시 생성해 주세요.");
    const selected = [...$("aiPreview").querySelectorAll("article")].filter(
      (el) => el.querySelector("input[type=checkbox]").checked,
    );
    if (!selected.length) throw Error("적용할 제안을 선택해 주세요.");
    const data = selected.map((el) => ({
      title: el.querySelector("input[type=text]").value.trim(),
      body: el.querySelector("textarea").value.trim(),
    }));
    if (data.some((x) => !x.title || !x.body))
      throw Error("제목과 내용을 입력해 주세요.");
    const next = structuredClone(current);
    let focus = null;
    if (proposal.mode === "edit") {
      const shot = next.shots.find((x) => x.id === proposal.target),
        c = shot || next.cards.find((x) => x.id === proposal.target);
      if (!c) throw Error("수정할 카드를 찾을 수 없습니다.");
      c.title = data[0].title;
      c[shot ? "action" : "body"] = data[0].body;
      focus = items.find((x) => x.id === c.id);
    } else {
      for (const [i, s] of data.entries()) {
        const place = nextPlace(i);
        if (proposal.mode === "shot") {
          const shot = {
            ...blankShot(),
            title: s.title,
            action: s.body,
            ...place,
          };
          next.shots.push(shot);
          focus ??= shot;
        } else {
          const c = material(
            proposal.mode === "answer" ? "note" : proposal.mode,
            s.title,
            s.body,
            place,
          );
          next.cards.push(c);
          focus ??= c;
        }
      }
    }
    const written =
      proposal.mode === "edit"
        ? [proposal.target]
        : [
            ...next.shots.slice(current.shots.length),
            ...next.cards.slice(current.cards.length),
          ].map((s) => s.id);
    for (const from of proposal.references || [])
      for (const to of written) {
        if (
          from !== to &&
          !next.edges.some((pair) => pair.includes(from) && pair.includes(to))
        )
          next.edges.push([from, to]);
      }
    await persist(next);
    view = "canvas";
    render();
    focusCard(focus);
  });
  cleanUp = () => {
    sessionOpen = false;
    dlg.classList.remove("assistant-dialog");
  };
  dlg.classList.add("assistant-dialog");
  function reset() {
    proposal = null;
    $("submit").disabled = true;
    $("aiPreview").replaceChildren();
    $("targetRow").hidden = $("aiMode").value !== "edit";
    $("aiCountRow").hidden = !["shot", "note"].includes($("aiMode").value);
    $("submit").textContent =
      $("aiMode").value === "answer"
        ? "답변을 보드에 저장"
        : "선택한 제안 적용";
    const hints = {
      answer: "선택한 자료에서 촬영 전에 결정해야 할 사항은 무엇이야?",
      shot: "대본과 기획 메모를 바탕으로 오프닝 3컷을 제안해 줘.",
      note: "이 프로젝트의 색감과 조명 방향을 제안해 줘.",
      tasks: "촬영 전 준비할 일을 체크리스트로 만들어 줘.",
      edit: "이 카드의 내용을 더 구체적으로 다듬어 줘.",
    };
    $("aiInstruction").placeholder = hints[$("aiMode").value];
  }
  reset();
  $("aiMode").onchange = reset;
  $("aiTarget").onchange = reset;
  $("referenceChecks").onchange = reset;
  $("aiCount").onchange = reset;
  $("aiInstruction").oninput = reset;
  $("generate").onclick = async () => {
    const instruction =
      $("aiInstruction").value.trim() || $("aiInstruction").placeholder;
    const args = {
      mode: $("aiMode").value,
      instruction,
      target: $("aiMode").value === "edit" ? $("aiTarget").value : null,
      references: [
        ...$("referenceChecks").querySelectorAll("input:checked"),
      ].map((i) => i.value),
      count: Number($("aiCount").value),
      revision: base.revision,
    };
    reset();
    $("formError").textContent = "";
    $("aiPreview").textContent =
      "저장된 대본과 보드 자료로 제안을 작성하고 있습니다…";
    const controls = [
      $("generate"),
      $("aiMode"),
      $("aiInstruction"),
      $("aiTarget"),
      $("aiCount"),
      ...$("referenceChecks").querySelectorAll("input"),
    ];
    controls.forEach((el) => (el.disabled = true));
    try {
      const result = await api("/api/projects/" + base.id + "/propose", args);
      if (!sessionOpen || !dlg.open || !$("aiPreview")) return;
      proposal = result;
      const old = items.find((c) => c.id === args.target);
      const before = old
        ? "<details open><summary>현재 카드</summary><strong>" +
          escapeHtml(old.title) +
          "</strong><p>" +
          escapeHtml(old.body || old.action || "") +
          "</p></details>"
        : "";
      $("aiPreview").innerHTML =
        before +
        (args.mode === "answer" ? "<h3>답변</h3>" : "<h3>변경 제안</h3>") +
        result.items
          .map(
            (c, i) =>
              '<article><label><input type="checkbox" checked> 제안 ' +
              (i + 1) +
              '</label><input type="text" aria-label="제안 제목" maxlength="150" value="' +
              escapeHtml(c.title) +
              '"><textarea aria-label="제안 내용" rows="3">' +
              escapeHtml(c.body) +
              "</textarea></article>",
          )
          .join("");
      $("submit").disabled = false;
    } catch (err) {
      if (sessionOpen) {
        $("aiPreview").replaceChildren();
        $("formError").textContent = err.message;
      }
    } finally {
      if (sessionOpen) controls.forEach((el) => (el.disabled = false));
    }
  };
}
