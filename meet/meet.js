'use strict';

const el = id => document.getElementById(id);
const home = new URL('./', location.href);
const keyPattern = /^[a-f0-9]{32}$/;
const provider = new URL('https://vdo.ninja/');
// KakaoTalk's in-app browser may not grant camera or microphone access.
const kakao = /KAKAOTALK/i.test(navigator.userAgent);
let roomKey = '';
let destination = '';
let entryVersion = 0;
let call;

function readInvite(value) {
  const text = value.trim();
  if (keyPattern.test(text)) return text;
  try {
    const url = new URL(text);
    if (url.origin === home.origin && url.pathname === home.pathname && !url.username && !url.password && !url.search) {
      return /^#r=([a-f0-9]{32})$/.exec(url.hash)?.[1] || '';
    }
  } catch { /* The input may be an incomplete link. */ }
  return '';
}

function toHex(bytes) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

function providerLabel(name) {
  // VDO serializes label text as HTML on both peers and treats _ and \n as formatting.
  return name.trim().replaceAll('&', '＆').replaceAll('<', '＜').replaceAll('>', '＞')
    .replaceAll('\u00a0', ' ').replaceAll('_', '＿').replaceAll('\\n', '＼n')
    .replaceAll('%', '%25'); // VDO decodes once more after URLSearchParams.
}

function inviteURL() {
  const url = new URL(home);
  url.hash = 'r=' + roomKey;
  return url.href;
}

function renderLobby(message = '') {
  const invalid = !roomKey && (location.href.includes('#') || new URL(location.href).searchParams.has('r'));
  el('call').hidden = true;
  el('lobby').hidden = false;
  el('enter').disabled = invalid;
  el('enter').textContent = kakao ? 'Safari·Chrome으로 열기' : roomKey ? '회의에 입장' : '새 회의 만들고 입장';
  if (kakao && !invalid) message ||= '카카오톡 안에서는 카메라·마이크가 연결되지 않을 수 있습니다. 버튼이 동작하지 않으면 카카오톡 공유 메뉴에서 다른 브라우저로 여세요.';
  el('invited').hidden = !roomKey;
  el('fresh').hidden = !roomKey && !invalid;
  el('manual').hidden = Boolean(roomKey);
  el('notice').textContent = invalid ? '초대 링크가 올바르지 않습니다. 받은 링크를 다시 확인하세요.' : message;
}

function guardExit(event) {
  event.preventDefault();
  event.returnValue = true;
}

function showStatus() {
  if (!call) return;
  el('call-status').textContent = call.finish ? '회의에서 나가는 중입니다.' :
    call.network || call.device || call.note || call.progress;
}

function notify(message, duration) {
  clearTimeout(call.noteTimer);
  call.note = message;
  showStatus();
  call.noteTimer = setTimeout(() => {
    call.note = '';
    showStatus();
  }, duration);
}

// Check only observable device state. Never start a second capture or prompt.
async function checkDevices(current) {
  const { signal } = current.controller;
  const needed = el('audio-only').checked ? ['microphone'] : ['microphone', 'camera'];
  const labels = { microphone: '마이크', camera: '카메라' };
  const permissions = await Promise.all(needed.map(async name => {
    try { return await navigator.permissions.query({ name }); } catch { return null; }
  }));
  if (signal.aborted) return;
  let revision = 0;
  async function refresh() {
    const request = ++revision;
    const denied = needed.filter((_, i) => permissions[i]?.state === 'denied');
    let message = '';
    if (denied.length) {
      message = denied.map(name => labels[name]).join('·') + ' 권한이 차단되었습니다. 사이트 설정에서 허용한 뒤 연결 도움에서 재입장하세요.';
    } else if (navigator.mediaDevices?.enumerateDevices) {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const missing = needed.filter(name => !devices.some(d => d.kind === (name === 'camera' ? 'videoinput' : 'audioinput')));
        if (missing.length) message = missing.map(name => labels[name]).join('·') + ' 장치가 보이지 않습니다. 연결과 권한을 확인한 뒤 연결 도움에서 재입장하세요.';
      } catch { /* Device enumeration is optional. */ }
    }
    if (signal.aborted || request !== revision) return;
    current.device = message;
    showStatus();
  }
  for (const permission of permissions) permission?.addEventListener('change', refresh, { signal });
  navigator.mediaDevices?.addEventListener('devicechange', refresh, { signal });
  await refresh();
}

function sendToFrame(frame, data) {
  try {
    frame.contentWindow?.postMessage(data, provider.origin);
  } catch { /* The frame may already have navigated or closed. */ }
}

function watchCall(frame) {
  const current = {
    frame, controller: new AbortController(), network: '', device: '', note: '',
    progress: '회의실을 여는 중입니다. 장치 권한 요청을 확인하세요.'
  };
  call = current;
  const { signal } = current.controller;
  const manual = el('devices').checked;
  const probeId = 'devices-' + entryVersion;
  // A frame load can also be an error document. Only a VDO reply confirms readiness.
  function probe() {
    if (manual && !current.finish && !current.ready) {
      sendToFrame(frame, { getStreamIDs: true, cib: probeId });
    }
  }
  if (manual) {
    frame.addEventListener('load', probe, { signal });
    current.probeTimer = setTimeout(probe, 10000);
  }
  const offline = () => {
    clearTimeout(current.noteTimer);
    current.note = '';
    current.network = '인터넷 연결이 끊겼습니다. 다시 연결한 뒤 통화가 복구되지 않으면 연결 도움에서 재입장하세요.';
    showStatus();
  };
  const online = () => {
    current.network = '';
    notify('인터넷에 연결되었습니다. 통화가 복구되지 않으면 연결 도움에서 재입장하세요.', 6500);
  };
  window.addEventListener('offline', offline, { signal });
  window.addEventListener('online', online, { signal });
  window.addEventListener('beforeunload', guardExit, { signal });
  // beforeunload can be cancelled. pagehide is best effort and cannot wait for an ACK.
  window.addEventListener('pagehide', () => {
    if (!current.finish) sendToFrame(frame, { hangup: true });
  }, { signal });
  window.addEventListener('message', event => {
    if (event.origin !== provider.origin || event.source !== frame.contentWindow || !event.data || typeof event.data !== 'object') return;
    const { action, value, cib, streamIDs } = event.data;
    if (action === 'hungup' && value === true) {
      if (current.finish) current.finish();
      else returnToLobby('통화가 종료되었습니다. 다시 입장할 수 있습니다.');
      return;
    }
    if (current.finish) return;
    if (action === 'joined-room-complete' ||
        (manual && cib === probeId && streamIDs && typeof streamIDs === 'object' && !Array.isArray(streamIDs))) {
      current.ready = true;
      clearTimeout(current.startTimer);
      clearTimeout(current.probeTimer);
      current.progress = '';
    } else if (action === 'hss-connection') {
      if (value === 'closed' || value === 'timeout') {
        current.network = '회의 서버 연결이 불안정합니다. 인터넷을 확인하고 연결 도움에서 재입장하세요.';
      } else if (value === 'connected' || value === 'reconnected') {
        current.network = '';
      }
    } else return;
    if (!navigator.onLine) offline();
    else showStatus();
  }, { signal });
  current.startTimer = setTimeout(() => {
    current.progress = manual
      ? '장치 선택 화면의 응답이 없습니다. 인터넷을 확인하고 연결 도움에서 다시 시도하세요.'
      : '아직 입장을 확인하지 못했습니다. 장치 권한을 확인하세요. 화면이 뜨지 않으면 인터넷을 확인하고 연결 도움에서 다시 시도하세요.';
    showStatus();
  }, 15000);
  if (!navigator.onLine) offline();
  else showStatus();
  checkDevices(current);
}

function requestExit(message, directURL) {
  const current = call;
  if (!current || current.finish) return;
  const address = location.href;
  current.finish = () => {
    if (call !== current) return;
    // A second hash change while waiting must win over the previous destination.
    roomKey = readInvite(location.href);
    returnToLobby(location.href === address ? message : '');
    if (directURL && location.href === address) location.assign(directURL);
  };
  el('call').inert = true;
  el('options').open = false;
  window.removeEventListener('beforeunload', guardExit);
  showStatus();
  current.exitTimer = setTimeout(current.finish, 1200);
  sendToFrame(current.frame, { hangup: true });
}

function returnToLobby(message) {
  entryVersion++;
  if (call) {
    call.controller.abort();
    clearTimeout(call.startTimer);
    clearTimeout(call.probeTimer);
    clearTimeout(call.exitTimer);
    clearTimeout(call.noteTimer);
    call = null;
  }
  el('call').inert = false;
  if (el('share').open) el('share').close();
  el('stage').replaceChildren();
  destination = '';
  el('options').open = false;
  el('call-status').textContent = '';
  renderLobby(message);
  el('enter').focus();
}

el('lookup').addEventListener('submit', event => {
  event.preventDefault();
  const key = readInvite(el('invite-input').value);
  if (!key) {
    el('notice').textContent = '이 케어센터에서 만든 회의 초대 링크를 붙여넣으세요.';
    return;
  }
  entryVersion++;
  roomKey = key;
  history.replaceState(null, '', inviteURL());
  el('invite-input').value = '';
  renderLobby();
  el('enter').focus();
});

el('entry').addEventListener('submit', async event => {
  event.preventDefault();
  if (el('enter').disabled || call) return;
  if (kakao) {
    location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href);
    return;
  }
  const version = ++entryVersion;
  const address = location.href;
  el('enter').disabled = true;
  try {
    roomKey ||= toHex(crypto.getRandomValues(new Uint8Array(16)));
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('carecenter-meet-v1/' + roomKey));
    if (version !== entryVersion || address !== location.href) return;
    const material = toHex(new Uint8Array(digest));
    const config = new URLSearchParams({
      // VDO.Ninja trims room names to 30 characters and shows an English alert.
      // Sending the same first 30 keeps this room shared with older clients.
      room: 'care' + material.slice(0, 26), password: material.slice(32), webcam: '1',
      // Share the viewing budget across all cameras as participants join.
      quality: '2', fps: '15', roombitrate: '12000', totalroombitrate: '1500',
      controlroombitrate: '1', language: 'kr', screensharebutton: '1',
      // Incoming audio-only tiles use the participant's initial, without a player bar.
      showlabels: '', hideheader: '1', mutestatus: '1', style: '6',
      chatbutton: '1', nofileshare: '1', nowebsite: '1', nohangupbutton: '1',
      controlbarspace: '1', hidehome: '1', screensharetype: '1',
      screensharequality: '2160p', screensharefps: '15', screensharecontenthint: 'detail'
    });
    if (el('uhd')?.checked === false) {
      config.set('screensharebitrate', '1000');
    } else {
      config.set('screensharebitrate', '12000');
      config.set('sharperscreen', '1');
      config.set('degrade', 'maintain-resolution');
      config.set('scale', '100');
    }
    // A nonempty value identifies a custom relay pool.
    if (el('relay')?.checked) config.set('relay', '');
    if (el('audio-only').checked) config.set('miconly', '1');
    if (!el('devices').checked) config.set('autostart', '1');
    const label = providerLabel(el('name').value);
    if (label) config.set('label', label);
    destination = provider + '#' + config;
    history.replaceState(null, '', inviteURL());
    const frame = document.createElement('iframe');
    frame.title = '팀원 영상·음성 및 회의 제어';
    frame.allow = 'camera; microphone; autoplay; display-capture; fullscreen; picture-in-picture; speaker-selection; screen-wake-lock';
    frame.referrerPolicy = 'no-referrer';
    frame.src = destination;
    el('lobby').hidden = true;
    el('call').hidden = false;
    watchCall(frame);
    el('stage').replaceChildren(frame);
    el('copy').focus();
  } catch {
    if (version !== entryVersion) return;
    returnToLobby('회의를 열 수 없습니다. 인터넷 연결을 확인하고 최신 브라우저에서 다시 시도하세요.');
  }
});

el('copy').addEventListener('click', async () => {
  const current = call;
  if (!current) return;
  const link = inviteURL();
  try {
    await navigator.clipboard.writeText(link);
    if (current === call && !call.network) notify('초대 링크를 복사했습니다.', 2400);
  } catch {
    if (current !== call || current.finish) return;
    el('share-url').value = link;
    el('share').showModal();
    el('share-url').select();
  }
});
el('options').addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    el('options').open = false;
    el('options').querySelector('summary').focus();
  }
});
el('retry').addEventListener('click', () => {
  el('devices').checked = true;
  el('relay-option')?.removeAttribute('hidden');
  requestExit('같은 회의실에 다시 입장해 연결을 복구하세요.');
});
el('external').addEventListener('click', () => {
  if (destination && window.confirm('현재 통화를 종료하고 브라우저에서 직접 연결하시겠습니까?')) {
    const direct = new URL(destination);
    const options = new URLSearchParams(direct.hash.slice(1));
    options.delete('autostart');
    options.delete('nohangupbutton');
    direct.hash = options;
    requestExit('통화를 종료했습니다.', direct.href);
  }
});
el('leave').addEventListener('click', () => {
  if (!call?.finish && window.confirm('회의에서 나가시겠습니까?')) requestExit('회의에서 나왔습니다.');
});
window.addEventListener('hashchange', () => {
  if (call) {
    if (call.finish || location.href === inviteURL()) return;
    if (window.confirm('현재 회의에서 나가고 변경된 링크를 여시겠습니까?')) requestExit('');
    else history.replaceState(null, '', inviteURL());
    return;
  }
  roomKey = readInvite(location.href);
  returnToLobby('');
});
window.addEventListener('pageshow', event => {
  if (!event.persisted) return;
  roomKey = readInvite(location.href);
  returnToLobby('장치를 확인한 뒤 다시 입장하세요.');
});
roomKey = readInvite(location.href);
renderLobby();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});

const installButton = el('install');
if (installButton) {
  let installPrompt;
  const standalone = window.matchMedia('(display-mode: standalone)');
  const refreshInstall = () => {
    const mac = /Mac/.test(navigator.platform) && navigator.maxTouchPoints < 2;
    installButton.hidden = standalone.matches || (!mac && !installPrompt);
    installButton.textContent = mac ? 'Dock에 추가' : '앱 설치';
  };
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
    refreshInstall();
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    installButton.hidden = true;
  });
  installButton.addEventListener('click', async () => {
    if (!installPrompt) {
      el('install-help').showModal();
      return;
    }
    const prompt = installPrompt;
    installPrompt = null;
    await prompt.prompt();
    if ((await prompt.userChoice).outcome === 'accepted') installButton.hidden = true;
    else refreshInstall();
  });
  standalone.addEventListener('change', refreshInstall);
  refreshInstall();
}
