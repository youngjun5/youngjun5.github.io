"use strict";
// Serialized into the exported standalone viewer. Keep dependencies inside this function.
function launchReview() {
  const board = JSON.parse(document.getElementById("payload").textContent);
  const $ = (id) => document.getElementById(id);
  const el = (tag, value) => {
    const node = document.createElement(tag);
    if (value !== undefined) node.textContent = value;
    return node;
  };
  const sessionKey = "frameboard.review." + board.id + "." + board.revision;
  let opinions = [],
    author = "",
    selected = board.items[0]?.id || null;
  try {
    const old = JSON.parse(localStorage.getItem(sessionKey) || "null");
    if (old) {
      opinions = old.opinions || [];
      author = old.author || "";
    }
  } catch {}
  function stash() {
    try {
      localStorage.setItem(sessionKey, JSON.stringify({ opinions, author }));
    } catch {}
  }
  function sync() {
    $("name").textContent = board.name;
    $("number").textContent = "검토본 v" + board.revision;
    $("author").value = author;
    const wall = $("wall");
    wall.replaceChildren();
    board.items.forEach((item, i) => {
      const btn = el("button");
      btn.className = item.id === selected ? "active" : "";
      btn.append(el("small", item.kind), el("strong", item.title));
      if (item.image) {
        const img = el("img");
        img.src = item.image;
        img.alt = "";
        btn.prepend(img);
      }
      btn.onclick = () => {
        selected = item.id;
        sync();
      };
      wall.append(btn);
    });
    const s = board.items.find((o) => o.id === selected),
      preview = $("preview");
    preview.replaceChildren();
    $("target").textContent = s ? s.title : "프로젝트 전체";
    if (s) {
      if (s.image) {
        const img = el("img");
        img.src = s.image;
        img.alt = s.title;
        preview.append(img);
      }
      preview.append(el("small", s.kind), el("h2", s.title), el("p", s.body));
      if (s.source && /^https?:\/\//i.test(s.source)) {
        const a = el("a", "출처 열기 ↗");
        a.href = s.source;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        preview.append(a);
      }
      if (s.credit) preview.append(el("small", s.credit));
    }
    const entries = $("opinions");
    entries.replaceChildren();
    opinions.forEach((c) => {
      const row = el("article");
      row.append(
        el(
          "small",
          (c.author || "검토자") +
            " · " +
            (board.items.find((o) => o.id === c.target)?.title || "프로젝트"),
        ),
        el("p", c.body),
      );
      const remove = el("button", "삭제");
      remove.onclick = () => {
        opinions = opinions.filter((o) => o.id !== c.id);
        stash();
        sync();
      };
      row.append(remove);
      entries.append(row);
    });
    $("out").disabled = !opinions.length;
  }
  $("author").oninput = (e) => {
    author = e.target.value;
    stash();
  };
  $("addOpinion").onclick = () => {
    const body = $("reply").value.trim();
    if (!body) return $("reply").focus();
    const id = crypto.randomUUID
      ? crypto.randomUUID()
      : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
          const a = crypto.getRandomValues(new Uint8Array(1))[0] % 16;
          return (c === "x" ? a : (a & 3) | 8).toString(16);
        });
    opinions.push({
      id,
      author: author.trim().slice(0, 80),
      target: selected,
      body,
      at: new Date().toISOString(),
    });
    $("reply").value = "";
    stash();
    sync();
  };
  $("out").onclick = () => {
    const url = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            {
              format: "frameboard-feedback-1",
              project: board.id,
              revision: board.revision,
              opinions,
            },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    );
    const a = el("a");
    a.href = url;
    a.download = board.name + "-검토의견.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  sync();
}
async function exportReview(project) {
  const pics = new Map(),
    items = [];
  const add = async (o, kind, body) => {
    if (o.image && !pics.has(o.image)) {
      const r = await fetch(o.image);
      if (!r.ok) throw Error("검토용 이미지를 읽지 못했습니다.");
      pics.set(o.image, await dataURL(await r.blob()));
    }
    items.push({
      id: o.id,
      kind,
      title: o.title,
      body,
      source: o.url || "",
      credit: [o.credit, o.rights].filter(Boolean).join(" · "),
      image: pics.get(o.image) || "",
    });
  };
  for (const [i, s] of project.shots.entries())
    await add(
      s,
      "컷 " + num(i + 1) + " · " + s.seconds + "초",
      [s.action, s.camera, s.audio, s.notes].filter(Boolean).join("\n\n"),
    );
  for (const c of project.cards) await add(c, materialTypes[c.kind], c.body);
  const payload = JSON.stringify({
    id: project.id,
    name: project.name,
    revision: project.revision,
    items,
  }).replace(/</g, "\\u003c");
  const css =
    "*{box-sizing:border-box}body{margin:0;background:#f6f5ee;color:#252b23;font:15px/1.5 system-ui,sans-serif}header{background:#242b23;color:#fff;padding:15px 4vw;display:flex;gap:18px;align-items:center}header strong{font-size:21px}main{width:min(1250px,94vw);margin:24px auto}h1{letter-spacing:-.05em;margin:5px 0 15px}.columns{display:grid;grid-template-columns:minmax(155px,.75fr) minmax(240px,2fr) minmax(230px,1fr);gap:15px}.panel,#preview{background:white;border:1px solid #d9dccf;border-radius:8px;padding:15px;min-width:0}#wall{display:flex;flex-direction:column;gap:6px}button,input,textarea{font:inherit}button{cursor:pointer;background:#e9ebdf;color:#263023;border:0;border-radius:5px;padding:7px 10px}button:disabled{opacity:.45}#wall button{text-align:left}#wall img{width:40px;height:35px;object-fit:cover;float:left;margin-right:8px}#wall strong,#wall small,small{display:block}#wall .active{outline:2px solid #768765}#preview img{display:block;max-width:100%;max-height:55vh;margin:auto auto 14px}p{white-space:pre-wrap;overflow-wrap:anywhere}small{color:#67705c}input,textarea{width:100%;border:1px solid #c9cfbd;padding:8px;border-radius:4px}label{display:block;margin:7px 0}#out{background:#273525;color:white;margin-top:12px}#opinions article{padding:8px 0;border-top:1px solid #d9dccf}#opinions p{margin:3px 0}@media(max-width:820px){.columns{grid-template-columns:1fr}#wall{flex-direction:row;overflow:auto}#wall button{min-width:130px}}";
  const html =
    '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
    escapeHtml(project.name) +
    " · 검토본</title><style>" +
    css +
    '</style><header><strong>flowcorners</strong><span id="number"></span></header><main><h1 id="name"></h1><div class="columns"><nav id="wall" aria-label="카드"></nav><section id="preview"></section><section class="panel"><small>선택한 카드</small><strong id="target"></strong><label>검토자 이름<input id="author" maxlength="80"></label><label>검토 의견<textarea id="reply" maxlength="4000" rows="4"></textarea></label><button id="addOpinion">의견 추가</button><div id="opinions"></div><button id="out">의견 파일 저장</button><p>저장한 JSON 파일을 보드 작성자에게 전달하세요.</p></section></div></main><script id="payload" type="application/json">' +
    payload +
    "</scr" +
    "ipt><script>(" +
    launchReview.toString() +
    ")()</scr" +
    "ipt></html>";
  downloadFile(
    new Blob([html], { type: "text/html;charset=utf-8" }),
    project.name + "-검토본.html",
  );
}
function reviewTools() {
  const snapshot = current;
  let received = [];
  modal(
    "팀 검토",
    '<label for="reviewMode">작업</label><select id="reviewMode"><option value="out">검토용 HTML 저장</option><option value="in">검토 의견 가져오기</option></select><div id="reviewFields"></div>',
    "검토본 저장",
    async () => {
      if ($("reviewMode").value === "out") {
        await exportReview(snapshot);
        return;
      }
      if (!received.length || current.id !== snapshot.id)
        throw Error("가져올 의견 파일을 선택해 주세요.");
      const items = boardItems(current,false),
        known = new Set(items.map((o) => o.id)),
        cards = [],
        edges = [];
      for (const c of received) {
        if (known.has(c.id)) continue;
        known.add(c.id);
        const target = items.find((o) => o.id === c.target);
        const note = material(
          "note",
          (
            (c.author || "검토자") +
            " · " +
            (target?.title || "프로젝트 의견")
          ).slice(0, 150),
          c.body,
          nextPlace(cards.length),
        );
        note.id = c.id;
        note.color = "blue";
        cards.push(note);
        if (target) edges.push([target.id, note.id]);
      }
      if (!cards.length) throw Error("이미 가져온 의견입니다.");
      await persist({
        ...current,
        cards: [...current.cards, ...cards],
        edges: [...current.edges, ...edges],
      });
      view = "canvas";
      render();
      focusCard(cards[0]);
      notice(cards.length + "개 의견을 보드에 추가했습니다.");
    },
  );
  function mode() {
    received = [];
    const take = $("reviewMode").value === "in";
    $("submit").textContent = take ? "의견을 보드에 추가" : "검토본 저장";
    $("submit").disabled = take;
    $("reviewFields").innerHTML = take
      ? '<label for="reviewInput">검토 의견 JSON</label><input id="reviewInput" type="file" accept=".json"><div id="reviewList"></div>'
      : '<p class="hint">컷과 보드 카드의 텍스트·이미지·출처를 HTML 하나에 담습니다. 상대는 브라우저로 열어 카드별 의견을 파일로 돌려줄 수 있습니다. 영상·오디오·PDF 원본은 포함하지 않습니다.</p>';
    if (take)
      $("reviewInput").onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        received = [];
        $("submit").disabled = true;
        $("formError").textContent = "";
        try {
          if (file.size > 2500000) throw Error("의견 파일이 너무 큽니다.");
          const data = JSON.parse(await file.text());
          if (
            data.format !== "frameboard-feedback-1" ||
            data.project !== snapshot.id
          )
            throw Error(
              "현재 프로젝트에서 만든 검토본의 의견 파일을 선택해 주세요.",
            );
          if (!Array.isArray(data.opinions) || data.opinions.length > 500)
            throw Error("의견 형식 또는 개수를 확인해 주세요.");
          const unique = new Map();
          for (const c of data.opinions) {
            if (
              !c ||
              typeof c.id !== "string" ||
              !/^[a-f0-9-]{36}$/.test(c.id) ||
              typeof c.body !== "string" ||
              !c.body.trim() ||
              c.body.length > 4000 ||
              typeof c.author !== "string" ||
              c.author.length > 80
            )
              throw Error("올바르지 않은 의견 형식입니다.");
            unique.set(c.id, c);
          }
          const known = new Set(boardItems(current,false).map((x) => x.id));
          received = [...unique.values()].filter((c) => !known.has(c.id));
          $("reviewList").innerHTML =
            "<p>검토본 v" +
            escapeHtml(data.revision) +
            " · 새 의견 " +
            received.length +
            "개</p>" +
            received
              .slice(0, 12)
              .map(
                (c) =>
                  "<blockquote><b>" +
                  escapeHtml(c.author || "검토자") +
                  "</b> " +
                  escapeHtml(c.body) +
                  "</blockquote>",
              )
              .join("");
          $("submit").disabled = !received.length;
        } catch (err) {
          $("formError").textContent = err.message;
        }
      };
  }
  $("reviewMode").onchange = mode;
  mode();
}
document.addEventListener("DOMContentLoaded", () => {
  $("openReview").onclick = reviewTools;
});
