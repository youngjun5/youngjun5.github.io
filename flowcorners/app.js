"use strict";
const $ = (id) => document.getElementById(id);
const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        ch
      ],
  );
const num = (n) => String(n).padStart(2, "0");
const blankShot = () => ({
  ...newCardLocation(),
  id: crypto.randomUUID(),
  title: "",
  action: "",
  camera: "",
  audio: "",
  notes: "",
  seconds: 4,
  status: "초안",
  image: "",
});
let current,
  projects = [],
  view = "board",
  draft = "",
  busy = false,
  onSubmit,
  messageTimer;
const previous = new Map();
const canvasViews = new Map();
let cleanUp = () => {};
const dlg = $("dialog");

function notice(msg) {
  $("toast").textContent = msg;
  $("toast").classList.add("on");
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => $("toast").classList.remove("on"), 4500);
}
async function api(path, data, binary = false) {
  const opts =
    data === undefined
      ? {}
      : {
          method: "POST",
          headers: {
            "Content-Type": binary ? "image/jpeg" : "application/json",
          },
          body: binary ? data : JSON.stringify(data),
        };
  const res = await fetch(path, opts);
  const result = await res.json();
  if (!res.ok) throw Error(result.error || "요청을 완료하지 못했습니다.");
  return result;
}
function drawNav() {
  $("projects").innerHTML = projects
    .map(
      (p) =>
        '<button class="project ' +
        (p.id === current?.id ? "selected" : "") +
        '" data-id="' +
        p.id +
        '">' +
        escapeHtml(p.name) +
        "</button>",
    )
    .join("");
}
async function openProject(id) {
  const data = await api("/api/projects/" + id);
  current = data;
  draft = data.script;
  view = "canvas";
  localStorage.setItem("frameboard.last", id);
  drawNav();
  render();
}
function allowLeave() {
  return (
    !current ||
    draft === current.script ||
    confirm("저장하지 않은 대본 변경을 닫을까요?")
  );
}
async function persist(next, create = false, undo = false) {
  const prior = current;
  if (next.edges) {
    const ids = new Set(
      [...next.shots, ...(next.cards || [])].map((x) => x.id),
    );
    next = {
      ...next,
      groups: create
        ? next.groups || []
        : (next.groups || [])
            .map((g) => ({
              ...g,
              members: g.members.filter((id) => ids.has(id)),
            }))
            .filter((g) => g.members.length),
      edges: next.edges.filter((edge) => edge.every((id) => ids.has(id))),
    };
  }
  const data = await api("/api/projects" + (create ? "" : "/" + next.id), next);
  const keepDraft =
    !create && draft !== current.script && next.script === current.script;
  if (!create && !undo) previous.set(data.id, prior);
  if (undo) previous.delete(data.id);
  current = data;
  if (!keepDraft) draft = data.script;
  projects = [
    { id: data.id, name: data.name },
    ...projects.filter((p) => p.id !== data.id),
  ];
  localStorage.setItem("frameboard.last", data.id);
  drawNav();
  render();
}
function modal(title, fields, submitText, fn) {
  $("dialogTitle").textContent = title;
  $("fields").innerHTML = fields;
  $("formError").textContent = "";
  $("submit").disabled = false;
  $("submit").textContent = submitText;
  onSubmit = fn;
  dlg.showModal();
}
function input(id, label, value = "", limit = 150) {
  return (
    '<label for="' +
    id +
    '">' +
    label +
    '</label><input id="' +
    id +
    '" maxlength="' +
    limit +
    '" value="' +
    escapeHtml(value) +
    '">'
  );
}
function area(id, label, value = "", rows = 3, max = 12000) {
  return (
    '<label for="' +
    id +
    '">' +
    label +
    '</label><textarea id="' +
    id +
    '" rows="' +
    rows +
    '" maxlength="' +
    max +
    '">' +
    escapeHtml(value) +
    "</textarea>"
  );
}
let temporarilyDisabled = [];
function setDialogBusy(value) {
  busy = value;
  if (value)
    temporarilyDisabled = [...$("form").elements].filter((el) => !el.disabled);
  for (const el of temporarilyDisabled) el.disabled = value;
  if (!value) temporarilyDisabled = [];
}
$("form").onsubmit = async (e) => {
  e.preventDefault();
  if (busy) return;
  setDialogBusy(true);
  try {
    await onSubmit();
    dlg.close();
  } catch (err) {
    $("formError").textContent = err.message;
  } finally {
    setDialogBusy(false);
  }
};
$("closeDialog").onclick = $("cancelDialog").onclick = () => {
  if (!busy) dlg.close();
};
dlg.addEventListener("cancel", (e) => {
  if (busy) e.preventDefault();
});
dlg.addEventListener("close", () => {
  cleanUp();
  cleanUp = () => {};
});
function projectDialog(isNew) {
  if (isNew && !allowLeave()) return;
  modal(
    isNew ? "새 프로젝트" : "프로젝트 이름 편집",
    input("name", "프로젝트 이름", isNew ? "" : current.name, 100),
    isNew ? "프로젝트 만들기" : "저장",
    async () => {
      const name = $("name").value.trim();
      if (!name) throw Error("프로젝트 이름을 입력해 주세요.");
      if (isNew) view = "canvas";
      await persist(
        isNew ? { name, script: "", shots: [] } : { ...current, name },
        isNew,
      );
    },
  );
  $("name").focus();
}
function render() {
  if (!current) return;
  boardBindings?.abort();
  document.body.dataset.view = view;
  const { shots } = current;
  $("undo").disabled = !previous.has(current.id);
  $("projectName").textContent = current.name;
  const total = shots.reduce((sum, s) => sum + s.seconds, 0);
  $("meta").textContent =
    shots.length +
    "컷　·　총 " +
    total +
    "초　·　촬영 완료 " +
    shots.filter((s) => s.status === "촬영 완료").length +
    "컷";
  document.body.classList.toggle("studio-view", view === "canvas");
  document
    .querySelectorAll(".project-tools button")
    .forEach((b) =>
      b.classList.toggle(
        "current",
        (b.id === "openDesign" && view === "design") ||
          (b.id === "openResearch" && view === "research"),
      ),
    );
  $("print").hidden = view === "design";
  $("add").hidden = ["design", "research"].includes(view);
  printMarkup();
  document.querySelectorAll("#views button").forEach((b) => {
    b.classList.toggle("active", b.dataset.view === view);
    b.setAttribute("aria-pressed", String(b.dataset.view === view));
  });
  syncShelf();
  const c = $("content");
  if (view === "timeline") {
    drawTimeline(c);
    return;
  }
  if (view === "design") {
    drawDesign(c);
    return;
  }
  if (view === "research") {
    drawResearch(c);
    return;
  }
  if (view === "script") {
    c.innerHTML =
      '<div class="script-box"><h2>대본 원문</h2><label for="scriptText">빈 줄로 장면을 구분하세요.</label><textarea id="scriptText" maxlength="120000" placeholder="첫 번째 장면을 입력하세요.">' +
      escapeHtml(draft) +
      '</textarea><div class="actions"><button class="primary" id="saveScript">대본 저장</button><button class="outline" id="split">문단으로 컷 추가</button><button class="outline" id="ai">AI 콘티 가져오기</button></div></div>';
    $("scriptText").oninput = (e) => {
      draft = e.target.value;
    };
    $("saveScript").onclick = async (e) => {
      const b = e.currentTarget;
      b.disabled = true;
      try {
        await persist({ ...current, script: draft });
        notice("대본을 저장했습니다.");
      } catch (err) {
        notice(err.message);
      } finally {
        b.disabled = false;
      }
    };
    $("split").onclick = () => splitScript();
    $("ai").onclick = () => aiImport();
    return;
  }
  if (view === "canvas") {
    drawCanvas(c);
    return;
  }
  if (!shots.length) {
    c.innerHTML =
      '<div class="empty"><h2>첫 컷을 만들어 보세요</h2><p>대본을 붙여 넣어 여러 컷을 만들거나 한 컷씩 직접 추가할 수 있습니다.</p><button class="outline" id="firstScript">대본 열기</button></div>';
    $("firstScript").onclick = () => {
      view = "script";
      render();
    };
    return;
  }
  if (view === "list") {
    drawSceneShotList(c);
  } else {
    c.innerHTML =
      '<div class="grid">' +
      shots
        .map(
          (s, i) =>
            '<button class="card" data-shot="' +
            s.id +
            '" aria-label="' +
            escapeHtml(s.title) +
            ' 편집"><div class="pic">' +
            (s.image
              ? '<img src="' + escapeHtml(s.image) + '" alt="">'
              : "레퍼런스 추가") +
            '<span class="seq">CUT ' +
            num(i + 1) +
            '</span></div><div class="card-body"><h3>' +
            escapeHtml(s.title) +
            "</h3><p>" +
            escapeHtml(s.action || "액션 입력") +
            '</p><div class="card-foot"><span class="status ' +
            (s.status === "촬영 완료" ? "done" : "") +
            '">' +
            escapeHtml(s.status) +
            "</span><span>" +
            escapeHtml(s.camera) +
            "</span><span>" +
            s.seconds +
            "초</span></div></div></button>",
        )
        .join("") +
      "</div>";
    if (shots.some((s) => s.image.startsWith("/media/")))
      c.insertAdjacentHTML(
        "beforeend",
        '<p class="credit">예시 레퍼런스 사진 · NASA / Apollo</p>',
      );
  }
}
function splitScript() {
  const paragraphs = draft
    .trim()
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (!paragraphs.length) return notice("먼저 대본을 입력해 주세요.");
  const additions = paragraphs.map((p) => ({
    ...blankShot(),
    title: p.split("\n")[0].slice(0, 32),
    action: p,
  }));
  modal(
    "대본을 컷으로 나누기",
    '<p class="hint">기존 ' +
      current.shots.length +
      "컷 뒤에 다음 " +
      additions.length +
      "컷을 추가하고 대본 원문을 저장합니다.</p><ol>" +
      additions.map((s) => "<li>" + escapeHtml(s.title) + "</li>").join("") +
      "</ol>",
    "컷 추가",
    async () => {
      await persist({
        ...current,
        script: draft,
        shots: [...current.shots, ...additions],
      });
      view = "board";
      render();
    },
  );
}
function aiImport() {
  const prompt =
    "다음 대본을 촬영 가능한 한국어 콘티로 나눠 주세요. 각 컷은 title(장면명), action(화면과 액션), camera(촬영 구도), audio(소리), seconds(초 단위 정수)를 가진 객체입니다. JSON 배열만 반환해 주세요.\n\n" +
    draft;
  modal(
    "AI 콘티 가져오기",
    '<p class="hint">요청문을 복사해 Codex에 붙여 넣은 뒤, 응답으로 받은 JSON을 아래에 입력하세요. 새 컷은 기존 컷 뒤에 추가됩니다.</p><button type="button" id="copyPrompt" class="outline">대본과 요청문 복사</button>' +
      area("aiJson", "컷 목록 JSON", "", 7, 450000),
    "컷 가져오기",
    async () => {
      let rows;
      try {
        rows = JSON.parse(
          $("aiJson")
            .value.trim()
            .replace(/^\x60{3}(?:json)?\s*/i, "")
            .replace(/\s*\x60{3}$/, ""),
        );
      } catch {
        throw Error("JSON 배열 형식을 확인해 주세요.");
      }
      if (
        !Array.isArray(rows) ||
        !rows.length ||
        rows.length + current.shots.length > 1000
      )
        throw Error("1개 이상의 컷과 프로젝트당 최대 1,000컷을 지원합니다.");
      const additions = rows.map((r, i) => {
        if (
          !r ||
          typeof r.title !== "string" ||
          !r.title.trim() ||
          typeof r.action !== "string"
        )
          throw Error(i + 1 + "번째 컷에 title과 action이 필요합니다.");
        return {
          ...blankShot(),
          title: r.title,
          action: r.action,
          camera: r.camera ?? "",
          audio: r.audio ?? "",
          seconds: r.seconds ?? 4,
        };
      });
      await persist({
        ...current,
        script: draft,
        shots: [...current.shots, ...additions],
      });
      view = "board";
      render();
    },
  );
  $("copyPrompt").onclick = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      $("copyPrompt").textContent = "복사됨";
    } catch {
      $("fields").insertAdjacentHTML(
        "beforeend",
        area("manualPrompt", "요청문을 선택해 복사하세요", prompt, 4, 130000),
      );
    }
  };
}
async function jpegFrom(source, w, h) {
  if (!w || !h) throw Error("영상이나 이미지를 먼저 불러와 주세요.");
  const ratio = Math.min(1, 1600 / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w * ratio));
  canvas.height = Math.max(1, Math.round(h * ratio));
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(Error("이미지 변환에 실패했습니다."))),
      "image/jpeg",
      0.88,
    ),
  );
}
function editShot(id) {
  const idx = current.shots.findIndex((s) => s.id === id),
    s = idx < 0 ? blankShot() : current.shots[idx];
  let image = s.image,
    pendingImage = null,
    previewUrl = "",
    videoUrl = "",
    candidate = null;
  let position = idx < 0 ? current.shots.length + 1 : idx + 1;
  const last = current.shots.length + (idx < 0 ? 1 : 0);
  const fields =
    input("shotTitle", "장면명", s.title) +
    area("action", "화면과 액션", s.action) +
    '<div class="row"><div>' +
    input("camera", "카메라 · 구도", s.camera, 200) +
    '</div><div><label for="seconds">길이 (초)</label><input id="seconds" type="number" min="0" max="3600" required value="' +
    s.seconds +
    '"></div></div>' +
    area("audio", "대사 · 오디오", s.audio, 2, 4000) +
    area("notes", "촬영 메모", s.notes, 2, 4000) +
    '<div class="row"><div><label for="status">상태</label><select id="status">' +
    ["초안", "촬영 준비", "촬영 완료"]
      .map(
        (x) =>
          "<option " +
          (x === s.status ? "selected" : "") +
          ">" +
          x +
          "</option>",
      )
      .join("") +
    '</select></div><div><label for="position">컷 순서</label><input id="position" type="number" min="1" max="' +
    last +
    '" required value="' +
    position +
    '"></div></div>' +
    '<div class="tools"><label for="refFile">레퍼런스 이미지 또는 영상</label><input type="file" id="refFile" accept="image/*,video/*"><video id="clip" controls hidden></video><button type="button" class="outline" id="capture" hidden>현재 프레임 사용</button><img id="preview" class="thumb" alt="선택한 레퍼런스" ' +
    (image ? 'src="' + image + '"' : "hidden") +
    '><button type="button" id="removeRef" ' +
    (image ? "" : "hidden") +
    ">레퍼런스 제거</button></div>" +
    (idx >= 0
      ? '<div class="tools"><button class="danger" type="button" id="deleteShot">컷 삭제</button></div>'
      : "");
  modal(
    idx < 0 ? "컷 추가" : "컷 " + num(idx + 1) + " 편집",
    fields,
    "컷 저장",
    async () => {
      if (candidate) await candidate;
      const title = $("shotTitle").value.trim();
      if (!title) throw Error("장면명을 입력해 주세요.");
      if (pendingImage)
        image = (await api("/api/assets", pendingImage, true)).image;
      const changed = {
        ...s,
        title,
        action: $("action").value,
        camera: $("camera").value,
        seconds: Number($("seconds").value),
        audio: $("audio").value,
        notes: $("notes").value,
        status: $("status").value,
        image,
      };
      const shots = current.shots.filter((x) => x.id !== s.id);
      position = Number($("position").value);
      shots.splice(position - 1, 0, changed);
      await persist({ ...current, shots });
    },
  );
  function preview(blob) {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(blob);
    pendingImage = blob;
    $("preview").src = previewUrl;
    $("preview").hidden = false;
    $("removeRef").hidden = false;
  }
  function stopVideo() {
    const v = $("clip");
    v.pause();
    v.removeAttribute("src");
    v.load();
    v.hidden = true;
    $("capture").hidden = true;
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    videoUrl = "";
  }
  $("refFile").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    stopVideo();
    $("formError").textContent = "";
    if (f.type.startsWith("video/")) {
      videoUrl = URL.createObjectURL(f);
      const clip = $("clip");
      clip.src = videoUrl;
      clip.hidden = false;
      $("capture").hidden = false;
      clip.onerror = () => {
        $("formError").textContent =
          "브라우저에서 재생 가능한 영상 파일을 선택해 주세요.";
      };
      return;
    }
    const upload = async () => {
      const bitmap = await createImageBitmap(f);
      try {
        preview(await jpegFrom(bitmap, bitmap.width, bitmap.height));
      } finally {
        bitmap.close();
      }
    };
    $("refFile").disabled = true;
    candidate = upload();
    try {
      await candidate;
    } catch {
      $("formError").textContent =
        "이미지를 읽지 못했습니다. JPG 또는 PNG를 선택해 주세요.";
    } finally {
      candidate = null;
      $("refFile").disabled = false;
    }
  };
  $("capture").onclick = async () => {
    try {
      const v = $("clip");
      v.pause();
      preview(await jpegFrom(v, v.videoWidth, v.videoHeight));
      stopVideo();
    } catch (err) {
      $("formError").textContent = err.message;
    }
  };
  $("removeRef").onclick = () => {
    image = "";
    pendingImage = null;
    $("preview").hidden = true;
    $("removeRef").hidden = true;
  };
  cleanUp = () => {
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  };
  if (idx >= 0)
    $("deleteShot").onclick = async () => {
      if (!confirm("‘" + s.title + "’ 컷을 삭제할까요?")) return;
      setDialogBusy(true);
      try {
        await persist({
          ...current,
          shots: current.shots.filter((x) => x.id !== s.id),
        });
        dlg.close();
      } catch (err) {
        $("formError").textContent = err.message;
      } finally {
        setDialogBusy(false);
      }
    };
}
function printMarkup() {
  if (!current) return;
  $("printPage").innerHTML =
    "<h1>" +
    escapeHtml(current.name) +
    "</h1><p>" +
    escapeHtml(
      view === "list"
        ? shotListSummary(shotListRows(current))
        : $("meta").textContent,
    ) +
    "</p>" +
    (view === "canvas"
      ? current.cards
          .map(
            (c) =>
              "<article>" +
              (c.image
                ? '<img src="' + escapeHtml(c.image) + '" alt="">'
                : "") +
              "<h2>" +
              escapeHtml(c.title) +
              "</h2><p>" +
              escapeHtml(materialTypes[c.kind]) +
              "</p><p>" +
              escapeHtml(c.body) +
              "</p>" +
              (c.url ? "<p>" + escapeHtml(c.url) + "</p>" : "") +
              "</article>",
          )
          .join("")
      : "") +
    (view === "list"
      ? shotListRows(current)
      : current.shots.map((shot, i) => ({ shot, order: i + 1 }))
    )
      .map(
        ({ shot: s, order }) =>
          "<article>" +
          (s.image ? '<img src="' + s.image + '" alt="">' : "") +
          "<h2>" +
          num(order) +
          "　" +
          escapeHtml(s.title) +
          "</h2><p>" +
          escapeHtml(
            [s.camera, s.seconds + "초", s.status].filter(Boolean).join(" · "),
          ) +
          "</p>" +
          [
            ["화면", s.action],
            ["오디오", s.audio],
            ["촬영 메모", s.notes],
          ]
            .filter((pair) => pair[1])
            .map(([k, v]) => "<p><b>" + k + "</b>　" + escapeHtml(v) + "</p>")
            .join("") +
          "</article>",
      )
      .join("");
}
async function printBoard() {
  printMarkup();
  await Promise.allSettled(
    [...$("printPage").querySelectorAll("img")].map((i) => i.decode()),
  );
  window.print();
}
function dataURL(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(Error("이미지를 읽을 수 없습니다."));
    reader.readAsDataURL(blob);
  });
}
async function backup() {
  const p = structuredClone(current),
    images = {},
    files = {};
  for (const s of [
    ...p.shots,
    ...(p.cards || []),
    ...(p.decks || []).flatMap((d) => d.slides),
    ...(p.cards || [])
      .filter((c) => c.kind === "artboard")
      .flatMap((c) => c.pages.flatMap((page) => page.layers)),
  ]) {
    if (s.file && !files[s.file]) {
      const res = await fetch(s.file);
      if (!res.ok) throw Error("첨부 파일을 읽지 못했습니다.");
      files[s.file] = await dataURL(await res.blob());
    }
    if (s.image && !images[s.image]) {
      const res = await fetch(s.image);
      if (!res.ok) throw Error("레퍼런스를 읽지 못했습니다.");
      images[s.image] = await dataURL(await res.blob());
    }
  }
  const blob = new Blob(
    [JSON.stringify({ format: "frameboard-v1", project: p, images, files })],
    { type: "application/json" },
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = p.name + ".flowcorners.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
async function restore(file) {
  const parsed = JSON.parse(await file.text()),
    p = parsed.project;
  if (
    parsed.format !== "frameboard-v1" ||
    !p ||
    typeof p.name !== "string" ||
    !Array.isArray(p.shots) ||
    p.shots.length > 1000
  )
    throw Error("flowcorners 백업 파일을 선택해 주세요.");
  const urls = new Map();
  for (const s of [
    ...p.shots,
    ...(p.cards || []),
    ...(p.decks || []).flatMap((d) => d.slides),
    ...(p.cards || [])
      .filter((c) => c.kind === "artboard")
      .flatMap((c) => c.pages.flatMap((page) => page.layers)),
  ]) {
    if (s.kind === "file") {
      if (!urls.has(s.file)) {
        const data = parsed.files?.[s.file];
        if (
          typeof data !== "string" ||
          !/^data:(?:audio|video)\/[a-z0-9.+-]+;base64,|^data:application\/pdf;base64,/.test(
            data,
          )
        )
          throw Error("백업의 첨부 파일 형식을 확인해 주세요.");
        urls.set(
          s.file,
          (await uploadMedia(await (await fetch(data)).blob())).file,
        );
      }
      s.file = urls.get(s.file);
    }
    if (!s.image) continue;
    if (!urls.has(s.image)) {
      const encoded = parsed.images?.[s.image];
      if (
        typeof encoded !== "string" ||
        !/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(encoded)
      )
        throw Error("백업에서 이미지를 읽지 못했습니다.");
      const blob = await (await fetch(encoded)).blob();
      urls.set(s.image, (await api("/api/assets", blob, true)).image);
    }
    s.image = urls.get(s.image);
  }
  p.name = (p.name.slice(0, 95) + " (복원)").slice(0, 100);
  await persist(p, true);
  view = "canvas";
  render();
  notice("새 프로젝트로 복원했습니다.");
}
$("projects").onclick = async (e) => {
  const b = e.target.closest("[data-id]");
  if (b && b.dataset.id !== current?.id && allowLeave())
    try {
      await openProject(b.dataset.id);
    } catch (err) {
      notice(err.message);
    }
};
$("views").onclick = (e) => {
  const v = e.target.closest("[data-view]");
  if (v) {
    view = v.dataset.view;
    render();
  }
};
$("content").onclick = (e) => {
  const s = e.target.closest("[data-shot]");
  if (s) editShot(s.dataset.shot);
};
$("newProject").onclick = () => projectDialog(true);
$("rename").onclick = () => projectDialog(false);
$("undo").onclick = async () => {
  const old = previous.get(current.id);
  if (!old) return;
  try {
    await persist({ ...old, revision: current.revision }, false, true);
    notice("마지막 변경을 되돌렸습니다.");
  } catch (err) {
    notice(err.message);
  }
};
$("add").onclick = () => editShot();
$("askBoard").onclick = boardAssistant;
$("print").onclick = printBoard;
$("backup").onclick = () => backup().catch((e) => notice(e.message));
$("restore").onclick = () => {
  if (allowLeave()) $("importFile").click();
};
$("importFile").onchange = async (e) => {
  const f = e.target.files[0];
  if (f)
    try {
      await restore(f);
    } catch (err) {
      notice(err.message);
    } finally {
      e.target.value = "";
    }
};
window.addEventListener("beforeunload", (e) => {
  if ((current && draft !== current.script) || inspectorDrafts.size) {
    e.preventDefault();
    e.returnValue = "";
  }
});
(async () => {
  try {
    projects = await api("/api/projects");
    const entry = new URL(location.href);
    const requested = entry.searchParams.get("project");
    const last = localStorage.getItem("frameboard.last");
    const target = projects.find(p => p.id === requested);
    await openProject(target?.id || projects.find(p => p.id === last)?.id || projects[0].id);
    if (requested) {
      entry.searchParams.delete("project");
      history.replaceState(history.state, "", entry);
      if (target) $("fit")?.click();
      else notice("링크의 프로젝트를 찾지 못했습니다.");
    }
    receiveWebClip();
    openFrameRequest();
  } catch (err) {
    $("content").textContent = "프로젝트를 열지 못했습니다. " + err.message;
  }
})();
