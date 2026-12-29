"use strict";
const sequenceCameras = {
  wide: "와이드",
  medium: "미디엄",
  close: "클로즈업",
  detail: "인서트",
  over: "오버숄더",
  reverse: "리버스 앵글",
};

function sequenceDialog() {
  const projectId = current.id,
    folder = boardFolder(current);
  const known = [
    ...new Map(projectReferences().map((r) => [r.image, r])).values(),
  ];
  let rows = [],
    results = [],
    translated = null,
    uploaded = "",
    alive = true,
    rendering = false;
  let settings;
  const e = escapeHtml;
  const cameraOptions = (selected) =>
    Object.entries(sequenceCameras)
      .map(
        ([key, label]) =>
          '<option value="' +
          key +
          '"' +
          (key === selected ? " selected" : "") +
          ">" +
          label +
          "</option>",
      )
      .join("");
  const randomSeed = () =>
    crypto.getRandomValues(new Uint32Array(1))[0] % 2147483648;
  modal(
    "연속 AI 콘티",
    '<div class="seq-editor"><div class="seq-spec">' +
      input("seqTitle", "시퀀스 이름", "", 100) +
      area("seqCharacter", "모든 컷에 유지할 인물 · 의상", "", 2, 450) +
      area(
        "seqLook",
        "모든 컷에 유지할 색 · 광원",
        current.memory?.look?.slice(0, 450) || "",
        2,
        450,
      ) +
      '<label for="seqReference">기준 이미지</label><select id="seqReference"><option value="">첫 컷을 생성해 기준으로 사용</option><option value="upload">이미지 파일 선택…</option>' +
      known
        .map(
          (r) =>
            '<option value="' +
            e(r.image) +
            '">' +
            e(r.title || "프로젝트 이미지") +
            "</option>",
        )
        .join("") +
      '</select><input hidden id="seqUpload" aria-label="기준 이미지 파일" type="file" accept="image/*">' +
      '<div id="seqAnchorOptions" hidden><img id="seqAnchorPreview" alt="공통 기준 이미지"><label for="seqMode">이미지 형식</label><select id="seqMode"><option value="single">기준 이미지 한 장</option><option value="sheet">네 컷 기준 시트 (왼쪽 위부터 가로 순서)</option></select></div>' +
      '<details class="seq-options"><summary>생성 설정</summary><label for="seqSeed">공통 시드</label><input id="seqSeed" type="number" min="0" max="2147483647" value="' +
      randomSeed() +
      '">' +
      '<label for="seqStrength">기준 이미지 변형 강도 <output id="seqStrengthValue">0.34</output></label><input id="seqStrength" type="range" min="0.15" max="0.80" step="0.01" value="0.34"><button type="button" class="outline" id="seqTranslate">영문 연출 지시 확인·수정</button><div id="seqEnglish"></div></details></div>' +
      '<div class="seq-cuts"><div class="seq-head"><h3>컷 순서</h3><button type="button" class="outline" id="seqAdd">+ 컷</button></div>' +
      '<div id="seqRows"></div><div class="seq-controls"><button type="button" class="outline" id="seqGenerate">연속 컷 생성</button><span id="seqStatus" role="status"></span></div></div></div>',
    "보드에 추가",
    async () => {
      if (
        !settings ||
        rendering ||
        results.length !== rows.length ||
        results.some((r) => !r)
      )
        throw Error("컷을 모두 생성한 뒤 보드에 추가해 주세요.");
      if (current.id !== projectId || boardFolder(current) !== folder)
        throw Error("보드가 변경되었습니다. 작업할 보드에서 다시 열어 주세요.");
      const origin = productionOrigin(),
        meta = settings;
      const anchor = meta.ref || results[0].image;
      const source = known.find((r) => r.image === meta.ref);
      const info = material(
        "image",
        meta.name + " · 기준 이미지",
        [
          meta.character,
          meta.look,
          "기준 형식 · " +
            (meta.mode === "sheet"
              ? "네 컷 시트"
              : meta.ref
                ? "단일 이미지"
                : "생성한 첫 컷"),
          "공통 시드 " + meta.seed + " · 변형 강도 " + meta.strength,
          source && sourceCaption(source),
        ]
          .filter(Boolean)
          .join("\n"),
        { x: origin.x, y: origin.y, width: 280, height: 224 },
      );
      info.image = anchor;
      const columns = rows.length > 4 ? 3 : 2;
      const shots = results.map((res, i) => ({
        ...blankShot(),
        title: rows[i].name || "컷 " + (i + 1),
        action: rows[i].action,
        camera: sequenceCameras[rows[i].camera],
        image: res.image,
        notes: [
          "AI 콘티 · " + meta.name,
          "공통 인물 · " + meta.character,
          "색과 광원 · " + meta.look,
          res.model + " · 시드 " + res.seed,
          res.prompt,
        ]
          .join("\n")
          .slice(0, 4000),
        x: origin.x + 324 + (i % columns) * 318,
        y: origin.y + Math.floor(i / columns) * 274,
        width: 286,
        height: 224,
      }));
      const group = {
        id: crypto.randomUUID(),
        title: meta.name,
        color: "sage",
        folded: false,
        members: [info.id, ...shots.map((s) => s.id)],
      };
      await persist({
        ...current,
        cards: [...current.cards, info],
        shots: [...current.shots, ...shots],
        edges: [
          ...current.edges,
          ...shots.slice(1).map((s, i) => [shots[i].id, s.id]),
        ],
        groups: [...current.groups, group],
      });
      if (!shelfWide.matches) toggleShelf(false);
      revealProductionRows([info, ...shots]);
      notice(shots.length + "컷을 보드에 추가했습니다.");
    },
  );
  dlg.classList.add("sequence-dialog");
  cleanUp = () => {
    alive = false;
    dlg.classList.remove("sequence-dialog");
  };
  $("submit").disabled = true;
  const editor = $("fields").querySelector(".seq-editor");
  function hint(msg) {
    if (alive) $("seqStatus").textContent = msg;
  }
  function controls() {
    const sheet = $("seqReference").value && $("seqMode").value === "sheet";
    $("seqAdd").disabled = rendering || rows.length >= 8 || !!sheet;
    $("seqGenerate").disabled = rendering;
    $("submit").disabled =
      rendering ||
      !settings ||
      !results.every(Boolean) ||
      results.length !== rows.length;
    $("seqGenerate").textContent =
      results.some(Boolean) && !results.every(Boolean)
        ? "남은 컷 생성"
        : "연속 컷 생성";
    for (const b of $("seqRows").querySelectorAll("[data-remove]"))
      b.disabled = rendering || rows.length <= 2 || !!sheet;
  }
  function draw() {
    $("seqRows").innerHTML = rows
      .map(
        (r, i) =>
          '<article class="seq-row" data-index="' +
          i +
          '"><div class="seq-image">' +
          (results[i]
            ? '<img alt="' +
              e(r.name || "생성한 컷") +
              '" src="' +
              e(results[i].image) +
              '">'
            : "<span>" + num(i + 1) + "</span>") +
          '</div><div class="seq-row-body"><div class="seq-line"><input data-key="name" maxlength="100" aria-label="' +
          (i + 1) +
          '컷 제목" placeholder="컷 제목" value="' +
          e(r.name) +
          '">' +
          '<select data-key="camera" aria-label="' +
          (i + 1) +
          '컷 구도">' +
          cameraOptions(r.camera) +
          "</select></div>" +
          '<textarea data-key="action" rows="2" maxlength="350" aria-label="' +
          (i + 1) +
          '컷 행동" placeholder="이 컷에서 보일 행동">' +
          e(r.action) +
          "</textarea></div>" +
          '<button type="button" data-remove aria-label="' +
          (i + 1) +
          '컷 삭제">×</button></article>',
      )
      .join("");
    controls();
  }
  function invalidate(all = true, index = 0, resetText = true) {
    settings = null;
    if (resetText) {
      translated = null;
      $("seqEnglish").replaceChildren();
    }
    if (all || (!reference() && index === 0)) results = rows.map(() => null);
    else results[index] = null;
    hint("");
    $("formError").textContent = "";
    controls();
  }
  function reference() {
    const value = $("seqReference").value;
    return value === "upload" ? uploaded : value;
  }
  function setMode() {
    const oldLength = rows.length;
    const active = $("seqReference").value;
    $("seqAnchorOptions").hidden = !active;
    $("seqUpload").hidden = active !== "upload";
    const preview = $("seqAnchorPreview"),
      ref = reference();
    preview.hidden = !ref;
    if (ref) preview.src = ref;
    else preview.removeAttribute("src");
    if (active && $("seqMode").value === "sheet") {
      while (rows.length < 4)
        rows.push({ name: "", action: "", camera: "medium" });
      if (rows.length > 4) {
        $("seqMode").value = "single";
        notice("네 컷 기준 시트는 컷을 네 개로 맞춘 뒤 선택해 주세요.");
      }
    }
    $("seqStrength").value =
      active && $("seqMode").value === "sheet" ? 0.28 : 0.34;
    $("seqStrengthValue").value = $("seqStrength").value;
    invalidate(true, 0, oldLength !== rows.length);
    draw();
  }
  for (const cam of ["wide", "medium", "close", "medium"])
    rows.push({ name: "", action: "", camera: cam });
  $("seqRows").oninput = (ev) => {
    const el = ev.target,
      r = el.closest("[data-index]");
    if (!r || !el.dataset.key) return;
    const i = +r.dataset.index;
    rows[i][el.dataset.key] = el.value;
    if (el.dataset.key !== "name") {
      invalidate(false, i, el.dataset.key === "action");
      $("seqRows")
        .querySelectorAll(".seq-image")
        .forEach((thumb, n) => {
          if (!results[n]) thumb.textContent = num(n + 1);
        });
    }
  };
  $("seqRows").onclick = (ev) => {
    const b = ev.target.closest("[data-remove]");
    if (!b || b.disabled) return;
    rows.splice(+b.closest("[data-index]").dataset.index, 1);
    invalidate();
    draw();
  };
  $("seqAdd").onclick = () => {
    rows.push({ name: "", action: "", camera: "medium" });
    invalidate();
    draw();
  };
  for (const id of ["seqLook", "seqCharacter", "seqSeed", "seqStrength"])
    $(id).oninput = () => {
      $("seqStrengthValue").value = $("seqStrength").value;
      invalidate(true, 0, id === "seqCharacter" || id === "seqLook");
      draw();
    };
  $("seqTitle").oninput = () => {
    if (settings) settings.name = $("seqTitle").value.trim() || "연속 콘티";
  };
  $("seqReference").onchange = $("seqMode").onchange = setMode;
  $("seqUpload").onchange = async () => {
    const file = $("seqUpload").files[0];
    if (!file) return;
    try {
      const asset = await uploadBoardImage(file);
      if (!alive || $("seqUpload").files[0] !== file) return;
      uploaded = asset;
      setMode();
    } catch (err) {
      if (alive) $("formError").textContent = err.message;
    }
  };
  function getEnglish() {
    return api("/api/creative/sequence-prompts", {
      character: $("seqCharacter").value.trim(),
      look: $("seqLook").value.trim(),
      lines: rows.map((r) => r.action.trim()),
    }).then((data) => data.directions);
  }
  $("seqTranslate").onclick = async () => {
    if (rendering) return;
    const snapshot = JSON.stringify([
      $("seqCharacter").value,
      $("seqLook").value,
      rows.map((r) => r.action),
    ]);
    rendering = true;
    controls();
    $("seqTranslate").disabled = true;
    hint("영문 지시를 준비하고 있습니다…");
    try {
      const directions = translated || (await getEnglish());
      if (
        !alive ||
        snapshot !==
          JSON.stringify([
            $("seqCharacter").value,
            $("seqLook").value,
            rows.map((r) => r.action),
          ])
      )
        return;
      translated = directions;
      const labels = [
        "공통 인물",
        "색 · 광원",
        ...rows.map((_, i) => i + 1 + "컷"),
      ];
      $("seqEnglish").innerHTML = translated
        .map((v, i) => area("seqEn" + i, labels[i] + " 영문", v, 2, 850))
        .join("");
      $("seqEnglish").oninput = (ev) => {
        const index = Number(ev.target.id.slice(5));
        translated[index] = ev.target.value.trim();
        settings = null;
        if (index < 2 || (!reference() && index === 2))
          results = rows.map(() => null);
        else results[index - 2] = null;
        draw();
      };
      hint("영문 지시를 확인할 수 있습니다.");
      $("formError").textContent = "";
    } catch (err) {
      if (alive) {
        hint("");
        $("formError").textContent = err.message;
      }
    } finally {
      rendering = false;
      if (alive) {
        $("seqTranslate").disabled = false;
        controls();
      }
    }
  };
  $("seqGenerate").onclick = async () => {
    if (rendering) return;
    $("formError").textContent = "";
    const ref = reference(),
      mode = ref ? $("seqMode").value : "single";
    const meta = {
      name: $("seqTitle").value.trim() || "연속 콘티",
      character: $("seqCharacter").value.trim(),
      look: $("seqLook").value.trim(),
      seed: $("seqSeed").valueAsNumber,
      strength: Number($("seqStrength").value),
      mode,
      ref,
    };
    if (!meta.character || !meta.look || rows.some((r) => !r.action.trim())) {
      $("formError").textContent =
        "공통 인물, 색감, 각 컷의 행동을 입력해 주세요.";
      return;
    }
    if (
      !Number.isInteger(meta.seed) ||
      meta.seed < 0 ||
      meta.seed > 2147483647
    ) {
      $("formError").textContent =
        "시드는 0~2147483647 사이 정수로 입력해 주세요.";
      return;
    }
    if ($("seqReference").value === "upload" && !ref) {
      $("formError").textContent = "기준 이미지 파일을 먼저 선택해 주세요.";
      return;
    }
    if (mode === "sheet" && rows.length !== 4) {
      $("formError").textContent =
        "네 컷 기준 시트에는 네 개의 컷이 필요합니다.";
      return;
    }
    if (results.length === rows.length && results.every(Boolean) && settings) {
      hint("완료한 컷을 보드에 추가할 수 있습니다.");
      return;
    }
    rendering = true;
    controls();
    editor
      .querySelectorAll("input, select, textarea, button")
      .forEach((el) => (el.disabled = true));
    try {
      hint("공통 연출 지시를 준비하고 있습니다…");
      translated ||= await getEnglish();
      if (translated.some((line) => !line))
        throw Error("영문 연출 지시의 빈칸을 채워 주세요.");
      for (let i = 0; i < rows.length; i++) {
        if (!alive) return;
        if (results[i]) continue;
        hint(i + 1 + " / " + rows.length + "컷 생성 중…");
        const base = ref || (i > 0 ? results[0].image : "");
        const res = await api("/api/creative/sequence-frame", {
          character: translated[0],
          look: translated[1],
          action: translated[i + 2],
          seed: meta.seed,
          index: i,
          camera: rows[i].camera,
          strength: meta.strength,
          reference: base,
          mode: base ? mode : "first",
        });
        if (!alive) return;
        results[i] = res;
        $("seqRows").children[i].querySelector(".seq-image").innerHTML =
          '<img alt="생성한 ' + (i + 1) + '컷" src="' + e(res.image) + '">';
      }
      settings = meta;
      hint(rows.length + "컷 생성 완료");
    } catch (err) {
      if (alive) {
        $("formError").textContent = err.message;
        hint(results.filter(Boolean).length + "컷 완료");
      }
    } finally {
      rendering = false;
      if (alive) {
        editor
          .querySelectorAll("input,select,textarea,button")
          .forEach((el) => (el.disabled = false));
        controls();
      }
    }
  };
  draw();
}
