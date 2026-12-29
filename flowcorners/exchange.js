"use strict";
function clipBookmark() {
  const root = JSON.stringify(location.origin + "/");
  return (
    'javascript:(()=>{const s=String(window.getSelection()||"").trim(),a=document.querySelector("article,main,[role=main]"),t=(s||(a||document.body).innerText||"").slice(0,16000),u=location.href;if(!/^https?:/.test(u))return;const d={title:document.title.slice(0,150),url:u.slice(0,4000),text:t};window.open(' +
    root +
    '+"#clip="+encodeURIComponent(JSON.stringify(d)),"_blank","noopener")})()'
  );
}
function exchangeDialog() {
  modal(
    "자료 가져오기·내보내기",
    '<div class="exchange-grid"><section><h3>프로젝트 파일</h3><p>대본과 제작 메모는 Word로, 샷리스트·표·칸반은 Excel로 저장합니다.</p><div class="rich-actions"><button type="button" data-office="docx">Word 문서</button><button type="button" data-office="xlsx">Excel 통합 문서</button></div></section><section><h3>웹 클리퍼</h3><p>아래 링크를 북마크 바로 드래그하세요. 보고 있는 페이지에서 북마크를 누르면 선택한 글이나 본문과 출처가 작업실에 열립니다.</p><a id="clipBookmark">flowcorners에 담기</a></section><section><h3>외부 AI 연결</h3><p>이 프로젝트를 MCP 클라이언트에서 열 수 있습니다.</p><label><input type="checkbox" id="mcpWrite"> 카드 추가·수정 허용</label><button type="button" id="mcpConfig">연결 설정 보기</button><textarea id="configText" readonly rows="6" hidden></textarea></section></div>',
    "닫기",
    () => {},
  );
  $("clipBookmark").href = clipBookmark();
  $("clipBookmark").onclick = (e) => {
    e.preventDefault();
    notice("북마크 바로 끌어 놓은 뒤 원본 웹페이지에서 사용하세요.");
  };
  for (const b of $("fields").querySelectorAll("[data-office]"))
    b.onclick = async () => {
      b.disabled = true;
      try {
        const ext = b.dataset.office,
          r = await fetch("/api/projects/" + current.id + "/office", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ revision: current.revision, format: ext }),
          });
        if (!r.ok) throw Error((await r.json()).error);
        downloadFile(await r.blob(), current.name + "." + ext);
      } catch (e) {
        $("formError").textContent = e.message;
      } finally {
        b.disabled = false;
      }
    };
  const config = async () => {
    try {
      const c = await api("/api/bridge"),
        args = [
          c.bridge,
          "--project",
          current.id,
          "--origin",
          location.origin.replace("//localhost:", "//127.0.0.1:"),
        ];
      if ($("mcpWrite").checked) args.push("--write");
      $("configText").value = JSON.stringify(
        { mcpServers: { flowcorners: { command: c.command, args } } },
        null,
        2,
      );
      $("configText").hidden = false;
      $("configText").select();
    } catch (err) {
      $("formError").textContent = err.message;
    }
  };
  $("mcpConfig").onclick = config;
  $("mcpWrite").onchange = () => {
    if (!$("configText").hidden) config();
  };
}
function receiveWebClip() {
  if (!location.hash.startsWith("#clip=") || !current || dlg.open) return;
  let d;
  try {
    d = JSON.parse(decodeURIComponent(location.hash.slice(6)));
    if (
      typeof d.title !== "string" ||
      typeof d.text !== "string" ||
      typeof d.url !== "string" ||
      !["http:", "https:"].includes(new URL(d.url).protocol)
    )
      throw Error();
  } catch {
    notice("웹 클리핑 데이터를 읽지 못했습니다.");
    return;
  }
  const destinations = projects
    .map(
      (p) =>
        '<option value="' +
        escapeHtml(p.id) +
        '" ' +
        (p.id === current.id ? "selected" : "") +
        ">" +
        escapeHtml(p.name) +
        "</option>",
    )
    .join("");
  modal(
    "웹페이지를 보드에 담기",
    '<label for="clipTo">대상 프로젝트</label><select id="clipTo">' +
      destinations +
      "</select>" +
      input("clipTitle", "제목", d.title.slice(0, 150), 150) +
      input("clipAddress", "원문 주소", d.url.slice(0, 4000), 4000) +
      area("clipText", "발췌 내용", d.text.slice(0, 16000), 7, 30000),
    "자료 저장",
    async () => {
      const id = $("clipTo").value,
        title = $("clipTitle").value.trim(),
        body = $("clipText").value,
        url = new URL($("clipAddress").value);
      if (!title || !["https:", "http:"].includes(url.protocol))
        throw Error("제목과 웹 주소를 확인해 주세요.");
      if (id !== current.id) await openProject(id);
      const card = {
        ...material("link", title, body, nextPlace()),
        url: url.href,
        provider: "웹 클리퍼",
      };
      await persist({ ...current, cards: [...current.cards, card] });
      focusCard(card);
    },
  );
  cleanUp = () =>
    history.replaceState(null, "", location.pathname + location.search);
}
document.addEventListener("DOMContentLoaded", () => {
  $("openExchange").onclick = exchangeDialog;
});
window.addEventListener("hashchange", receiveWebClip);
