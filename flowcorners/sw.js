// 플로우 코너스 — 맥북 파이썬 서버(server.py) 대신 브라우저 안에서 같은 API를 흉내 낸다.
// 저장: 이 기기 브라우저의 IndexedDB. (ponytail: 기기마다 따로 저장, 팀 공유가 필요하면 Supabase로 옮길 것)
// 로컬 AI(llama/Draw Things)·ffmpeg 기능은 브라우저에서 못 돌려서 안내 오류를 돌려준다.
const BASE = "/flowcorners";
const VERSION = "fc-1";
const LOCAL_ONLY = "이 기능은 맥북 작업실(로컬 AI)에서만 됩니다.";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

// ---------- IndexedDB ----------
let dbp;
function db() {
  return (dbp ||= new Promise((ok, no) => {
    const r = indexedDB.open("flowcorners", 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      d.createObjectStore("projects", { keyPath: "id" });
      d.createObjectStore("versions", { keyPath: ["project_id", "revision"] });
      d.createObjectStore("templates", { keyPath: "id" });
      d.createObjectStore("blobs");
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  }));
}
async function tx(store, mode, fn) {
  const t = (await db()).transaction(store, mode);
  const s = t.objectStore(store);
  const out = await fn(s);
  await new Promise((ok, no) => { t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); });
  return out;
}
const req = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const get = (store, key) => tx(store, "readonly", (s) => req(s.get(key)));
const all = (store) => tx(store, "readonly", (s) => req(s.getAll()));
const put = (store, value, key) => tx(store, "readwrite", (s) => req(key === undefined ? s.put(value) : s.put(value, key)));

// ---------- helpers ----------
const uid = () => crypto.randomUUID();
const now = () => new Date().toISOString();
const json = (code, body) => new Response(JSON.stringify(body), { status: code, headers: { "Content-Type": "application/json; charset=utf-8" } });
const fail = (code, msg) => json(code, { error: msg });
async function sha(buf) {
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", buf))].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function project(row) {
  const b = row.body;
  b.groups ||= []; b.cards ||= []; b.edges ||= []; b.decks ||= []; b.memory ||= {};
  return { id: row.id, revision: row.revision, ...b };
}
async function clean(data) {
  // 서버가 붙여주던 값만 채운다(검증은 생략: 내 브라우저 안의 내 데이터).
  data.name = String(data.name || "").trim();
  if (!data.name) throw Error("프로젝트 이름을 입력해 주세요.");
  for (const c of data.cards || []) {
    if (c.kind === "file" && c.file) c.mime = (await get("blobs", c.file.slice(7)))?.kind || c.mime;
  }
  const { id, revision, ...body } = data;
  return body;
}
async function seed() {
  const shot = (title, action, camera, seconds, image, audio) => ({ id: uid(), title, action, camera, seconds, image, audio, notes: "", status: "초안" });
  const shots = [
    shot("지구를 떠나다", "발사대에 고정된 프레임. 엔진 점화와 함께 로켓이 위로 빠져나간다.", "와이드 · 고정", 6, "/media/launch.jpg", "낮은 엔진음에서 굉음으로"),
    shot("고요한 착륙", "달 표면의 우주인을 넓게 잡는다. 헬멧과 황량한 지형 사이에 여백을 둔다.", "풀 샷 · 고정", 8, "/media/surface.jpg", "무전음과 긴 호흡"),
    shot("남겨진 흔적", "부츠 자국의 질감으로 다가간다. 마지막 프레임을 잠시 유지한다.", "인서트 · 클로즈업", 4, "/media/footprint.jpg", "호흡이 멎고 정적"),
  ];
  const specs = [
    ["note", "cream", "연출 방향", "웅장한 발사음에서 우주인의 호흡으로. 마지막 컷에서는 소리를 비운다."],
    ["tasks", "sage", "촬영 전 체크", "[ ] 와이드 구도 확인\n[ ] 무전음 레퍼런스 수집\n[ ] 마지막 컷 길이 결정"],
    ["document", "lavender", "편집 노트", "첫 장면은 움직임으로 열고, 두 번째 장면은 여백을 둔다. 마지막에는 발자국의 질감을 오래 보여준다."],
  ];
  const cards = specs.map(([kind, color, title, body], i) => ({ id: uid(), kind, color, title, body, x: 38 + i * 264, y: 35 }));
  const body = { name: "달에 남긴 발자국", script: shots.map((s) => s.action).join("\n\n"), shots, cards, edges: cards.map((c, i) => [c.id, shots[i].id]), groups: [], decks: [], memory: {} };
  await put("projects", { id: uid(), revision: 1, updated: now(), body });
}

// ---------- research (server.py research.py 옮김) ----------
const IMAGE_HOSTS = new Set(["thumb.wikimedia.org", "upload.wikimedia.org", "images-assets.nasa.gov"]);
const imageUrl = (u) => { try { const x = new URL(u); return x.protocol === "https:" && IMAGE_HOSTS.has(x.hostname) && !x.port ? u : ""; } catch { return ""; } };
const plain = (v, n) => { const t = String(v || "").replace(/<[^>]+>/g, " ").replace(/&(#\d+|\w+);/g, (m) => ({ "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" })[m] || " "); return t.replace(/\s+/g, " ").trim().slice(0, n); };
async function getJson(base, params) {
  if (base.includes("/w/api.php")) params = { ...params, origin: "*" }; // MediaWiki CORS
  const r = await fetch(base + "?" + new URLSearchParams(params));
  const d = await r.json();
  if (d.error) throw Error("자료 제공처가 요청을 처리하지 못했습니다.");
  return d;
}
async function research({ source, query }) {
  const q = String(query || "").trim();
  if (!["commons", "nasa", "wiki"].includes(source) || !q || q.length > 160) throw Error("검색어와 검색할 아카이브를 확인해 주세요.");
  const rows = [];
  try {
    if (source === "nasa") {
      const d = await getJson("https://images-api.nasa.gov/search", { q, media_type: "image", page_size: 12 });
      for (const item of d.collection?.items || []) {
        const info = item.data[0];
        const pic = (item.links || []).find((l) => l.rel === "preview")?.href || "";
        rows.push({ title: plain(info.title, 150), summary: plain(info.description, 400), credit: plain(info.photographer || info.secondary_creator || info.center || "NASA", 200), rights: "이용 조건은 원문에서 확인", url: "https://images.nasa.gov/details/" + encodeURIComponent(info.nasa_id), thumb: imageUrl(pic) });
      }
    } else if (source === "commons") {
      const d = await getJson("https://commons.wikimedia.org/w/api.php", { action: "query", format: "json", formatversion: 2, generator: "search", gsrsearch: q + " filetype:bitmap", gsrnamespace: 6, gsrlimit: 12, prop: "imageinfo", iiprop: "url|extmetadata", iiextmetadatafilter: "Artist|LicenseShortName|LicenseUrl|ImageDescription", iiurlwidth: 640 });
      for (const item of (d.query?.pages || []).sort((a, b) => (a.index || 0) - (b.index || 0))) {
        const m = (item.imageinfo || [{}])[0], meta = m.extmetadata || {};
        const v = (k, n) => plain(meta[k]?.value, n);
        rows.push({ title: plain(item.title.replace(/^File:/, ""), 150), summary: v("ImageDescription", 400), credit: v("Artist", 200), rights: v("LicenseShortName", 60) + " " + v("LicenseUrl", 220), url: m.descriptionurl || "https://commons.wikimedia.org/?curid=" + item.pageid, thumb: imageUrl(m.thumburl || "") });
      }
    } else {
      const d = await getJson("https://ko.wikipedia.org/w/api.php", { action: "query", format: "json", list: "search", srsearch: q, srlimit: 12 });
      for (const item of d.query?.search || []) rows.push({ title: plain(item.title, 150), summary: plain(item.snippet, 400), credit: "한국어 위키백과 기여자", rights: "CC BY-SA · 문서에서 판본과 이용 조건 확인", url: "https://ko.wikipedia.org/?curid=" + item.pageid, thumb: "" });
    }
  } catch (e) {
    throw Error(e.message.startsWith("자료") ? e.message : "자료 제공처에 연결하지 못했습니다.");
  }
  return rows;
}

// ---------- API ----------
async function api(request, path) {
  const m = (re) => path.match(re);
  if (request.method === "GET") {
    let x;
    if (path === "/api/projects") {
      let rows = await all("projects");
      if (!rows.length) { await seed(); rows = await all("projects"); }
      return json(200, rows.sort((a, b) => (a.updated < b.updated ? 1 : -1)).map((r) => ({ id: r.id, revision: r.revision, updated: r.updated, name: r.body.name })));
    }
    if ((x = m(/^\/api\/projects\/([a-f0-9-]{36})$/))) {
      const row = await get("projects", x[1]);
      return row ? json(200, project(row)) : fail(404, "프로젝트를 찾지 못했습니다.");
    }
    if ((x = m(/^\/api\/projects\/([a-f0-9-]{36})\/revision$/))) {
      const row = await get("projects", x[1]);
      return row ? json(200, { revision: row.revision }) : fail(404, "프로젝트를 찾지 못했습니다.");
    }
    if ((x = m(/^\/api\/projects\/([a-f0-9-]{36})\/versions(?:\/(\d+))?$/))) {
      if (x[2]) {
        const row = await get("versions", [x[1], +x[2]]);
        return row ? json(200, project({ id: x[1], revision: row.revision, body: row.body })) : fail(404, "이 버전을 찾지 못했습니다.");
      }
      const rows = (await all("versions")).filter((r) => r.project_id === x[1]).sort((a, b) => b.revision - a.revision);
      return json(200, rows.map((r) => ({ revision: r.revision, updated: r.updated, name: r.body.name, shots: (r.body.shots || []).length, cards: (r.body.cards || []).length, decks: (r.body.decks || []).length })));
    }
    if (path === "/api/templates") {
      const rows = (await all("templates")).sort((a, b) => (a.created < b.created ? 1 : -1));
      return json(200, rows.map((r) => ({ id: r.id, name: r.name, cards: r.board.cards.length, shots: r.board.shots.length })));
    }
    if ((x = m(/^\/api\/templates\/([a-f0-9-]{36})$/))) {
      const r = await get("templates", x[1]);
      return r ? json(200, { board: r.board }) : fail(404, "양식을 찾지 못했습니다.");
    }
    if (path === "/api/tactics") {
      const rows = []; let cat = "";
      for (const line of (await (await fetch(BASE + "/tactics.txt")).text()).split("\n")) {
        if (line.startsWith("# ")) cat = line.slice(2); else if (line) rows.push([cat, ...line.split("|")]);
      }
      return json(200, rows);
    }
    if (path === "/api/frames") return fetch(BASE + "/frames/catalog.json");
    return fail(501, LOCAL_ONLY);
  }

  // POST
  const kind = (request.headers.get("Content-Type") || "").split(";")[0];
  if (path === "/api/files" || path === "/api/assets") {
    const buf = await request.arrayBuffer();
    const limit = path === "/api/files" ? 32 * 1024 * 1024 : 8 * 1024 * 1024;
    if (!buf.byteLength || buf.byteLength > limit) return fail(413, "저장 용량을 초과했습니다.");
    const key = await sha(buf);
    await put("blobs", { kind: path === "/api/assets" ? "image/jpeg" : kind, blob: new Blob([buf], { type: kind }) }, key);
    return path === "/api/files" ? json(201, { file: "/files/" + key }) : json(201, { image: "/assets/" + key });
  }
  if (kind !== "application/json") return fail(415, "지원하지 않는 형식입니다.");
  const data = await request.json();
  if (path === "/api/research") return json(200, await research(data));
  if (path === "/api/research/image") {
    if (!imageUrl(data.url)) return fail(400, "자료 제공처의 미리보기 주소를 확인해 주세요.");
    try {
      const r = await fetch(data.url);
      if (!r.ok) throw 0;
      return new Response(await r.blob(), { headers: { "Content-Type": r.headers.get("Content-Type") || "image/jpeg" } });
    } catch { return fail(400, "미리보기를 받을 수 없습니다. 출처만 저장할 수 있습니다."); }
  }
  if (path === "/api/templates") {
    const name = String(data.name || "").trim();
    if (!name) return fail(400, "양식 이름을 입력해 주세요.");
    const row = await get("projects", data.project);
    if (!row || row.revision !== data.revision) return fail(409, "보드를 다시 열고 저장해 주세요.");
    const t = project(row);
    if (!t.cards.length && !t.shots.length) return fail(400, "보드에 자료를 먼저 추가해 주세요.");
    const id = uid();
    await put("templates", { id, name, created: now(), board: { cards: t.cards, shots: t.shots, edges: t.edges, groups: t.groups } });
    return json(201, { id });
  }
  if (path === "/api/projects") {
    const id = uid();
    await put("projects", { id, revision: 1, updated: now(), body: await clean(data) });
    return json(200, project(await get("projects", id)));
  }
  let x;
  if ((x = path.match(/^\/api\/projects\/([a-f0-9-]{36})$/))) {
    if (!("cards" in data)) return fail(409, "작업실이 업데이트됐습니다. 입력 중인 내용을 복사한 뒤 새로고침해 주세요.");
    const old = await get("projects", x[1]);
    if (!old) return fail(404, "프로젝트를 찾지 못했습니다.");
    if (old.revision !== data.revision) return fail(409, "다른 창에서 수정했습니다. 현재 입력을 복사한 뒤 새로고침해 주세요.");
    for (const f of ["decks", "memory", "groups"]) if (!(f in data) && f in old.body) data[f] = old.body[f];
    const body = await clean(data);
    await put("versions", { project_id: old.id, revision: old.revision, updated: old.updated, body: old.body });
    const versions = (await all("versions")).filter((r) => r.project_id === old.id).sort((a, b) => b.revision - a.revision);
    for (const v of versions.slice(30)) await tx("versions", "readwrite", (s) => req(s.delete([v.project_id, v.revision])));
    await put("projects", { id: old.id, revision: old.revision + 1, updated: now(), body });
    return json(200, project(await get("projects", old.id)));
  }
  return fail(501, LOCAL_ONLY);
}

async function blobResponse(request, key) {
  const row = await get("blobs", key);
  if (!row) return fail(404, "파일을 찾지 못했습니다.");
  const size = row.blob.size, range = request.headers.get("Range");
  const m = range && range.match(/^bytes=(\d*)-(\d*)$/);
  if (!m) return new Response(row.blob, { headers: { "Content-Type": row.kind, "Content-Length": size, "Accept-Ranges": "bytes" } });
  let start = m[1] ? +m[1] : Math.max(0, size - +m[2]);
  let end = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  return new Response(row.blob.slice(start, end + 1), { status: 206, headers: { "Content-Type": row.kind, "Content-Length": end - start + 1, "Content-Range": `bytes ${start}-${end}/${size}`, "Accept-Ranges": "bytes" } });
}

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  const path = url.pathname;
  if (path.startsWith(BASE + "/")) return; // 이 폴더의 진짜 파일은 그대로
  if (path.startsWith("/api/")) return e.respondWith(api(e.request, path).catch((err) => fail(400, err.message || "요청을 완료하지 못했습니다.")));
  const blob = path.match(/^\/(assets|files)\/([0-9a-f]{64})$/);
  if (blob) return e.respondWith(blobResponse(e.request, blob[2]));
  // 원본 앱은 /style.css, /frames/... 처럼 맨 앞 경로를 쓴다 → 이 폴더로 돌려준다.
  e.respondWith(fetch(BASE + path + url.search));
});
