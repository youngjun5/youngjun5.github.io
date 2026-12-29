"use strict";

const surfaceIcons = {
  artboard:
    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 8h8M8 12h4"/>',
  folder: '<path d="M3 7V5h7l2 3h9v12H3z"/>',
  sketch: '<path d="m4 19 1-5L16 3l4 4L9 18zM4 21h16"/>',
  table:
    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M10 4v16"/>',
  kanban:
    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8v7m5-7v4m5-4v9"/>',
  palette:
    '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16m6-16v16"/>',
  sidebar:
    '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>',
  edit: '<path d="M4 20l4-1 12-12-3-3L5 16zM14 7l3 3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  spark:
    '<path d="m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4z"/>',
  undo: '<path d="M8 5 3 10l5 5M4 10h9a7 7 0 0 1 7 7"/>',
  export: '<path d="M12 15V3m-4 4 4-4 4 4M4 14v6h16v-6"/>',
  canvas:
    '<rect x="3" y="4" width="8" height="9" rx="1.5"/><rect x="13" y="9" width="8" height="11" rx="1.5"/>',
  board:
    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1"/>',
  document: '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h5"/>',
  timeline:
    '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m10 9 5 3-5 3z"/>',
  design:
    '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 21h8m-4-3v3"/>',
  note: '<path d="M4 4h16v11l-5 5H4zM15 20v-5h5"/>',
  tasks:
    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m6 10 2 2 3-4m2 3h4M7 16h10"/>',
  image:
    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m4 17 5-5 3 3 3-5 6 7"/><circle cx="8" cy="8" r="1"/>',
  link: '<path d="m10 14 4-4m-6 3-2 2a3.5 3.5 0 0 0 5 5l4-4a3.5 3.5 0 0 0 0-5m1 0 2-2a3.5 3.5 0 0 0-5-5l-4 4a3.5 3.5 0 0 0 0 5"/>',
  file: '<path d="m8 13 7-7a3 3 0 0 1 4 4L10 19a5 5 0 0 1-7-7l9-9"/>',
  templates:
    '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="14" y="3" width="7" height="8" rx="2"/><rect x="3" y="14" width="8" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  select: '<path d="m5 3 14 10-7 1-3 7z"/>',
  line: '<circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="6" r="2.5"/><path d="M7.5 18C16 18 8 6 16.5 6"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  minus: '<path d="M5 12h14"/>',
  fit: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
  research: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
  memory: '<path d="m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  history: '<path d="M3 10a9 9 0 1 1 1 7M3 4v6h6m3-4v6l4 2"/>',
  review: '<path d="M3 4h18v13H9l-6 4zM7 9h10m-10 4h6"/>',
  map: '<path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15"/>',
};

function surfaceIcon(name) {
  return (
    '<svg class="ui-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' +
    surfaceIcons[name] +
    "</svg>"
  );
}

document.addEventListener("DOMContentLoaded", () => {
  const get = (id) => document.getElementById(id);
  const icons = {
    openResearch: "research",
    openDesign: "design",
    openMemory: "memory",
    openHistory: "history",
    openReview: "review",
    backup: "export",
    restore: "history",
  };
  for (const [id, name] of Object.entries(icons)) get(id).dataset.icon = name;
  for (const button of document.querySelectorAll("#views button")) {
    button.dataset.icon =
      button.dataset.view === "script" ? "document" : button.dataset.view;
  }
  for (const element of document.querySelectorAll("[data-icon]")) {
    element.insertAdjacentHTML("afterbegin", surfaceIcon(element.dataset.icon));
  }

  const narrow = matchMedia("(max-width: 760px)");
  const toggle = get("sidebarToggle"),
    sidebar = get("sidebar"),
    shade = document.querySelector(".nav-shade");
  function show(open, remember = false) {
    sidebar.hidden = !open;
    shade.hidden = !open || !narrow.matches;
    toggle.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("nav-open", open);
    if (remember && !narrow.matches)
      localStorage.setItem("frameboard.navigation", open ? "open" : "closed");
    if (open && narrow.matches) get("closeSidebar").focus();
  }
  function close() {
    show(false, true);
    toggle.focus();
  }
  const initial = () =>
    show(
      !narrow.matches &&
        localStorage.getItem("frameboard.navigation") === "open",
    );
  initial();
  narrow.addEventListener("change", initial);
  toggle.onclick = () => show(sidebar.hidden, true);
  get("closeSidebar").onclick = shade.onclick = close;
  sidebar.addEventListener("click", (e) => {
    if (narrow.matches && e.target.closest("button:not(#closeSidebar)")) {
      show(false);
      if (!document.querySelector("dialog[open]")) toggle.focus();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (
      e.key === "Escape" &&
      !sidebar.hidden &&
      !document.querySelector("dialog[open]") &&
      !e.defaultPrevented &&
      narrow.matches
    )
      close();
    if (
      e.key === "Tab" &&
      !sidebar.hidden &&
      narrow.matches &&
      !document.querySelector("dialog[open]")
    ) {
      const buttons = [...sidebar.querySelectorAll("button:not(:disabled)")];
      if (e.shiftKey && document.activeElement === buttons[0]) {
        e.preventDefault();
        buttons.at(-1).focus();
      }
      if (!e.shiftKey && document.activeElement === buttons.at(-1)) {
        e.preventDefault();
        buttons[0].focus();
      }
    }
  });
});
