"use strict";
function boardFolder(project) {
  if (!project?.id) return "";
  const id = sessionStorage.getItem("flowcorners.folder." + project.id);
  return id && project.cards.some((c) => c.kind === "folder" && c.id === id)
    ? id
    : "";
}
function boardViewKey(project) {
  return project.id + "/" + boardFolder(project);
}
function newCardLocation() {
  const folder = current && view === "canvas" && boardFolder(current);
  return folder ? { folder } : {};
}
function enterFolder(id) {
  sessionStorage.setItem("flowcorners.folder." + current.id, id);
  render();
}
function folderPath(id) {
  const path = [],
    seen = new Set(),
    folders = new Map(
      current.cards.filter((c) => c.kind === "folder").map((c) => [c.id, c]),
    );
  while (id && folders.has(id) && !seen.has(id)) {
    const f = folders.get(id);
    seen.add(id);
    path.unshift(f);
    id = f.folder;
  }
  return path;
}
function mountBoardPath(container) {
  const path = folderPath(boardFolder(current));
  if (!path.length) return;
  const bar = document.createElement("nav");
  bar.className = "board-path";
  bar.setAttribute("aria-label", "보드 경로");
  for (const [i, f] of [{ id: "", title: "메인 보드" }, ...path].entries()) {
    if (i) bar.append(" › ");
    const b = document.createElement("button");
    b.textContent = f.title;
    b.onclick = () => enterFolder(f.id);
    b.disabled = i === path.length;
    bar.append(b);
  }
  container.append(bar);
}
function attachBoardMove(panel, item) {
  const folders = current.cards.filter(
    (c) =>
      c.kind === "folder" && !folderPath(c.id).some((f) => f.id === item.id),
  );
  if (!folders.length && !item.folder) return;
  const control = document.createElement("button");
  control.type = "button";
  control.className = "outline folder-move";
  control.textContent = "다른 보드로 이동";
  panel.querySelector(".inspector-scroll").append(control);
  control.onclick = () => {
    const options = [
      { id: "", name: "메인 보드" },
      ...folders.map((f) => ({
        id: f.id,
        name: folderPath(f.id)
          .map((x) => x.title)
          .join(" › "),
      })),
    ].filter((f) => f.id !== (item.folder || ""));
    const group = current.groups?.find((g) => g.members.includes(item.id)),
      ids = new Set(group?.members || [item.id]);
    const targets = options.filter(
      (o) => !folderPath(o.id).some((f) => ids.has(f.id)),
    );
    if (!targets.length) return notice("이동할 다른 보드가 없습니다.");
    modal(
      "보드로 이동",
      '<label for="moveTarget">대상 보드</label><select id="moveTarget">' +
        targets
          .map(
            (f) =>
              '<option value="' +
              f.id +
              '">' +
              escapeHtml(f.name) +
              "</option>",
          )
          .join("") +
        "</select>" +
        (group
          ? '<p class="hint">장면 그룹의 카드도 함께 이동합니다.</p>'
          : ""),
      "이동",
      async () => {
        const folder = $("moveTarget").value,
          shift = (row) => {
            if (!ids.has(row.id)) return row;
            const next = { ...row };
            if (folder) next.folder = folder;
            else delete next.folder;
            return next;
          };
        await persist({
          ...current,
          cards: current.cards.map(shift),
          shots: current.shots.map(shift),
        });
        enterFolder(folder);
      },
    );
  };
}
function richCardPreview(item) {
  if (item.kind === "artboard")
    return (
      '<button class="sketch-edit" data-rich-edit>디자인 편집 · ' +
      item.pages.length +
      "p</button>"
    );
  const e = escapeHtml;
  if (item.kind === "folder") {
    const count = [...current.cards, ...current.shots].filter(
      (x) => x.folder === item.id,
    ).length;
    return (
      '<button class="open-folder" data-open-folder>' +
      surfaceIcon("folder") +
      "<span>보드 열기　›</span><small>" +
      count +
      "개</small></button>"
    );
  }
  if (item.kind === "table")
    return (
      '<button class="rich-preview" data-rich-edit aria-label="표 편집"><span class="table-preview">' +
      [item.columns, ...item.rows.slice(0, 3)]
        .map(
          (row) =>
            "<span>" +
            row
              .slice(0, 4)
              .map((c) => "<i>" + e(c || "·") + "</i>")
              .join("") +
            "</span>",
        )
        .join("") +
      "</span></button>"
    );
  if (item.kind === "kanban")
    return (
      '<button class="rich-preview" data-rich-edit aria-label="칸반 편집"><span class="kanban-preview">' +
      item.lanes
        .slice(0, 4)
        .map(
          (l) =>
            "<span><b>" +
            e(l.title) +
            "</b><small>" +
            l.items.length +
            "개</small></span>",
        )
        .join("") +
      "</span></button>"
    );
  if (item.kind === "sketch")
    return '<button class="sketch-edit" data-rich-edit>스케치 편집</button>';
  return "";
}
function richCardDialog(item, existing) {
  const kind = item.kind,
    e = escapeHtml;
  let read, load;
  modal(
    materialTypes[kind] + (existing ? " 편집" : " 추가"),
    input("richTitle", "제목", item.title || materialTypes[kind], 150) +
      '<div id="richEditor"></div>' +
      area("richBody", "메모", item.body, 2, 30000) +
      (existing
        ? '<button type="button" class="danger" id="removeRich">카드 삭제</button>'
        : ""),
    "보드에 저장",
    async () => {
      const title = $("richTitle").value.trim();
      if (!title) throw Error("제목을 입력해 주세요.");
      const value = {
        ...item,
        ...(await read()),
        title,
        body: $("richBody").value,
      };
      await persist({
        ...current,
        cards: existing
          ? current.cards.map((c) => (c.id === item.id ? value : c))
          : [...current.cards, value],
      });
      if (!existing) focusCard(value);
    },
  );
  if (existing)
    $("removeRich").onclick = async () => {
      if (!confirm("카드를 삭제할까요?")) return;
      try {
        await persist({
          ...current,
          cards: current.cards.filter((c) => c.id !== item.id),
        });
        dlg.close();
      } catch (err) {
        $("formError").textContent = err.message;
      }
    };
  const host = $("richEditor");
  if (kind === "table") {
    const columns = [...(item.columns || ["항목", "담당", "메모"])],
      rows = structuredClone(item.rows || [["", "", ""]]);
    function paint() {
      host.innerHTML =
        '<div class="rich-matrix"><table><thead><tr>' +
        columns
          .map(
            (c, i) =>
              '<th><input data-col="' +
              i +
              '" maxlength="100" aria-label="' +
              (i + 1) +
              '열 이름" value="' +
              e(c) +
              '"><button type="button" data-delcol="' +
              i +
              '" aria-label="' +
              (i + 1) +
              '열 삭제" ' +
              (columns.length === 1 ? "disabled" : "") +
              ">×</button></th>",
          )
          .join("") +
        "<th></th></tr></thead><tbody>" +
        rows
          .map(
            (r, i) =>
              "<tr>" +
              r
                .map(
                  (v, j) =>
                    '<td><textarea rows="1" data-row="' +
                    i +
                    '" data-cell="' +
                    j +
                    '" maxlength="2000" aria-label="' +
                    (i + 1) +
                    "행 " +
                    (j + 1) +
                    '열">' +
                    e(v) +
                    "</textarea></td>",
                )
                .join("") +
              '<td><button type="button" data-delrow="' +
              i +
              '" aria-label="' +
              (i + 1) +
              '행 삭제">×</button></td></tr>',
          )
          .join("") +
        '</tbody></table></div><div class="rich-actions"><button type="button" data-do="row">＋ 행</button><button type="button" data-do="col">＋ 열</button></div>';
    }
    host.oninput = (ev) => {
      const d = ev.target.dataset;
      if (d.col !== undefined) columns[+d.col] = ev.target.value;
      if (d.row !== undefined) rows[+d.row][+d.cell] = ev.target.value;
    };
    host.onclick = (ev) => {
      const b = ev.target.closest("button");
      if (!b) return;
      const d = b.dataset;
      if (d.do === "row" && rows.length < 150) rows.push(columns.map(() => ""));
      if (d.do === "col" && columns.length < 24) {
        columns.push("새 열");
        rows.forEach((r) => r.push(""));
      }
      if (d.delrow !== undefined) rows.splice(+d.delrow, 1);
      if (d.delcol !== undefined && columns.length > 1) {
        columns.splice(+d.delcol, 1);
        rows.forEach((r) => r.splice(+d.delcol, 1));
      }
      paint();
    };
    paint();
    read = () => ({ columns, rows });
  } else if (kind === "kanban") {
    const lanes = structuredClone(
      item.lanes ||
        ["할 일", "진행 중", "완료"].map((title) => ({ title, items: [] })),
    );
    function paint() {
      host.innerHTML =
        '<div class="lane-editor">' +
        lanes
          .map(
            (l, i) =>
              '<section><header><input data-lane="' +
              i +
              '" maxlength="100" value="' +
              e(l.title) +
              '" aria-label="열 이름"><button type="button" data-rmlane="' +
              i +
              '" title="빈 열 삭제" ' +
              (l.items.length || lanes.length === 1 ? "disabled" : "") +
              ">×</button></header>" +
              l.items
                .map(
                  (v, j) =>
                    '<div><input data-task-lane="' +
                    i +
                    '" data-at="' +
                    j +
                    '" value="' +
                    e(v) +
                    '" maxlength="1000" aria-label="작업 내용"><button type="button" data-shift="-1" data-l="' +
                    i +
                    '" data-j="' +
                    j +
                    '" ' +
                    (!i ? "disabled" : "") +
                    ' aria-label="이전 열">‹</button><button type="button" data-shift="1" data-l="' +
                    i +
                    '" data-j="' +
                    j +
                    '" ' +
                    (i === lanes.length - 1 ? "disabled" : "") +
                    ' aria-label="다음 열">›</button><button type="button" data-del="' +
                    j +
                    '" data-l="' +
                    i +
                    '" aria-label="작업 삭제">×</button></div>',
                )
                .join("") +
              '<button type="button" data-add="' +
              i +
              '">＋ 작업</button></section>',
          )
          .join("") +
        '</div><div class="rich-actions"><button type="button" data-newlane>＋ 열</button></div>';
    }
    host.oninput = (ev) => {
      const d = ev.target.dataset;
      if (d.lane !== undefined) lanes[d.lane].title = ev.target.value;
      if (d.at !== undefined) lanes[d.taskLane].items[d.at] = ev.target.value;
    };
    host.onclick = (ev) => {
      const b = ev.target.closest("button");
      if (!b) return;
      const d = b.dataset;
      if (d.shift) {
        const dest = lanes[+d.l + +d.shift];
        if (dest.items.length >= 150) return;
        dest.items.push(lanes[d.l].items.splice(+d.j, 1)[0]);
      }
      if (d.add !== undefined && lanes[d.add].items.length < 150)
        lanes[d.add].items.push("");
      if (d.del !== undefined) lanes[d.l].items.splice(+d.del, 1);
      if (d.newlane !== undefined && lanes.length < 16)
        lanes.push({ title: "새 열", items: [] });
      if (
        d.rmlane !== undefined &&
        lanes.length > 1 &&
        !lanes[d.rmlane].items.length
      )
        lanes.splice(+d.rmlane, 1);
      paint();
      if (d.add !== undefined)
        host
          .querySelectorAll('[data-task-lane="' + d.add + '"]')
          [lanes[d.add].items.length - 1]?.focus();
    };
    paint();
    read = () => ({ lanes });
  } else {
    host.innerHTML =
      '<div class="rich-actions"><label>펜 색<input id="penColor" type="color" value="#36423d"></label><label>굵기<input id="penWidth" type="range" min="1" max="30" value="4"></label><button type="button" id="rubber" aria-pressed="false">지우개</button><button type="button" id="undoInk" disabled>한 획 취소</button></div><canvas id="sketchPad" width="960" height="600" aria-label="스케치 용지"></canvas>';
    const pad = $("sketchPad"),
      ctx = pad.getContext("2d", { willReadFrequently: true }),
      history = [];
    let erasing = false,
      active = null,
      ready = false;
    ctx.fillStyle = "#f6f3e9";
    ctx.fillRect(0, 0, pad.width, pad.height);
    load = async () => {
      if (item.image) {
        const img = new Image();
        img.src = item.image;
        await img.decode();
        ctx.drawImage(img, 0, 0, pad.width, pad.height);
      }
      ready = true;
    };
    const loaded = load();
    loaded.catch(() => {
      $("formError").textContent = "기존 스케치를 불러올 수 없습니다.";
    });
    $("rubber").onclick = (e) => {
      erasing = !erasing;
      e.currentTarget.setAttribute("aria-pressed", erasing);
    };
    $("undoInk").onclick = () => {
      if (history.length) ctx.putImageData(history.pop(), 0, 0);
      $("undoInk").disabled = !history.length;
    };
    const point = (ev) => {
      const r = pad.getBoundingClientRect();
      return [
        ((ev.clientX - r.left) * pad.width) / r.width,
        ((ev.clientY - r.top) * pad.height) / r.height,
      ];
    };
    pad.onpointerdown = (ev) => {
      if (!ready || active !== null || ev.button !== 0) return;
      active = ev.pointerId;
      pad.setPointerCapture(active);
      history.push(ctx.getImageData(0, 0, pad.width, pad.height));
      if (history.length > 12) history.shift();
      $("undoInk").disabled = false;
      ctx.strokeStyle = ctx.fillStyle = erasing
        ? "#f6f3e9"
        : $("penColor").value;
      ctx.lineWidth = +$("penWidth").value * (erasing ? 3 : 1);
      ctx.lineCap = ctx.lineJoin = "round";
      const [x, y] = point(ev);
      ctx.beginPath();
      ctx.arc(x, y, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, y);
    };
    pad.onpointermove = (ev) => {
      if (active !== ev.pointerId) return;
      ctx.lineTo(...point(ev));
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(...point(ev));
    };
    pad.onpointerup = pad.onpointercancel = () => {
      active = null;
    };
    read = async () => {
      await loaded;
      const blob = await new Promise((resolve) =>
        pad.toBlob(resolve, "image/jpeg", 0.94),
      );
      return await api("/api/assets", blob, true);
    };
  }
}

function frameCaptureDialog() {
  const snapshot = current,
    location = boardFolder(current);
  let crop = null,
    start = null;
  let stream = null,
    fileUrl = "",
    origin = "",
    mode = "",
    stopped = false;
  modal(
    "영상 프레임 캡처",
    '<label for="frameURL">영상 링크</label><input id="frameURL" type="url" placeholder="YouTube 또는 Vimeo 영상 주소"><div class="rich-actions"><a id="frameWatch" hidden target="_blank" rel="noopener noreferrer">원본 영상 열기 ↗</a><a id="providerPlayer" hidden target="_blank" rel="noopener noreferrer">공식 플레이어 열기 ↗</a><button type="button" id="startDisplay">영상 탭 선택</button></div><label for="frameFile">또는 로컬 영상</label><input id="frameFile" type="file" accept="video/*"><div id="frameArea"><video id="frameVideo" controls muted playsinline hidden></video><div id="cropPad" hidden><i id="cropBox" hidden></i></div></div><div id="cropTools" hidden class="rich-actions"><button type="button" id="cropFrame" aria-pressed="false">영역 선택</button><button type="button" id="cropReset">전체 화면 사용</button><output id="cropSize"></output></div><label for="frameName">카드 제목</label><input id="frameName" value="레퍼런스 프레임" maxlength="150">',
    "현재 프레임 저장",
    async () => {
      const v = $("frameVideo");
      if (!v.videoWidth || v.readyState < 2)
        throw Error("영상이 표시되면 원하는 프레임에서 저장해 주세요.");
      if (current !== snapshot || location !== boardFolder(current))
        throw Error("보드가 변경되었습니다. 다시 열어 주세요.");
      const name = $("frameName").value.trim();
      if (!name) throw Error("제목을 입력해 주세요.");
      let pic = v;
      if (!$("cropPad").hidden && !crop)
        throw Error("미리보기에서 저장할 영역을 드래그해 주세요.");
      if (crop) {
        const [x, y, w, h] = crop,
          canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(w * v.videoWidth));
        canvas.height = Math.max(1, Math.round(h * v.videoHeight));
        canvas
          .getContext("2d")
          .drawImage(
            v,
            x * v.videoWidth,
            y * v.videoHeight,
            canvas.width,
            canvas.height,
            0,
            0,
            canvas.width,
            canvas.height,
          );
        pic = canvas;
      }
      const frame = await api(
        "/api/assets",
        await jpegFrom(
          pic,
          pic.videoWidth || pic.width,
          pic.videoHeight || pic.height,
        ),
        true,
      );
      const pos = nextPlace(),
        item = {
          ...material(
            mode === "tab" && origin ? "link" : "image",
            name,
            mode === "file"
              ? $("frameFile").files[0].name +
                  " · " +
                  v.currentTime.toFixed(2) +
                  "초"
              : "사용자가 선택한 영상 탭에서 캡처",
            pos,
          ),
          ...frame,
        };
      if (item.kind === "link") item.url = origin;
      await persist({ ...current, cards: [...current.cards, item] });
      focusCard(item);
    },
  );
  const v = $("frameVideo"),
    link = $("frameURL"),
    watch = $("frameWatch");
  $("submit").disabled = true;
  const pad = $("cropPad"),
    box = $("cropBox");
  const clearCrop = () => {
    crop = null;
    start = null;
    pad.hidden = true;
    box.hidden = true;
    $("cropFrame").setAttribute("aria-pressed", "false");
    $("cropSize").textContent = "";
  };
  $("cropFrame").onclick = () => {
    pad.hidden = false;
    $("cropFrame").setAttribute("aria-pressed", "true");
    $("cropSize").textContent = "영상에서 보관할 부분을 드래그하세요.";
  };
  $("cropReset").onclick = clearCrop;
  const point = (e) => {
    const r = pad.getBoundingClientRect();
    return [
      Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
      Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)),
    ];
  };
  pad.onpointerdown = (e) => {
    start = point(e);
    pad.setPointerCapture(e.pointerId);
  };
  pad.onpointermove = (e) => {
    if (!start) return;
    const [x, y] = point(e),
      w = Math.abs(x - start[0]),
      h = Math.abs(y - start[1]);
    if (w * v.videoWidth < 2 || h * v.videoHeight < 2) return;
    crop = [Math.min(x, start[0]), Math.min(y, start[1]), w, h];
    box.hidden = false;
    Object.assign(box.style, {
      left: crop[0] * 100 + "%",
      top: crop[1] * 100 + "%",
      width: w * 100 + "%",
      height: h * 100 + "%",
    });
    $("cropSize").textContent =
      Math.round(w * v.videoWidth) + " × " + Math.round(h * v.videoHeight);
  };
  pad.onpointerup = pad.onpointercancel = () => {
    start = null;
  };
  function reset() {
    clearCrop();
    $("cropTools").hidden = true;
    $("formError").textContent = "";
    v.controls = true;
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    v.pause();
    v.srcObject = null;
    v.removeAttribute("src");
    v.load();
    v.hidden = true;
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    fileUrl = "";
    $("submit").disabled = true;
  }
  function url() {
    try {
      const u = new URL(link.value);
      return ["https:", "http:"].includes(u.protocol) ? u.href : "";
    } catch {
      return "";
    }
  }
  link.oninput = () => {
    watch.hidden = !url();
    watch.href = url();
    const player = $("providerPlayer");
    player.hidden = true;
    player.removeAttribute("href");
    if (!url()) return;
    const u = new URL(url());
    if (
      ["www.vimeo.com", "vimeo.com", "player.vimeo.com"].includes(u.hostname)
    ) {
      const m = u.pathname.match(/^\/(?:video\/)?(\d+)\/?$/);
      if (m) {
        player.href = "https://player.vimeo.com/video/" + m[1];
        player.hidden = false;
      }
    }
  };
  v.onloadeddata = () => {
    $("cropTools").hidden = false;
    $("formError").textContent = "";
    $("submit").disabled = false;
  };
  $("frameFile").onchange = () => {
    const f = $("frameFile").files[0];
    if (!f) return;
    reset();
    mode = "file";
    fileUrl = URL.createObjectURL(f);
    v.src = fileUrl;
    v.hidden = false;
    $("frameName").value = f.name.replace(/\.[^.]+$/, "").slice(0, 150);
  };
  $("startDisplay").onclick = async () => {
    try {
      if (!navigator.mediaDevices?.getDisplayMedia)
        throw Error(
          "이 브라우저는 탭 캡처를 지원하지 않습니다. Chrome에서 열거나 로컬 영상을 선택해 주세요.",
        );
      if (link.value.trim() && !url())
        throw Error("영상 주소를 확인해 주세요.");
      reset();
      origin = url();
      const capture = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: "browser" },
        audio: false,
      });
      if (stopped) {
        capture.getTracks().forEach((t) => t.stop());
        return;
      }
      mode = "tab";
      stream = capture;
      v.srcObject = stream;
      v.hidden = false;
      v.controls = false;
      await v.play();
      stream.getVideoTracks()[0].onended = () => {
        if (!stopped) {
          reset();
          $("formError").textContent = "탭 공유가 끝났습니다.";
        }
      };
    } catch (err) {
      if (!stopped)
        $("formError").textContent =
          err.name === "NotAllowedError"
            ? "영상 탭 선택이 취소되었습니다."
            : err.message;
    }
  };
  cleanUp = () => {
    stopped = true;
    reset();
  };
}
function openFrameRequest() {
  if (!location.hash.startsWith("#capture=") || !current || dlg.open) return;
  try {
    const u = new URL(decodeURIComponent(location.hash.slice(9)));
    if (!["https:", "http:"].includes(u.protocol)) return;
    frameCaptureDialog();
    $("frameURL").value = u.href;
    $("frameURL").dispatchEvent(new Event("input"));
    history.replaceState(null, "", location.pathname + location.search);
  } catch {
    notice("영상 주소를 확인해 주세요.");
  }
}
window.addEventListener("hashchange", openFrameRequest);
