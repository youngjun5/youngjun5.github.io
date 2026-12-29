"use strict";
const teamRoles = { viewer: "보기", reviewer: "검토·댓글", editor: "편집" };
function teamAdmin() {
  const admin = (action, args = {}) =>
    api("/api/team/admin", { action, ...args });
  modal(
    "팀 작업실 · 공유",
    '<div class="team-settings"><label>공유 방식<select id="teamKind"><option value="share">이 프로젝트 공유 링크</option><option value="invite">팀 멤버 일회용 초대</option></select></label>' +
      input("shareName", "링크 또는 초대 이름", current.name, 80) +
      '<label>권한<select id="shareRole">' +
      Object.entries(teamRoles)
        .map(([v, t]) => '<option value="' + v + '">' + t + "</option>")
        .join("") +
      '</select></label><fieldset hidden id="teamProjects"><legend>멤버에게 열어 줄 프로젝트</legend>' +
      projects
        .map(
          (p) =>
            '<label><input type="checkbox" value="' +
            p.id +
            '" ' +
            (p.id === current.id ? "checked" : "") +
            ">" +
            escapeHtml(p.name) +
            "</label>",
        )
        .join("") +
      '</fieldset><button type="button" id="teamCreate" class="primary">링크 만들기</button><div id="teamResult" hidden><label>공유 주소<input readonly id="teamAddress"></label><div class="rich-actions"><a id="teamLaunch" target="_blank" rel="noopener noreferrer">팀 보드 열기 ↗</a><button type="button" id="teamCopy">주소 복사</button></div></div><p id="teamScope" class="hint"></p><h3>발급한 링크와 팀 멤버</h3><div id="teamMembers"></div></div>',
    "닫기",
    () => {},
  );
  const show = async () => {
    const data = await admin("list");
    if (!$("teamMembers")) return;
    $("teamScope").textContent = !data.base
      ? "팀 서버가 꺼져 있습니다."
      : /\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(data.base)
        ? "현재 링크는 이 Mac에서 열립니다. 다른 기기에서 사용하려면 ‘팀 네트워크 열기.command’를 실행하세요."
        : "팀 접속 주소 · " + data.base;
    $("teamMembers").replaceChildren();
    if (!data.links.length)
      $("teamMembers").textContent = "아직 발급한 링크가 없습니다.";
    for (const r of data.links) {
      const row = document.createElement("div");
      row.className = "team-access-row";
      const name = document.createElement("span");
      name.textContent =
        r.name +
        " · " +
        { invite: "대기 중인 초대", member: "멤버", share: "공유 링크" }[
          r.kind
        ];
      const role = document.createElement("select");
      role.setAttribute("aria-label", r.name + " 권한");
      for (const [v, t] of Object.entries(teamRoles))
        role.add(new Option(t, v));
      role.value = r.role;
      role.onchange = () =>
        run(async () => {
          await admin("role", { id: r.id, role: role.value });
          await show();
        });
      const revoke = document.createElement("button");
      revoke.type = "button";
      revoke.textContent = "해제";
      revoke.onclick = () =>
        run(async () => {
          await admin("revoke", { id: r.id });
          await show();
        });
      row.append(name, role, revoke);
      $("teamMembers").append(row);
    }
  };
  const run = async (fn) => {
    try {
      await fn();
    } catch (e) {
      if ($("formError")) $("formError").textContent = e.message;
    }
  };
  $("teamKind").onchange = () =>
    ($("teamProjects").hidden = $("teamKind").value !== "invite");
  $("teamCreate").onclick = () =>
    run(async () => {
      const kind = $("teamKind").value,
        ids =
          kind === "share"
            ? [current.id]
            : [...$("teamProjects").querySelectorAll(":checked")].map(
                (n) => n.value,
              );
      const r = await admin(kind, {
        projects: ids,
        name: $("shareName").value,
        role: $("shareRole").value,
      });
      $("teamResult").hidden = false;
      $("teamAddress").value = r.url;
      $("teamLaunch").href = r.url;
      await show();
    });
  $("teamCopy").onclick = () =>
    run(async () => {
      await navigator.clipboard.writeText($("teamAddress").value);
      notice("팀 링크를 복사했습니다.");
    });
  run(show);
}
document.addEventListener("DOMContentLoaded", () => {
  $("openTeam").onclick = teamAdmin;
});

// A full-project save uses the revision checked by the server. Keep local drafts while loading a newer revision.
document.addEventListener("DOMContentLoaded", () => {
  const control = $("syncBoard");
  const check = async () => {
    if (!current || document.hidden || dlg.open || busy) return;
    const p = current;
    try {
      const result = await api("/api/projects/" + p.id + "/revision");
      if (current === p) control.hidden = result.revision <= p.revision;
    } catch {}
  };
  control.onclick = async () => {
    const base = current;
    if (!base || busy || dlg.open) return;
    try {
      const remote = await api("/api/projects/" + base.id);
      if (current !== base) return;
      const localDraft = draft !== base.script;
      if (
        localDraft &&
        remote.script !== base.script &&
        !confirm(
          "다른 창에서도 대본이 수정되었습니다. 내 미저장 초안을 유지하면서 새 보드를 불러올까요?",
        )
      )
        return;
      if (!localDraft) draft = remote.script;
      current = remote;
      previous.delete(base.id);
      control.hidden = true;
      render();
      notice("최신 프로젝트를 불러왔습니다.");
    } catch (e) {
      notice(e.message);
    }
  };
  window.addEventListener("focus", check);
  setInterval(check, 5000);
});
