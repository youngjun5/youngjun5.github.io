"use strict";
const productionPlans = [
  {
    id: "treatment",
    title: "비주얼 트리트먼트",
    cover: "/frames/sintel-038.jpg",
    summary: "빛과 색, 세 장면의 호흡을 한 보드에서 결정합니다.",
    groups: [
      {
        title: "연출 의도",
        color: "cream",
        items: [
          {
            kind: "document",
            title: "로그라인",
            body: "눈보라를 지나온 여행자가 낯선 골목에서 오래된 동료의 흔적을 발견한다.",
            hint: "주인공의 목표와 선택을 한 문장으로 적으세요.",
          },
          {
            kind: "note",
            title: "시점과 거리",
            body: "처음에는 인물을 풍경 속에 작게 놓는다. 단서를 발견하면 관객과 인물 사이의 거리를 좁힌다.",
            hint: "무엇을 누구의 시점에서 보여 줄까요?",
          },
          {
            kind: "palette",
            title: "빛의 변화",
            body: "#41535E #929BA0 #B68D60 #523E36",
          },
        ],
      },
      {
        title: "빛과 질감",
        color: "sage",
        items: [
          {
            kind: "reference",
            image: "/frames/sintel-004.jpg",
            title: "차가운 외경",
          },
          {
            kind: "reference",
            image: "/frames/sintel-023.jpg",
            title: "따뜻한 내부 광원",
          },
          {
            kind: "note",
            title: "광원 연결",
            body: "산의 푸른 회색에서 골목의 구릿빛으로 넘어간다. 두 장면에서 빛이 들어오는 방향은 맞춘다.",
            hint: "장면 사이에 이어질 빛의 방향을 적으세요.",
          },
        ],
      },
      {
        title: "오프닝 시퀀스",
        color: "blue",
        items: [
          {
            kind: "shot",
            title: "능선을 건너다",
            image: "/frames/sintel-008.jpg",
            body: "바람을 가르며 인물이 전진한다.",
            camera: "와이드 · 고정",
            seconds: 5,
          },
          {
            kind: "shot",
            title: "골목으로 들어서다",
            image: "/frames/sintel-020.jpg",
            body: "인물이 고개를 돌리는 순간 골목을 내려다본다.",
            camera: "하이 앵글",
            seconds: 3,
          },
          {
            kind: "shot",
            title: "흔적을 발견하다",
            image: "/frames/sintel-029.jpg",
            body: "인물의 어깨 너머로 날개가 보인다.",
            camera: "오버숄더 · 홀드",
            seconds: 4,
          },
        ],
      },
    ],
  },
  {
    id: "shoot",
    title: "하루 촬영 플랜",
    cover: "/media/launch.jpg",
    summary: "필수 컷을 먼저 정하고 촬영 순서와 준비 상태를 연결합니다.",
    groups: [
      {
        title: "촬영 브리프",
        color: "cream",
        items: [
          {
            kind: "document",
            title: "당일 목표",
            body: "발사부터 달 표면 착륙까지 세 컷으로 연결한다. 마지막 발자국에 충분한 정적을 남긴다.",
            hint: "오늘 반드시 확보할 장면과 마감 시간을 적으세요.",
          },
          {
            kind: "tasks",
            title: "출발 전 점검",
            body: "[ ] 배터리와 저장 매체 확인\n[ ] 촬영 순서 공유\n[ ] 현장음 테스트",
          },
          {
            kind: "note",
            title: "대체 촬영안",
            body: "외경 대기 시간이 길어지면 장비와 소품 디테일을 먼저 촬영한다.",
            hint: "일정이 바뀌면 먼저 찍을 컷을 적으세요.",
          },
        ],
      },
      {
        title: "필수 커버리지",
        color: "blue",
        items: [
          {
            kind: "shot",
            title: "출발",
            image: "/media/launch.jpg",
            body: "발사대에서 연기가 퍼진다.",
            camera: "와이드 · 고정",
            seconds: 5,
          },
          {
            kind: "shot",
            title: "도착",
            image: "/media/surface.jpg",
            body: "우주인과 착륙선의 거리를 보인다.",
            camera: "풀 샷",
            seconds: 4,
          },
          {
            kind: "shot",
            title: "남은 자국",
            image: "/media/footprint.jpg",
            body: "표면의 질감으로 마무리한다.",
            camera: "디테일",
            seconds: 3,
          },
        ],
      },
      {
        title: "현장 운영",
        color: "sage",
        items: [
          {
            kind: "table",
            title: "촬영 순서",
            columns: ["시각", "장면", "준비"],
            rows: [
              ["08:30", "출발", "카메라 세팅"],
              ["10:00", "도착", "동선 확인"],
              ["11:00", "남은 자국", "접사 렌즈"],
            ],
          },
          {
            kind: "kanban",
            title: "준비 상태",
            lanes: [
              { title: "준비", items: ["접사 렌즈 확인"] },
              { title: "진행", items: ["콜시트 공유"] },
              { title: "완료", items: [] },
            ],
          },
          {
            kind: "tasks",
            title: "철수 전 확인",
            body: "[ ] 필수 컷 재생\n[ ] 룸톤 확인\n[ ] 두 번째 저장 매체 검증",
          },
        ],
      },
    ],
  },
  {
    id: "short",
    title: "15초 숏폼 콘티",
    cover: "/frames/bunny-075.jpg",
    summary:
      "훅·전환·엔딩을 실제 타임라인으로 연결하고 세로 화면을 점검합니다.",
    groups: [
      {
        title: "첫 장면의 약속",
        color: "sage",
        items: [
          {
            kind: "note",
            title: "오프닝 질문",
            body: "토끼가 멈춰 본 것은 무엇일까?",
            hint: "첫 2초에 시청자가 궁금해할 질문을 적으세요.",
          },
          {
            kind: "reference",
            title: "표정 레퍼런스",
            image: "/frames/bunny-140.jpg",
          },
          {
            kind: "tasks",
            title: "세로 화면 점검",
            body: "[ ] 얼굴이 UI에 가려지지 않음\n[ ] 무음에서도 첫 화면이 읽힘",
          },
        ],
      },
      {
        title: "15초 타임라인",
        color: "blue",
        items: [
          {
            kind: "shot",
            title: "훅",
            image: "/frames/bunny-075.jpg",
            camera: "클로즈업",
            body: "멈춘 표정을 먼저 보여 준다.",
            seconds: 2,
          },
          {
            kind: "shot",
            title: "전환",
            image: "/frames/bunny-189.jpg",
            camera: "미디엄",
            body: "시선이 향하는 나비를 드러낸다.",
            seconds: 8,
          },
          {
            kind: "shot",
            title: "엔딩",
            image: "/frames/bunny-096.jpg",
            camera: "와이드",
            body: "시야를 열고 다음 움직임을 기다린다.",
            seconds: 5,
          },
        ],
      },
      {
        title: "편집과 게시",
        color: "lavender",
        items: [
          {
            kind: "table",
            title: "자막 큐",
            columns: ["구간", "화면", "자막"],
            rows: [
              ["0–2초", "얼굴", "어디를 보고 있을까?"],
              ["2–10초", "나비", ""],
              ["10–15초", "초원", ""],
            ],
          },
          {
            kind: "note",
            title: "오디오 큐",
            body: "첫 프레임에 주변음을 열고, 시선이 옮겨가는 순간 음악을 낮춘다.",
            hint: "첫 소리와 컷 전환의 관계를 적으세요.",
          },
          {
            kind: "tasks",
            title: "게시 전 검토",
            body: "[ ] 세로 크롭 확인\n[ ] 자막 시간 확인\n[ ] 마지막 프레임 확인",
          },
        ],
      },
    ],
  },
];
let productionCatalog;
function loadProductionFrames() {
  if (!productionCatalog)
    productionCatalog = api("/api/frames").catch((e) => {
      productionCatalog = null;
      throw e;
    });
  return productionCatalog;
}
function libraryFrame(f) {
  return {
    key: f.image,
    title: f.title,
    image: f.image,
    source: f.source,
    credit: f.credit,
    rights: f.license + " " + f.licenseURL,
    detail: [f.film, f.edition, filmTime(f.seconds)].filter(Boolean).join(" · "),
    notes: [f.shot, f.light, "원본 영상에서 프레임 발췌 및 축소"].filter(Boolean).join(" · "),
    camera: f.shot,
    light: f.light,
    provider: f.film,
  };
}
function imageCredits(r) {
  return [r.detail, r.camera, r.light, r.key?.startsWith("/frames/") ? "프레임 발췌 및 축소" : "", r.credit, r.rights, r.source].filter(Boolean).join("\n");
}
function libraryMaterial(r, place) {
  const c = {
    ...material(r.source ? "link" : "image", r.title, imageCredits(r), place),
    image: r.image,
  };
  if (r.source)
    Object.assign(c, {
      url: r.source,
      provider: r.provider || "",
      rights: r.rights || "",
      credit: r.credit || "",
    });
  return c;
}
function productionOrigin() {
  const bottoms = boardItems(current).map(
    (i) =>
      i.y +
      (i.height ||
        document.querySelector('[data-tile="' + i.id + '"]')?.offsetHeight ||
        220),
  );
  return { x: 56, y: bottoms.length ? Math.max(...bottoms) + 112 : 76 };
}
async function applyProductionPlan(plan, full) {
  const owner = current,
    folder = boardFolder(owner),
    frames = await loadProductionFrames();
  if (current !== owner || view !== "canvas" || boardFolder(owner) !== folder)
    throw Error("보드가 변경되었습니다. 구성을 다시 선택해 주세요.");
  const refs = new Map(frames.map((f) => [f.image, libraryFrame(f)])),
    origin = productionOrigin(),
    cards = [],
    shots = [],
    groups = [],
    edges = [];
  plan.groups.forEach((group, col) => {
    const members = [];
    for (const [row, s] of group.items.entries()) {
      const place = {
        x: origin.x + col * 344,
        y: origin.y + row * 236,
        width: 284,
        height: 196,
      };
      const r = refs.get(s.image);
      let c;
      if (s.kind === "shot") {
        c = {
          ...blankShot(),
          ...place,
          title: s.title,
          action: full ? s.body : "",
          camera: full ? s.camera : "",
          seconds: full ? s.seconds : 0,
          image: full ? s.image || "" : "",
          notes: full && r ? imageCredits(r) : "",
        };
        if (shots.length) edges.push([shots.at(-1).id, c.id]);
        shots.push(c);
      } else {
        if (s.kind === "reference" && full)
          c = libraryMaterial({ ...r, title: s.title }, place);
        else if (s.kind === "reference")
          c = { ...material("image", s.title, "", place), image: "" };
        else if (!full && s.kind === "palette")
          c = material("palette", s.title, "#B5BAB4", place);
        else {
          c = material(
            s.kind,
            s.title,
            full || s.kind === "tasks" ? s.body || "" : s.hint || "",
            place,
          );
          if (s.kind === "table")
            Object.assign(c, {
              columns: [...s.columns],
              rows: full ? structuredClone(s.rows) : [s.columns.map(() => "")],
            });
          if (s.kind === "kanban")
            c.lanes = s.lanes.map((l) => ({
              title: l.title,
              items: full ? [...l.items] : [],
            }));
        }
        cards.push(c);
      }
      members.push(c.id);
    }
    groups.push({
      id: crypto.randomUUID(),
      title: group.title,
      color: group.color,
      members,
      folded: false,
    });
  });
  await persist({
    ...owner,
    cards: [...owner.cards, ...cards],
    shots: [...owner.shots, ...shots],
    groups: [...owner.groups, ...groups],
    edges: [...owner.edges, ...edges],
  });
  if (!shelfWide.matches) toggleShelf(false);
  revealProductionRows([...cards, ...shots]);
  notice(plan.title + " 구성을 추가했습니다.");
}
function revealProductionRows(rows) {
  const v = $("viewport");
  if (!v || !rows.length) return;
  const x = Math.min(...rows.map((r) => r.x)),
    y = Math.min(...rows.map((r) => r.y));
  const w = Math.max(...rows.map((r) => r.x + (r.width || 238))) - x + 60,
    h = Math.max(...rows.map((r) => r.y + (r.height || 220))) - y + 100;
  const state = canvasViews.get(boardViewKey(current));
  if (!state) return;
  state.zoom = Math.max(
    0.18,
    Math.min(1, (v.clientWidth - 40) / w, (v.clientHeight - 100) / h),
  );
  state.left = Math.max(
    0,
    boardInset +
      (x - 24) * state.zoom -
      Math.max(12, (v.clientWidth - w * state.zoom) / 2),
  );
  state.top = Math.max(0, boardInset + (y - 46) * state.zoom - 40);
  render();
}
function previewProductionPlan(plan) {
  let full = true;
  modal(
    plan.title,
    '<p class="prod-summary">' +
      escapeHtml(plan.summary) +
      '</p><div id="prodModes" class="prod-switch"><button type="button" data-full="yes" aria-pressed="true">예시 포함</button><button type="button" data-full="no" aria-pressed="false">빈 양식</button></div><div id="planPreview"></div>',
    "이 보드에 추가",
    () => applyProductionPlan(plan, full),
  );
  dlg.classList.add("production-preview");
  cleanUp = () => dlg.classList.remove("production-preview");
  function draw() {
    $("planPreview").innerHTML = plan.groups
      .map(
        (g) =>
          '<section data-color="' +
          g.color +
          '"><h3>' +
          escapeHtml(g.title) +
          "</h3>" +
          g.items
            .map(
              (s) =>
                "<article>" +
                (full && s.image ? '<img src="' + s.image + '" alt="">' : "") +
                "<strong>" +
                escapeHtml(s.title) +
                "</strong><small>" +
                escapeHtml(
                  full
                    ? s.body ||
                        s.camera ||
                        s.columns?.join(" · ") ||
                        s.lanes?.map((l) => l.title).join(" · ") ||
                        "레퍼런스 이미지"
                    : s.hint ||
                        {
                          shot: "콘티 컷",
                          reference: "레퍼런스 자리",
                          kanban: "상태별 작업",
                          table: s.columns?.join(" · "),
                          tasks: "확인 항목",
                          palette: "색상 견본",
                        }[s.kind] ||
                        "메모",
                ) +
                "</small></article>",
            )
            .join("") +
          "</section>",
      )
      .join("");
  }
  $("prodModes").onclick = (e) => {
    const b = e.target.closest("[data-full]");
    if (!b) return;
    full = b.dataset.full === "yes";
    for (const n of $("prodModes").children)
      n.setAttribute("aria-pressed", n === b);
    draw();
  };
  draw();
}
let shelfView = "plans",
  shelfScope = "",
  shelfSource = "project",
  shelfQuery = "",
  shelfFilm = "",
  planQuery = "",
  planCategory = "",
  shelfPicks = new Set(),
  shelfRows = [],
  shelfEpoch = 0;
const shelfWide = matchMedia("(min-width:1150px)");
function shelfIsOpen() {
  const pref = localStorage.getItem(
    "flowcorners.shelf." + (shelfWide.matches ? "wide" : "compact"),
  );
  return pref === null ? shelfWide.matches : pref === "open";
}
function toggleShelf(open) {
  localStorage.setItem(
    "flowcorners.shelf." + (shelfWide.matches ? "wide" : "compact"),
    open ? "open" : "closed",
  );
  syncShelf();
  if (!open) $("shelfToggle").focus();
}
function projectReferences() {
  const result = [];
  for (const c of [...current.shots, ...current.cards]) {
    if (!c.image) continue;
    result.push({
      key: c.id,
      image: c.image,
      title: c.title,
      source: c.url,
      credit: c.credit,
      rights: c.rights,
      provider: c.provider,
      detail: c.provider || (!c.kind ? "콘티 컷" : materialTypes[c.kind]),
      camera: c.camera || "",
      notes: c.notes || c.body || "",
    });
  }
  return result;
}
function selectedReferences() {
  const all = new Map(shelfRows.map((r) => [r.key, r]));
  return [...shelfPicks].map((k) => all.get(k)).filter(Boolean);
}
function sourceCaption(ref) {
  return [
    ...new Set(
      [imageCredits(ref), ref.notes]
        .filter(Boolean)
        .join("\n")
        .split("\n")
        .filter(Boolean),
    ),
  ]
    .join("\n")
    .slice(0, 4000);
}
function planSheet(refs) {
  if (!shelfWide.matches) toggleShelf(false);
  const pages = [];
  const text = (x, y, w, h, content, size, color = "#29362f") => ({
    type: "text",
    x,
    y,
    w,
    h,
    text: content.slice(0, 3000),
    size,
    color,
  });
  for (let i = 0; i < refs.length; i += 2) {
    const pair = refs.slice(i, i + 2),
      layers = [text(45, 45, 900, 80, "레퍼런스 시트", 44)];
    pair.forEach((r, n) => {
      const x = 45 + n * 465,
        w = pair.length === 1 ? 910 : 440;
      layers.push(
        { type: "image", image: r.image, x, y: 160, w, h: 490 },
        text(x, 678, w, 83, r.title, 30),
        text(x, 774, w, 210, imageCredits(r), 16),
      );
    });
    pages.push({ bg: "#efeee7", layers });
  }
  artboardDialog(
    {
      ...material("artboard", "레퍼런스 시트", "", productionOrigin()),
      shape: "wide",
      pages,
    },
    false,
  );
}
async function placeReferences(refs, mode, point) {
  if (!refs.length || view !== "canvas") return;
  if (mode === "sheet") {
    planSheet(refs);
    return;
  }
  const base = current,
    at = point || productionOrigin(),
    rows = refs.map((r, n) => {
      const place = {
        x: at.x + (n % 3) * 280,
        y: at.y + Math.floor(n / 3) * 258,
        width: 250,
        height: 216,
      };
      if (mode === "shots")
        return {
          ...blankShot(),
          ...place,
          title: r.title,
          action: "",
          camera: r.camera || "",
          image: r.image,
          notes: sourceCaption(r),
        };
      const c = libraryMaterial(r, place);
      c.body = sourceCaption(r);
      return c;
    });
  const edges =
    mode === "shots" ? rows.slice(1).map((r, i) => [rows[i].id, r.id]) : [];
  const groups =
    rows.length < 2
      ? base.groups
      : [
          ...base.groups,
          {
            id: crypto.randomUUID(),
            title: mode === "shots" ? "레퍼런스 콘티" : "무드보드",
            color: mode === "shots" ? "blue" : "sage",
            members: rows.map((r) => r.id),
            folded: false,
          },
        ];
  const field = mode === "shots" ? "shots" : "cards";
  await persist({
    ...base,
    [field]: [...base[field], ...rows],
    groups,
    edges: [...base.edges, ...edges],
  });
  shelfPicks.clear();
  if (!shelfWide.matches) toggleShelf(false);
  if (!point) revealProductionRows(rows);
  else syncShelf();
  notice(
    rows.length +
      (mode === "shots"
        ? "개 컷을 샷리스트에 추가했습니다."
        : "개 이미지를 보드에 놓았습니다."),
  );
}
function selectShelfRef(key) {
  if (shelfPicks.has(key)) shelfPicks.delete(key);
  else if (shelfPicks.size < 32) shelfPicks.add(key);
  else return notice("한 번에 32장까지 선택할 수 있습니다.");
  drawShelfRefs();
  $("refGrid")
    ?.querySelector('[data-ref="' + CSS.escape(key) + '"]')
    ?.focus({ preventScroll: true });
}
function drawShelfRefs() {
  const grid = $("refGrid");
  if (!grid) return;
  const study = shelfSource === "study";
  $("shelfActions").hidden = study;
  const work = $("refFilm");
  const names = [...new Set(shelfRows.filter(r=>r.key.startsWith("/frames/")).map(r=>r.provider))];
  work.hidden = shelfSource !== "film";
  if (work.dataset.names !== JSON.stringify(names)) {
    work.innerHTML = '<option value="">모든 작품</option>' + names.map(n=>'<option>'+escapeHtml(n)+'</option>').join("");
    work.dataset.names = JSON.stringify(names);
  }
  work.value = shelfFilm;
  if (study) {
    const hits = documentaryStudies.filter(r=>[r.title,r.by,r.question].join(" ").toLowerCase().includes(shelfQuery.toLowerCase().trim()));
    grid.classList.add("study-list");
    grid.innerHTML = hits.map(r=>'<article class="study-card"><h3>'+escapeHtml(r.title)+'</h3><small>'+escapeHtml(r.by)+'</small><p>'+
      escapeHtml(r.question)+'</p><div><a href="'+escapeHtml(r.url)+'" target="_blank" rel="noopener noreferrer">작품 자료 ↗</a>'+
      '<button type="button" data-study="'+documentaryStudies.indexOf(r)+'">보드에 담기</button></div></article>').join("") || '<p class="shelf-empty">검색 결과가 없습니다.</p>';
    return;
  }
  grid.classList.remove("study-list");
  const visible = shelfRows.filter(
    (r) =>
      (shelfSource === "film") === r.key.startsWith("/frames/") &&
      (shelfSource !== "film" || !shelfFilm || r.provider === shelfFilm) &&
      [r.title, r.detail, r.camera, r.light, r.notes]
        .join(" ")
        .toLowerCase()
        .includes(shelfQuery.trim().toLowerCase()),
  );
  const picks = [...shelfPicks];
  grid.innerHTML =
    visible
      .map((r) => {
        const n = picks.indexOf(r.key),
          e = escapeHtml;
        return (
          '<button type="button" class="ref-thumb" data-ref="' +
          e(r.key) +
          '" draggable="true" aria-pressed="' +
          (n >= 0) +
          '"><span><img src="' +
          e(r.image) +
          '" alt="" loading="lazy"><i>' +
          (n < 0 ? "+" : n + 1) +
          "</i></span><strong>" +
          e(r.title) +
          "</strong><small>" +
          e(r.detail) +
          "</small></button>"
        );
      })
      .join("") ||
    '<p class="shelf-empty">' +
      (shelfQuery
        ? "검색 결과가 없습니다."
        : "아직 이미지가 없습니다. 영화 프레임을 선택하거나 보드에 사진을 놓으세요.") +
      "</p>";
  $("shelfCount").textContent = picks.length
    ? picks.length + "장 선택"
    : (shelfSource === "film" ? visible.length + "개 프레임" : "이미지를 선택하세요");
  $("shelfClear").disabled = !picks.length;
  for (const b of $("shelfActions").querySelectorAll("[data-place]"))
    b.disabled = !picks.length;
}
function showShelfPlans(body) {
  body.innerHTML = '<button type="button" class="sequence-entry" id="shelfSequence">'+surfaceIcon("spark")+
    '<span>연속 AI 콘티</span><b>↗</b></button><div class="ref-controls"><label class="shelf-search">'+surfaceIcon("research")+
    '<input type="search" id="planQuery" aria-label="구성안 검색" placeholder="구성안 검색"></label><select id="planCategory" aria-label="구성안 분야">'+
    '<option value="">모든 분야</option>'+[...new Set(productionPlans.map(p=>p.category || "기본 제작"))].map(c=>'<option>'+escapeHtml(c)+'</option>').join("")+
    '</select></div><p class="plan-count" id="planCount"></p><div class="plan-list" id="planList"></div><button class="shelf-all" type="button" id="allTactics">'+
    surfaceIcon("templates")+'전체 기획 양식 <span>↗</span></button>';
  function paint() {
    const query=planQuery.trim().toLowerCase();
    const plans=[...productionPlans.filter(p=>p.category),...productionPlans.filter(p=>!p.category)].filter(p=>(!planCategory || (p.category || "기본 제작")===planCategory) &&
      [p.title,p.summary,...p.groups.map(g=>g.title)].join(" ").toLowerCase().includes(query));
    $("planCount").textContent="구성안 "+plans.length+"개";
    $("planList").innerHTML=plans.map(p=>'<button type="button" class="plan-card" data-plan="'+p.id+'"><img loading="lazy" src="'+p.cover+
      '" alt=""><span><strong>'+escapeHtml(p.title)+'</strong><small>'+escapeHtml((p.category||"기본 제작")+" · "+p.groups.length+"개 컬럼")+
      '</small></span></button>').join("") || '<p class="shelf-empty">검색 결과가 없습니다.</p>';
  }
  $("planQuery").value=planQuery; $("planCategory").value=planCategory;
  $("planQuery").oninput=e=>{planQuery=e.target.value;paint();};
  $("planCategory").onchange=e=>{planCategory=e.target.value;paint();};
  $("planList").onclick=e=>{const b=e.target.closest("[data-plan]");if(b) previewProductionPlan(productionPlans.find(p=>p.id===b.dataset.plan));};
  $("shelfSequence").onclick=sequenceDialog; $("allTactics").onclick=templateLibrary; paint();
}
async function syncShelf() {
  const shelf = $("productionShelf"),
    toggle = $("shelfToggle"),
    visible = view === "canvas" && shelfIsOpen(),
    epoch = ++shelfEpoch;
  toggle.hidden = view !== "canvas";
  toggle.setAttribute("aria-expanded", String(visible));
  shelf.hidden = !visible;
  if (!visible) return;
  const scope = boardViewKey(current);
  if (scope !== shelfScope) {
    shelfScope = scope;
    shelfPicks.clear();
    shelfQuery = "";
    shelfFilm = "";
    shelfSource = projectReferences().length ? "project" : "film";
  }
  $("shelfTabs")
    .querySelectorAll("button")
    .forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.section === shelfView)),
    );
  const body = $("shelfBody");
  if (shelfView === "plans") {
    showShelfPlans(body);
    return;
  }
  const local = projectReferences();
  body.innerHTML =
    '<div class="ref-controls"><label class="shelf-search">' +
    surfaceIcon("research") +
    '<input id="refQuery" type="search" aria-label="레퍼런스 검색" placeholder="제목·작품·구도 검색"></label><select id="refSource" aria-label="레퍼런스 출처"><option value="project">프로젝트 이미지</option><option value="film">영화 프레임</option><option value="study">다큐 감상 노트</option></select><select id="refFilm" aria-label="작품 선택" hidden></select></div><div id="refGrid"></div><div id="shelfActions"><div><strong id="shelfCount"></strong><button type="button" id="shelfClear">선택 해제</button></div><div class="ref-actions"><button type="button" data-place="cards">보드에 담기</button><button type="button" data-place="shots">콘티로 만들기</button><button type="button" data-place="sheet">디자인 시트로 열기</button></div></div>';
  $("refQuery").value = shelfQuery;
  $("refSource").value = shelfSource;
  $("refFilm").onchange = e => { shelfFilm=e.target.value; drawShelfRefs(); };
  $("refQuery").oninput = (e) => {
    shelfQuery = e.target.value;
    drawShelfRefs();
  };
  $("refSource").onchange = (e) => {
    shelfSource = e.target.value;
    drawShelfRefs();
  };
  $("refGrid").onclick = async (e) => {
    const studyButton=e.target.closest("[data-study]");
    if(studyButton) {
      const r=documentaryStudies[Number(studyButton.dataset.study)];
      const card={...material("link",r.title,r.question,nextPlace()),url:r.url,provider:r.by};
      studyButton.disabled=true;
      try { await persist({...current,cards:[...current.cards,card]});focusCard(card); }
      catch(err){notice(err.message);studyButton.disabled=false;}
      return;
    }
    const b = e.target.closest("[data-ref]");
    if (b) selectShelfRef(b.dataset.ref);
  };
  $("refGrid").ondragstart = (e) => {
    const b = e.target.closest("[data-ref]");
    if (!b) return;
    e.dataTransfer.effectAllowed = "copy";
    e.dataTransfer.setData(
      "application/x-flowcorners-reference",
      JSON.stringify({ scope, key: b.dataset.ref }),
    );
  };
  $("shelfClear").onclick = () => {
    shelfPicks.clear();
    drawShelfRefs();
  };
  $("shelfActions").onclick = async (e) => {
    const b = e.target.closest("[data-place]");
    if (!b || b.disabled) return;
    const buttons = $("shelfActions").querySelectorAll("[data-place]");
    buttons.forEach((n) => (n.disabled = true));
    try {
      await placeReferences(selectedReferences(), b.dataset.place);
    } catch (err) {
      notice(err.message);
    } finally {
      if (epoch === shelfEpoch) drawShelfRefs();
    }
  };
  shelfRows = local;
  drawShelfRefs();
  try {
    const frames = await loadProductionFrames();
    if (epoch !== shelfEpoch) return;
    const library = frames.map(libraryFrame),
      byImage = new Map(library.map((r) => [r.image, r]));
    shelfRows = [
      ...local.map((r) => {
        const f = byImage.get(r.image);
        return f
          ? {
              ...f,
              key: r.key,
              title: r.title,
              notes: r.notes,
              camera: r.camera || f.camera,
            }
          : r;
      }),
      ...library,
    ];
    const valid = new Set(shelfRows.map((r) => r.key));
    shelfPicks = new Set([...shelfPicks].filter((k) => valid.has(k)));
    drawShelfRefs();
  } catch (e) {
    if (epoch === shelfEpoch) notice(e.message);
  }
}
async function dropShelfReference(raw, pt) {
  try {
    const d = JSON.parse(raw);
    if (d.scope !== boardViewKey(current))
      throw Error("현재 보드의 자료를 다시 선택해 주세요.");
    const ref = shelfRows.find((r) => r.key === d.key);
    if (!ref) return;
    await placeReferences([ref], "cards", pt);
  } catch (e) {
    notice(e.message);
  }
}
document.addEventListener("DOMContentLoaded", () => {
  const entry = new URL(location.href);
  if (entry.searchParams.get("library") === "plans") {
    shelfView = "plans";
    localStorage.setItem(
      "flowcorners.shelf." + (shelfWide.matches ? "wide" : "compact"),
      "open",
    );
    entry.searchParams.delete("library");
    history.replaceState(history.state, "", entry);
    if (current) syncShelf();
  }
  $("shelfToggle").onclick = () => toggleShelf(!shelfIsOpen());
  $("closeShelf").onclick = () => toggleShelf(false);
  $("shelfTabs").onclick = (e) => {
    const b = e.target.closest("[data-section]");
    if (b) {
      shelfView = b.dataset.section;
      syncShelf();
    }
  };
  $("productionShelf").addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !dlg.open) {
      e.preventDefault();
      toggleShelf(false);
    }
  });
  shelfWide.addEventListener("change", () => {
    if (current) syncShelf();
  });
});
