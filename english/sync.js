/* 영어 공부방 기록을 기기끼리 합쳐서 공유 저장(Supabase carescript 표의 한 줄)에 남긴다.
   덮어쓰지 않고 항상 합치므로, 기록이 빈 새 기기를 열어도 예전 기록이 줄어들지 않는다. */
(function (root) {
  var URL_ = 'https://mgvqhrdhshpuamihfvnp.supabase.co/rest/v1/carescript', KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1ndnFocmRoc2hwdWFtaWhmdm5wIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODg2MTE4NjQsImV4cCI6MjEwNDE4Nzg2NH0.fjDJuG-47YHU63lydUSZGAGg3FQ-DLGLp9ufnJ4SN30';
  var DAY = 86400000;
  function head(x) { var h = { apikey: KEY, Authorization: 'Bearer ' + KEY }; for (var k in x) h[k] = x[k]; return h; }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function dnum(s) { var p = String(s || '').split('-'); return p.length === 3 ? +p[0] * 10000 + +p[1] * 100 + +p[2] : 0; }
  function later(a, b) { return dnum(b) > dnum(a) ? b : a; }
  function union(a, b) { return (a || []).concat(b || []).filter(function (x, i, l) { return l.indexOf(x) === i; }).sort(function (x, y) { return dnum(x) - dnum(y); }); }
  function ratedAt(c) { return c.t || (c.s === 'review' ? c.due - c.ivl * DAY : c.due - 600000); }

  function mergeVocab(a, b) {
    if (!b || !b.cards) return a; if (!a || !a.cards) return b;
    var m = copy(a);
    Object.keys(b.cards).forEach(function (w) { if (!m.cards[w] || ratedAt(b.cards[w]) > ratedAt(m.cards[w])) m.cards[w] = copy(b.cards[w]); });
    m.introduced = Object.keys(m.cards).length;
    m.day = Math.max(a.day || 1, b.day || 1);
    m.doneOn = later(a.doneOn || '', b.doneOn || '');
    var n = dnum(b.newDay) > dnum(a.newDay) ? b : a;
    m.newDay = n.newDay; m.newToday = a.newDay === b.newDay ? Math.max(a.newToday || 0, b.newToday || 0) : n.newToday;
    m.days = union(a.days, b.days).slice(-400);
    return m;
  }
  function mergeSentence(a, b) {
    if (!b || !b.packs) return a; if (!a || !a.packs) return b;
    var m = copy(a);
    Object.keys(b.packs).forEach(function (k) {
      var x = a.packs[k], y = b.packs[k];
      if (!x) { m.packs[k] = copy(y); return; }
      var nx = Object.keys(x.cards).length, ny = Object.keys(y.cards).length;
      var p = copy(ny > nx || (ny === nx && dnum(y.newShownOn) > dnum(x.newShownOn)) ? y : x);
      [x, y].forEach(function (s) { Object.keys(s.cards).forEach(function (id) { if (!p.cards[id] || dnum(s.cards[id].nextDue) > dnum(p.cards[id].nextDue)) p.cards[id] = copy(s.cards[id]); }); });
      p.startDate = dnum(x.startDate) < dnum(y.startDate) ? x.startDate : y.startDate;
      m.packs[k] = p;
    });
    m.practiceDates = union(a.practiceDates, b.practiceDates).slice(-120);
    return m;
  }

  /* row 하나를 읽어 합친 뒤 저장. 읽기에 실패하면 절대 쓰지 않는다. */
  function make(row, merge, getLocal, onMerged) {
    var busy = null, again = false, timer = 0;
    function run() {
      if (busy) { again = true; return busy; }
      busy = fetch(URL_ + '?select=content&id=eq.' + row, { headers: head({}), cache: 'no-store' })
        .then(function (r) { if (!r.ok) throw Error('read ' + r.status); return r.json(); })
        .then(function (rows) {
          var remote = rows[0] ? rows[0].content : null, local = getLocal(), m = merge(local, remote);
          if (!m) return;
          if (JSON.stringify(m) !== JSON.stringify(local)) onMerged(m);
          if (remote && JSON.stringify(merge(remote, m)) === JSON.stringify(remote)) return;
          return fetch(URL_ + '?on_conflict=id', { method: 'POST', keepalive: JSON.stringify(m).length < 50000,
            headers: head({ 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }),
            body: JSON.stringify({ id: row, content: m, rev: Date.now(), updated_at: new Date().toISOString() }) })
            .then(function (r) { if (!r.ok) throw Error('write ' + r.status); });
        })
        .then(function () { say('기록 저장됨'); return true; }, function (e) { console.warn('[english sync]', e); say('이 기기에만 저장됨'); return false; })
        .then(function (ok) { busy = null; if (again) { again = false; return run(); } return ok; });
      return busy;
    }
    function soon() { clearTimeout(timer); timer = setTimeout(run, 1200); }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', function () { clearTimeout(timer); run(); });
    if (typeof window !== 'undefined') window.addEventListener('online', run);
    return { now: run, soon: soon };
  }
  function say(t) { var el = document.getElementById('syncTxt'); if (el) el.textContent = t; }
  root.EngSync = { make: make, mergeVocab: mergeVocab, mergeSentence: mergeSentence };
})(typeof window !== 'undefined' ? window : globalThis);
