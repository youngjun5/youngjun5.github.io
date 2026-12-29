"use strict";
function clockLabel(sec) {
  const n = Math.floor(Math.max(0, sec));
  return num(Math.floor(n / 60)) + ":" + num(n % 60);
}
function drawTimeline(container) {
  const base = current,
    shots = base.shots.filter((s) => s.seconds > 0);
  let total = 0;
  const intervals = shots.map((s) => {
    const start = total;
    total += s.seconds;
    return { s, start, end: total };
  });
  if (!shots.length) {
    container.innerHTML =
      '<div class="empty"><h2>재생할 컷이 없습니다</h2><p>길이가 1초 이상인 컷을 추가하세요.</p></div>';
    return;
  }
  container.innerHTML =
    '<section class="timeline"><div class="section-head"><div><h2>컷 시사</h2><p>' +
    shots.length +
    "컷 · " +
    clockLabel(total) +
    ' · 무음 프리뷰</p></div><div class="actions"><select id="movieRatio" aria-label="영상 비율"><option value="wide">가로 16:9</option><option value="portrait">세로 9:16</option></select><button id="srtOut" class="outline">자막 SRT</button><button class="primary" id="movieOut">MP4 출력</button></div></div><div class="cut-player"><div id="monitor"><img alt="" id="cutPic"><div id="cutCaption"></div></div><div class="cut-controls"><button id="cutPlay">재생 ▶</button><input id="scrub" type="range" min="0" max="' +
    total +
    '" step=".05" value="0" aria-label="재생 위치"><output id="timecode"></output></div></div><div class="cut-sequence">' +
    intervals
      .map(
        ({ s, start }, i) =>
          '<button data-start="' +
          start +
          '"><small>' +
          num(i + 1) +
          " · " +
          s.seconds +
          "초</small><strong>" +
          escapeHtml(s.title) +
          "</strong></button>",
      )
      .join("") +
    '</div><p id="movieStatus" role="status"></p></section>';
  let t = 0,
    playing = false,
    last = 0,
    seen = -1;
  const player = $("monitor"),
    scrub = $("scrub"),
    play = $("cutPlay"),
    buttons = [...container.querySelectorAll("[data-start]")];
  function frame() {
    const i =
      t >= total ? shots.length - 1 : intervals.findIndex((x) => t < x.end);
    if (i !== seen) {
      seen = i;
      const shot = shots[i];
      const pic = $("cutPic");
      if (shot.image) pic.src = shot.image;
      else pic.removeAttribute("src");
      pic.hidden = !shot.image;
      $("cutCaption").replaceChildren();
      const title = document.createElement("strong"),
        caption = document.createElement("p");
      title.textContent = shot.title;
      caption.textContent = shot.audio || shot.action;
      $("cutCaption").append(title, caption);
      buttons.forEach((b, j) => b.classList.toggle("active", i === j));
    }
    scrub.value = t;
    $("timecode").textContent = clockLabel(t) + " / " + clockLabel(total);
  }
  function tick(now, token) {
    if (token !== seq || !playing || !player.isConnected) return;
    t = Math.min(total, t + (now - last) / 1000);
    last = now;
    frame();
    if (t >= total) {
      playing = false;
      play.textContent = "다시 재생 ▶";
    } else requestAnimationFrame((now) => tick(now, token));
  }
  // A token prevents two animation loops after rapid pause and resume.
  let seq = 0;
  play.onclick = () => {
    playing = !playing;
    seq++;
    if (playing) {
      if (t >= total) t = 0;
      last = performance.now();
      play.textContent = "일시정지";
      const token = seq;
      requestAnimationFrame((now) => tick(now, token));
    } else play.textContent = "재생 ▶";
  };
  scrub.oninput = () => {
    t = +scrub.value;
    last = performance.now();
    frame();
  };
  buttons.forEach(
    (b) =>
      (b.onclick = () => {
        t = Number(b.dataset.start);
        last = performance.now();
        frame();
      }),
  );
  $("movieRatio").onchange = (e) =>
    player.classList.toggle("vertical", e.target.value === "portrait");
  $("srtOut").onclick = () => {
    const stamp = (x) =>
      num(Math.floor(x / 3600)) +
      ":" +
      num(Math.floor(x / 60) % 60) +
      ":" +
      num(x % 60) +
      ",000";
    const data = intervals
      .map(
        ({ s, start, end }, i) =>
          i +
          1 +
          "\n" +
          stamp(start) +
          " --> " +
          stamp(end) +
          "\n" +
          s.title +
          "\n" +
          (s.audio || s.action),
      )
      .join("\n\n");
    downloadFile(
      new Blob(["\ufeff" + data + "\n"], { type: "text/plain;charset=utf-8" }),
      base.name + ".srt",
    );
  };
  $("movieOut").onclick = async (e) => {
    const btn = e.currentTarget,
      stat = $("movieStatus");
    btn.disabled = true;
    stat.textContent = "이 Mac에서 영상을 출력하고 있습니다…";
    try {
      const res = await fetch("/api/projects/" + base.id + "/animatic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          revision: base.revision,
          format: $("movieRatio").value,
        }),
      });
      if (!res.ok) throw Error((await res.json()).error);
      downloadFile(await res.blob(), base.name + ".mp4");
      stat.textContent = "MP4 다운로드를 시작했습니다. 자막 트랙을 포함합니다.";
    } catch (e) {
      stat.textContent = e.message;
    } finally {
      btn.disabled = false;
    }
  };
  frame();
}
