'use strict';

const el = id => document.getElementById(id);
const home = new URL('./', location.href);
const keyPattern = /^[a-f0-9]{32}$/;
const provider = 'https://vdo.ninja/';
let roomKey = '';
let destination = '';
let statusTimer;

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

function inviteURL() {
  const url = new URL(home);
  url.hash = 'r=' + roomKey;
  return url.href;
}

function renderLobby(message = '') {
  const invalid = Boolean(location.hash && !roomKey);
  el('call').hidden = true;
  el('lobby').hidden = false;
  el('enter').disabled = invalid;
  el('enter').textContent = roomKey ? '회의에 입장' : '새 회의 만들고 입장';
  el('invited').hidden = !roomKey;
  el('fresh').hidden = !roomKey && !invalid;
  el('manual').hidden = Boolean(roomKey);
  el('notice').textContent = invalid ? '초대 링크가 올바르지 않습니다. 받은 링크를 다시 확인하세요.' : message;
}

function returnToLobby(message) {
  el('stage').replaceChildren();
  destination = '';
  el('options').open = false;
  el('call-status').textContent = '';
  el('devices').checked = true;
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
  roomKey = key;
  history.replaceState(null, '', inviteURL());
  el('invite-input').value = '';
  renderLobby();
  el('enter').focus();
});

el('entry').addEventListener('submit', async event => {
  event.preventDefault();
  if (el('enter').disabled) return;
  el('enter').disabled = true;
  try {
    roomKey ||= toHex(crypto.getRandomValues(new Uint8Array(16)));
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('carecenter-meet-v1/' + roomKey));
    const material = toHex(new Uint8Array(digest));
    const config = new URLSearchParams({
      room: 'care' + material.slice(0, 32), password: material.slice(32), webcam: '1',
      // Share the viewing budget across all cameras as participants join.
      quality: '2', fps: '15', roombitrate: '12000', totalroombitrate: '1500',
      controlroombitrate: '1', language: 'kr', screensharebutton: '1',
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
    const label = el('name').value.trim();
    if (label) config.set('label', label);
    destination = provider + '#' + config;
    history.replaceState(null, '', inviteURL());
    const frame = document.createElement('iframe');
    frame.title = '팀원 영상·음성 및 회의 제어';
    frame.allow = 'camera; microphone; autoplay; display-capture; fullscreen; picture-in-picture; speaker-selection';
    frame.referrerPolicy = 'no-referrer';
    frame.src = destination;
    el('lobby').hidden = true;
    el('call').hidden = false;
    el('stage').replaceChildren(frame);
    el('copy').focus();
  } catch {
    renderLobby('회의를 열 수 없습니다. 인터넷 연결을 확인하고 최신 브라우저에서 다시 시도하세요.');
  }
});

window.addEventListener('offline', () => {
  clearTimeout(statusTimer);
  el('call-status').textContent = '인터넷 연결이 끊겼습니다.';
});
window.addEventListener('online', () => {
  el('call-status').textContent = '인터넷에 연결되었습니다. 통화가 복구되지 않으면 연결 도움을 열어주세요.';
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => { el('call-status').textContent = ''; }, 6500);
});

el('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(inviteURL());
    el('call-status').textContent = '초대 링크를 복사했습니다.';
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => { el('call-status').textContent = ''; }, 2400);
  } catch {
    el('share-url').value = inviteURL();
    el('share').showModal();
    el('share-url').select();
  }
});
el('retry').addEventListener('click', () => {
  el('relay-option')?.removeAttribute('hidden');
  returnToLobby('같은 회의실에 다시 입장해 연결을 복구하세요.');
});
el('external').addEventListener('click', () => {
  if (destination) {
    const direct = new URL(destination);
    const options = new URLSearchParams(direct.hash.slice(1));
    options.delete('autostart');
    options.delete('nohangupbutton');
    direct.hash = options;
    location.assign(direct.href);
  }
});
el('leave').addEventListener('click', () => returnToLobby('회의에서 나왔습니다.'));
window.addEventListener('hashchange', () => {
  roomKey = readInvite(location.href);
  returnToLobby('');
});
window.addEventListener('pageshow', event => {
  if (event.persisted) returnToLobby('장치를 확인한 뒤 다시 입장하세요.');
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
