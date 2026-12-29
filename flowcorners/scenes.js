"use strict";
function sceneEditor(group, selection = []) {
  const items = boardItems(current),
    chosen = new Set(group ? group.members : selection);
  const owner = new Map(
    (current.groups || []).flatMap((g) => g.members.map((id) => [id, g])),
  );
  const choices = items
    .map((item) => {
      const other = owner.get(item.id);
      const locked = other && other.id !== group?.id;
      const type =
        item.kind === "shot"
          ? "컷 " + num(item.order)
          : materialTypes[item.kind];
      return (
        '<label><input type="checkbox" value="' +
        item.id +
        '" ' +
        (chosen.has(item.id) && !locked ? "checked " : "") +
        (locked ? "disabled" : "") +
        "><span>" +
        escapeHtml(item.title) +
        "</span><small>" +
        escapeHtml(locked ? other.title : type) +
        "</small></label>"
      );
    })
    .join("");
  const canSuggest =
    !group &&
    !selection.length &&
    current.shots.some(
      (s) => (s.folder || "") === boardFolder(current) && !owner.has(s.id),
    );
  modal(
    group ? "장면 그룹 편집" : "새 장면 그룹",
    (canSuggest
      ? '<button type="button" class="scene-suggest" id="suggestScenes">' +
        surfaceIcon("line") +
        " 연결된 컷별로 자동 묶기 <span>미리보기 →</span></button>"
      : "") +
      input("sceneTitle", "장면 이름", group?.title || "", 100) +
      '<label for="sceneColor">그룹 색</label><select id="sceneColor">' +
      Object.entries(materialColors)
        .map(
          ([color, title]) =>
            '<option value="' +
            color +
            '" ' +
            (color === (group?.color || "sage") ? "selected" : "") +
            ">" +
            title +
            "</option>",
        )
        .join("") +
      '</select><fieldset class="scene-members"><legend>장면에 포함할 카드</legend>' +
      (choices || "<p>먼저 보드에 컷이나 자료를 추가해 주세요.</p>") +
      "</fieldset>" +
      (group
        ? '<div class="scene-editor-tools"><button type="button" class="outline" id="sceneSheet">촬영표 다운로드</button><button type="button" class="danger" id="ungroup">그룹 해제</button></div>'
        : ""),
    group ? "변경 저장" : "그룹 만들기",
    async () => {
      const title = $("sceneTitle").value.trim();
      const members = [
        ...document.querySelectorAll(".scene-members input:checked"),
      ].map((el) => el.value);
      if (!title || !members.length)
        throw Error("장면 이름을 입력하고 카드를 한 개 이상 선택해 주세요.");
      const next = {
        id: group?.id || crypto.randomUUID(),
        title,
        members,
        folded: group?.folded || false,
        color: $("sceneColor").value,
      };
      const groups = group
        ? current.groups.map((g) => (g.id === group.id ? next : g))
        : [...(current.groups || []), next];
      const state = canvasViews.get(boardViewKey(current));
      await persist({ ...current, groups });
      if (state?.selecting) $("clearSelection")?.click();
      notice(group ? "장면 그룹을 저장했습니다." : "장면 그룹을 만들었습니다.");
    },
  );
  $("sceneTitle").focus();
  if (canSuggest) $("suggestScenes").onclick = suggestScenes;
  if (!group) return;
  $("ungroup").onclick = async () => {
    if (busy) return;
    setDialogBusy(true);
    try {
      await persist({
        ...current,
        groups: current.groups.filter((g) => g.id !== group.id),
      });
      dlg.close();
      notice("그룹을 해제했습니다. 카드는 보드에 남습니다.");
    } catch (e) {
      $("formError").textContent = e.message;
    } finally {
      setDialogBusy(false);
    }
  };
  $("sceneSheet").onclick = async (e) => {
    const button = e.currentTarget;
    button.disabled = true;
    try {
      await exportSceneSheet(current, group);
      notice("저장된 장면의 촬영표를 내려받았습니다.");
    } catch (error) {
      $("formError").textContent = error.message;
    } finally {
      button.disabled = false;
    }
  };
}

function mountScenes(stage, tiles, state, redraw) {
  const walls = new Map(),
    folded = new Map();
  for (const group of current.groups || []) {
    const wall = document.createElement("section");
    wall.className = "scene-wall";
    wall.dataset.color = group.color;
    wall.dataset.group = group.id;
    wall.setAttribute("aria-label", group.title);
    wall.innerHTML =
      '<header><button class="fold-group" aria-expanded="' +
      !group.folded +
      '" title="' +
      (group.folded ? "장면 펼치기" : "장면 접기") +
      '" aria-label="' +
      (group.folded ? "장면 펼치기" : "장면 접기") +
      '">' +
      (group.folded ? "▸" : "▾") +
      "</button><strong>" +
      escapeHtml(group.title) +
      "</strong><small>" +
      group.members.length +
      '개</small><button class="edit-group" title="장면 그룹 편집" aria-label="장면 그룹 편집">' +
      surfaceIcon("edit") +
      "</button></header>";
    const header = wall.querySelector("header"),
      members = group.members.map((id) => tiles.get(id)).filter(Boolean);
    if (!members.length) continue;
    stage.insertBefore(wall, stage.firstChild);
    walls.set(group.id, { wall, members, group });
    if (group.folded)
      for (const tile of members) {
        folded.set(tile.dataset.tile, wall);
        tile.inert = true;
        tile.classList.add("folded-member");
      }
    wall.classList.toggle("folded", group.folded);
    wall.querySelector(".edit-group").onclick = () => sceneEditor(group);
    wall.querySelector(".fold-group").onclick = async (e) => {
      const button = e.currentTarget;
      button.disabled = true;
      try {
        await persist({
          ...current,
          groups: current.groups.map((g) =>
            g.id === group.id ? { ...g, folded: !g.folded } : g,
          ),
        });
      } catch (error) {
        button.disabled = false;
        notice(error.message);
      }
    };
    header.onpointerdown = (e) => {
      if (e.button !== 0 || e.target.closest("button")) return;
      e.stopPropagation();
      e.preventDefault();
      const startX = e.clientX,
        startY = e.clientY,
        positions = members.map((tile) => ({
          tile,
          x: tile.offsetLeft,
          y: tile.offsetTop,
        }));
      const clamp = (v, min, max) => Math.max(min, Math.min(v, max));
      const minX = -Math.min(...positions.map((p) => p.x)),
        maxX = 100000 - Math.max(...positions.map((p) => p.x));
      const minY = -Math.min(...positions.map((p) => p.y)),
        maxY = 100000 - Math.max(...positions.map((p) => p.y));
      let dx = 0,
        dy = 0;
      header.setPointerCapture(e.pointerId);
      const move = (ev) => {
        dx = clamp(Math.round((ev.clientX - startX) / state.zoom), minX, maxX);
        dy = clamp(Math.round((ev.clientY - startY) / state.zoom), minY, maxY);
        for (const { tile, x, y } of positions) {
          tile.style.left = x + dx + "px";
          tile.style.top = y + dy + "px";
        }
        redraw();
      };
      const end = () => {
        header.onpointermove =
          header.onpointercancel =
          header.onpointerup =
            null;
      };
      header.onpointermove = move;
      header.onpointercancel = () => {
        end();
        render();
      };
      header.onpointerup = async () => {
        end();
        if (!dx && !dy) return;
        const coords = new Map(
          positions.map((p) => [
            p.tile.dataset.tile,
            { x: p.x + dx, y: p.y + dy },
          ]),
        );
        const shift = (row) =>
          coords.has(row.id) ? { ...row, ...coords.get(row.id) } : row;
        try {
          await persist({
            ...current,
            cards: current.cards.map(shift),
            shots: current.shots.map(shift),
          });
        } catch (error) {
          render();
          notice(error.message);
        }
      };
    };
  }
  function layout() {
    for (const { wall, members, group } of walls.values()) {
      const x = Math.min(...members.map((t) => t.offsetLeft)) - 10,
        y = Math.min(...members.map((t) => t.offsetTop)) - 40;
      const right = Math.max(
          ...members.map((t) => t.offsetLeft + t.offsetWidth),
        ),
        bottom = Math.max(...members.map((t) => t.offsetTop + t.offsetHeight));
      Object.assign(wall.style, {
        left: x + "px",
        top: y + "px",
        width: (group.folded ? 258 : right - x + 10) + "px",
        height: (group.folded ? 34 : bottom - y + 10) + "px",
      });
    }
  }
  layout();
  return {
    layout,
    anchor: (id) => folded.get(id) || tiles.get(id),
    wall: (id) => walls.get(id)?.wall,
    visible: () => [
      ...[...walls.values()].map((o) => o.wall),
      ...[...tiles.values()].filter((t) => !t.inert),
    ],
  };
}

function mountSceneTools(container, items, state, layer, jump) {
  const tools = document.createElement("div");
  tools.className = "scene-tools";
  tools.innerHTML =
    '<button id="sceneFinder" title="보드 찾기 (⌘/Ctrl K)">' +
    surfaceIcon("research") +
    '보드 찾기</button><span></span><button id="newScene">' +
    surfaceIcon("plus") +
    "장면 그룹</button>";
  container.append(tools);
  $("newScene").onclick = () =>
    sceneEditor(null, state.selecting ? state.selected : []);
  $("sceneFinder").onclick = () => {
    const groups = (current.groups || []).filter((g) => layer.wall(g.id)),
      byMember = new Map(groups.flatMap((g) => g.members.map((id) => [id, g])));
    const entries = [
      ...groups.map((g) => ({
        id: g.id,
        title: g.title,
        kind: "장면 그룹",
        detail: g.members.length + "개 카드",
        icon: "memory",
        node: layer.wall(g.id),
      })),
      ...boardItems(current, false).map((i) => {
        const kind =
            i.kind === "shot" ? "컷 " + num(i.order) : materialTypes[i.kind],
          group = byMember.get(i.id);
        return {
          id: i.id,
          title: i.title,
          kind,
          detail: [
            folderPath(i.folder)
              .map((f) => f.title)
              .join(" › "),
            group?.title,
          ]
            .filter(Boolean)
            .join(" · "),
          folder: i.folder || "",
          text: [i.body, i.camera, i.action, i.audio, i.notes, i.url]
            .filter(Boolean)
            .join(" "),
          icon: i.kind === "shot" ? "timeline" : i.kind,
          node: layer.anchor(i.id),
          folded: group?.folded,
        };
      }),
    ];
    const actions = [
      ["템플릿 찾기", "templates", templateLibrary],
      ["팀 공유·초대", "memory", teamAdmin],
      ["자료 가져오기·내보내기", "export", exchangeDialog],
      ["영화 프레임 검색", "image", filmLibraryDialog],
      ["영상 프레임 캡처", "timeline", frameCaptureDialog],
      ["AI 이미지 생성", "spark", generateImageDialog],
      ["AI 보드 배치", "canvas", layoutDialog],
      ...[
        "artboard",
        "folder",
        "sketch",
        "table",
        "kanban",
        "note",
        "tasks",
      ].map((k) => [
        materialTypes[k] + " 추가",
        k,
        () => editMaterial(null, k, nextPlace()),
      ]),
    ].map(([title, icon, run]) => ({
      title,
      icon,
      kind: "도구",
      detail: "",
      run,
    }));
    let section = "board",
      matches = [],
      active = 0;
    modal(
      "보드 찾기",
      '<div class="finder-tabs"><button type="button" id="findBoards" aria-pressed="true">보드 전체</button><button type="button" id="findTools" aria-pressed="false">작업 도구</button></div><label for="findOnBoard">검색어</label><input id="findOnBoard" type="search" autocomplete="off" placeholder="제목, 본문, 하위 보드 또는 도구 이름"><div class="scene-results" id="sceneResults"></div>',
      "보드에서 보기",
      () => {
        const hit = matches[active];
        if (!hit) throw Error("검색 결과를 선택해 주세요.");
        if (hit.run) {
          dlg.addEventListener(
            "close",
            () =>
              queueMicrotask(() =>
                Promise.resolve()
                  .then(hit.run)
                  .catch((e) => notice(e.message)),
              ),
            { once: true },
          );
          return;
        }
        if (hit.folder !== undefined && hit.folder !== boardFolder(current)) {
          enterFolder(hit.folder);
          const card = boardItems(current).find((x) => x.id === hit.id);
          if (card) focusCard(card);
          const tile = document.querySelector('[data-tile="' + hit.id + '"]');
          if (tile && !tile.inert) tile.click();
          else notice("접힌 장면 그룹 안에 있는 카드입니다.");
          return;
        }
        if (hit.node) jump(hit.node);
        if (hit.folded) notice("카드가 들어 있는 접힌 장면으로 이동했습니다.");
      },
    );
    function highlight() {
      for (const b of $("sceneResults").querySelectorAll("button"))
        b.classList.toggle(
          "current-result",
          Number(b.dataset.result) === active,
        );
    }
    function search() {
      const q = $("findOnBoard")
        .value.trim()
        .toLocaleLowerCase()
        .split(/\s+/)
        .filter(Boolean);
      matches = (section === "board" ? entries : actions).filter((row) => {
        const text = [row.kind, row.title, row.detail, row.text || ""]
          .join(" ")
          .toLocaleLowerCase();
        return q.every((word) => text.includes(word));
      });
      active = 0;
      $("sceneResults").innerHTML =
        matches
          .map(
            (row, i) =>
              '<button type="button" data-result="' +
              i +
              '">' +
              surfaceIcon(row.icon) +
              "<span><strong>" +
              escapeHtml(row.title) +
              "</strong><small>" +
              escapeHtml([row.kind, row.detail].filter(Boolean).join(" · ")) +
              "</small></span></button>",
          )
          .join("") || "<p>일치하는 장면이나 카드가 없습니다.</p>";
      $("submit").disabled = !matches.length;
      highlight();
    }
    for (const [id, value] of [
      ["findBoards", "board"],
      ["findTools", "tools"],
    ])
      $(id).onclick = () => {
        section = value;
        $("findBoards").setAttribute("aria-pressed", value === "board");
        $("findTools").setAttribute("aria-pressed", value === "tools");
        $("submit").textContent =
          value === "board" ? "보드에서 보기" : "도구 열기";
        search();
        $("findOnBoard").focus();
      };
    $("findOnBoard").oninput = search;
    $("findOnBoard").onkeydown = (e) => {
      if (
        e.isComposing ||
        !["ArrowDown", "ArrowUp"].includes(e.key) ||
        !matches.length
      )
        return;
      e.preventDefault();
      active =
        (active + (e.key === "ArrowDown" ? 1 : -1) + matches.length) %
        matches.length;
      highlight();
      $("sceneResults").children[active].scrollIntoView({ block: "nearest" });
    };
    $("sceneResults").onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      active = Number(b.dataset.result);
      $("form").requestSubmit();
    };
    search();
    $("findOnBoard").focus();
  };
}

async function exportSceneSheet(project, group) {
  const member = new Set(group.members),
    cards = project.cards.filter((c) => member.has(c.id)),
    shots = project.shots
      .map((s, i) => ({ ...s, order: i + 1 }))
      .filter((s) => member.has(s.id));
  const esc = escapeHtml,
    images = new Map();
  for (const src of new Set(
    [...shots, ...cards].map((c) => c.image).filter(Boolean),
  )) {
    const response = await fetch(src);
    if (!response.ok) throw Error("촬영표에 포함할 이미지를 읽지 못했습니다.");
    images.set(src, await dataURL(await response.blob()));
  }
  const image = (c) =>
    c.image ? '<img alt="" src="' + esc(images.get(c.image)) + '">' : "";
  const field = (name, text) =>
    text ? "<p><b>" + name + "</b> " + esc(text) + "</p>" : "";
  const rows = shots
    .map(
      (s) =>
        "<article>" +
        image(s) +
        "<small>컷 " +
        num(s.order) +
        " · " +
        s.seconds +
        "초 · " +
        esc(s.status) +
        "</small><h3>" +
        esc(s.title) +
        "</h3>" +
        field("카메라", s.camera) +
        field("액션", s.action) +
        field("오디오", s.audio) +
        field("촬영 메모", s.notes) +
        "</article>",
    )
    .join("");
  const refs = cards
    .map(
      (c) =>
        "<article>" +
        image(c) +
        "<small>" +
        esc(materialTypes[c.kind]) +
        "</small><h3>" +
        esc(c.title) +
        "</h3>" +
        (c.kind === "tasks"
          ? c.body
              .split("\n")
              .filter(Boolean)
              .map((line) => {
                const t = taskLine(line);
                return (
                  "<p>" + (t.done ? "☑" : "☐") + " " + esc(t.text) + "</p>"
                );
              })
              .join("")
          : field("", c.body)) +
        field("출처", c.url) +
        (c.kind === "file" ? field("첨부 파일", c.mime) : "") +
        "</article>",
    )
    .join("");
  const html =
    '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
    esc(group.title) +
    ' · 촬영표</title><style>*{box-sizing:border-box}body{max-width:860px;margin:35px auto;padding:0 20px;color:#28342e;font:15px/1.6 system-ui,sans-serif}header{border-bottom:2px solid #728579}button{float:right;padding:6px 12px;color:inherit;background:white;border:1px solid #a9b5ad;border-radius:5px}h1,h2,h3,p{margin:.3em 0}h2{font-size:18px;margin-top:20px}small{color:#52625a}article{display:flow-root;padding:12px 0;border-bottom:1px solid #cbd3cb;break-inside:avoid}article img{width:140px;max-height:100px;object-fit:contain;float:right;margin-left:12px}p{white-space:pre-wrap;overflow-wrap:anywhere}@media print{button{display:none}body{margin:0}h2{break-after:avoid}}@page{size:A4;margin:15mm}</style><header><button onclick="window.print()">인쇄 / PDF</button><small>flowcorners · ' +
    esc(project.name) +
    "</small><h1>" +
    esc(group.title) +
    "</h1><p>장면 촬영표 · " +
    shots.length +
    "컷 · " +
    shots.reduce((n, s) => n + s.seconds, 0) +
    "초 · 자료 " +
    cards.length +
    "개</p></header>" +
    (rows ? "<h2>촬영 컷</h2>" + rows : "") +
    (refs ? "<h2>준비 자료</h2>" + refs : "") +
    "</html>";
  const url = URL.createObjectURL(
    new Blob([html], { type: "text/html;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = group.title + "-촬영표.html";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function suggestScenes() {
  const groups = current.groups || [],
    used = new Set(groups.flatMap((g) => g.members));
  const shots = new Set(current.shots.map((s) => s.id)),
    links = new Map();
  for (const [a, b] of current.edges) {
    if (shots.has(a) === shots.has(b)) continue;
    const [shot, card] = shots.has(a) ? [a, b] : [b, a];
    if (!links.has(card)) links.set(card, []);
    links.get(card).push(shot);
  }
  const references = new Map();
  for (const card of current.cards) {
    if ((card.folder || "") !== boardFolder(current)) continue;
    const linked = links.get(card.id);
    if (used.has(card.id) || linked?.length !== 1) continue;
    if (!references.has(linked[0])) references.set(linked[0], []);
    references.get(linked[0]).push(card);
  }
  const colors = ["sage", "blue", "cream", "lavender"];
  const proposals = current.shots.flatMap((s, index) => {
    if ((s.folder || "") !== boardFolder(current)) return [];
    if (used.has(s.id)) return [];
    const refs = references.get(s.id) || [];
    return [
      {
        id: crypto.randomUUID(),
        title: s.title.slice(0, 100),
        members: [s.id, ...refs.map((r) => r.id)],
        color: colors[index % colors.length],
        folded: false,
        summary: refs.map((r) => r.title).join(" · "),
        number: index + 1,
      },
    ];
  });
  modal(
    "컷별 장면 그룹 미리보기",
    '<p class="hint">각 컷과 그 컷에만 연결된 자료를 묶습니다. 여러 컷에서 쓰는 자료는 보드에 따로 남습니다.</p><fieldset class="scene-members scene-proposals"><legend>만들 장면</legend>' +
      proposals
        .map(
          (g, index) =>
            '<label><input type="checkbox" value="' +
            index +
            '" checked><span><strong>컷 ' +
            num(g.number) +
            "　" +
            escapeHtml(g.title) +
            "</strong><small>" +
            escapeHtml(g.summary || "컷만 포함") +
            "</small></span></label>",
        )
        .join("") +
      "</fieldset>",
    "선택한 그룹 만들기",
    async () => {
      const accepted = [
        ...document.querySelectorAll(".scene-proposals input:checked"),
      ].map((input) => {
        const { summary, number, ...g } = proposals[Number(input.value)];
        return g;
      });
      if (!accepted.length) throw Error("만들 장면을 선택해 주세요.");
      await persist({ ...current, groups: [...groups, ...accepted] });
      notice(accepted.length + "개 장면 그룹을 만들었습니다.");
    },
  );
}

const shotFilters = new Map();
function listFilter(project) {
  if (!shotFilters.has(project.id))
    shotFilters.set(project.id, { group: "", status: "" });
  const filter = shotFilters.get(project.id);
  if (
    filter.group &&
    filter.group !== "none" &&
    !project.groups?.some((g) => g.id === filter.group)
  )
    filter.group = "";
  return filter;
}
function shotListRows(project) {
  const owners = new Map(
      (project.groups || []).flatMap((g) => g.members.map((id) => [id, g])),
    ),
    filter = listFilter(project);
  return project.shots
    .map((shot, i) => ({ shot, order: i + 1, group: owners.get(shot.id) }))
    .filter(
      (row) =>
        (!filter.group ||
          (filter.group === "none"
            ? !row.group
            : row.group?.id === filter.group)) &&
        (!filter.status || row.shot.status === filter.status),
    );
}
function shotListSummary(rows) {
  return (
    rows.length +
    "컷 · " +
    rows.reduce((time, row) => time + row.shot.seconds, 0) +
    "초 · 촬영 완료 " +
    rows.filter((row) => row.shot.status === "촬영 완료").length +
    "컷"
  );
}
function drawSceneShotList(container) {
  const esc = escapeHtml,
    filter = listFilter(current),
    rows = shotListRows(current),
    statuses = ["초안", "촬영 준비", "촬영 완료"];
  const opt = (id, label, selected) =>
    '<option value="' +
    esc(id) +
    '" ' +
    (id === selected ? "selected" : "") +
    ">" +
    esc(label) +
    "</option>";
  const statusesHtml = (value) =>
    statuses.map((s) => opt(s, s, value)).join("");
  const headers = [
    "컷",
    "장면 그룹",
    "컷 제목",
    "카메라",
    "액션",
    "오디오",
    "길이",
    "촬영 상태",
  ];
  container.innerHTML =
    '<div class="shot-list-tools"><label>장면 그룹<select id="shotGroupFilter">' +
    opt("", "전체 장면", filter.group) +
    (current.groups || [])
      .map((g) => opt(g.id, g.title, filter.group))
      .join("") +
    opt("none", "그룹 없는 컷", filter.group) +
    '</select></label><label>촬영 상태<select id="shotStatusFilter">' +
    opt("", "전체 상태", filter.status) +
    statusesHtml(filter.status) +
    "</select></label><span>" +
    esc(shotListSummary(rows)) +
    '</span><button id="shotListCsv" class="outline" ' +
    (!rows.length ? "disabled" : "") +
    ">CSV 저장</button></div>" +
    (rows.length
      ? '<div class="tablewrap"><table><thead><tr>' +
        headers.map((h) => "<th>" + h + "</th>").join("") +
        "</tr></thead><tbody>" +
        rows
          .map(
            ({ shot: s, order, group }) =>
              "<tr><td>" +
              num(order) +
              "</td><td>" +
              esc(group?.title || "—") +
              '</td><td><button data-shot="' +
              s.id +
              '">' +
              esc(s.title) +
              "</button></td><td>" +
              esc(s.camera) +
              "</td><td>" +
              esc(s.action) +
              "</td><td>" +
              esc(s.audio) +
              "</td><td>" +
              s.seconds +
              '초</td><td><select data-row-status="' +
              s.id +
              '" aria-label="' +
              esc(s.title) +
              ' 촬영 상태">' +
              statusesHtml(s.status) +
              "</select></td></tr>",
          )
          .join("") +
        "</tbody></table></div>"
      : '<p class="shot-list-empty">이 조건에 맞는 컷이 없습니다.</p>');
  const changeFilter = () => {
    filter.group = $("shotGroupFilter").value;
    filter.status = $("shotStatusFilter").value;
    drawSceneShotList(container);
    printMarkup();
  };
  $("shotGroupFilter").onchange = $("shotStatusFilter").onchange = changeFilter;
  for (const select of container.querySelectorAll("[data-row-status]")) {
    select.onchange = async () => {
      const id = select.dataset.rowStatus,
        value = select.value;
      select.disabled = true;
      try {
        await persist({
          ...current,
          shots: current.shots.map((s) =>
            s.id === id ? { ...s, status: value } : s,
          ),
        });
        notice("컷의 촬영 상태를 저장했습니다.");
      } catch (e) {
        drawSceneShotList(container);
        notice(e.message);
      }
    };
  }
  $("shotListCsv").onclick = () => {
    const cell = (value) => {
      let str = String(value ?? "");
      if (/^\s*[=+@-]/.test(str) || /^[\t\r]/.test(str)) str = "'" + str;
      return '"' + str.replaceAll('"', '""') + '"';
    };
    const records = [
      headers,
      ...rows.map(({ shot: s, order, group }) => [
        num(order),
        group?.title,
        s.title,
        s.camera,
        s.action,
        s.audio,
        s.seconds + "초",
        s.status,
      ]),
    ];
    const blob = new Blob(
      [
        "\uFEFF" +
          records.map((record) => record.map(cell).join(",")).join("\r\n"),
      ],
      { type: "text/csv;charset=utf-8" },
    );
    const url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = current.name + "-샷리스트.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };
}
