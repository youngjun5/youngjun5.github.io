import { createBalancePanel } from './wb-panel.js'
import { parseRoom } from './room.js'
import {
  catalog,
  glyph,
  make,
  light,
  setup,
  validate,
  aim,
  clamp,
  supply,
  beamAt,
  mounts,
} from './model.js?v=wb1'
import { createPlan, escapeHtml as esc } from './plan.js'
const $ = (id) => document.getElementById(id)
const storageKey = 'care-lighting-project-v1'
const initial = setup()
let project = { version: 1, active: initial.id, setups: [initial] },
  loadWarning = ''
try {
  const data = localStorage.getItem(storageKey)
  if (data) project = validate(JSON.parse(data))
} catch {
  loadWarning = '기존 파일을 읽지 못했습니다. 예제 셋업을 열었습니다.'
}
const scene = () => project.setups.find((s) => s.id === project.active)
let selected = (scene().items.find(light) || scene().items[0])?.id
const item = () => scene().items.find((o) => o.id === selected)
let stage,
  stageError = '',
  mode = 'camera',
  tool = 'move',
  timer,
  frameRequest
const undo = [],
  redo = []
const icon = (k) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  glyph[catalog[k][3]] +
  '</svg>'
function toast(msg) {
  clearTimeout(timer)
  $('toast').textContent = msg
  $('toast').hidden = false
  timer = setTimeout(() => ($('toast').hidden = true), 3200)
}
function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(project))
    $('saved').textContent = '이 기기에 저장됨'
  } catch {
    $('saved').textContent = '저장 공간 부족'
    toast('기기에 저장할 수 없습니다. 프로젝트 파일을 내려받으세요.')
  }
}
function checkpoint() {
  const state = JSON.stringify(project)
  if (undo.at(-1) !== state) {
    undo.push(state)
    if (undo.length > 55) undo.shift()
  }
  redo.length = 0
  historyButtons()
}
function historyButtons() {
  $('historyUndo').disabled = !undo.length
  $('historyRedo').disabled = !redo.length
}
function restore(from, to) {
  if (!from.length) return
  to.push(JSON.stringify(project))
  project = JSON.parse(from.pop())
  if (!item()) selected = scene().items[0]?.id
  save()
  render()
  historyButtons()
}
function toggleButtons(id, key, value) {
  $(id)
    .querySelectorAll('button')
    .forEach((b) => {
      const on = b.dataset[key] === value
      b.classList.toggle('active', on)
      b.setAttribute('aria-pressed', on)
    })
}
function changeTool(t) {
  tool = t
  plan.tool(t)
  toggleButtons('tools', 'tool', t)
  if (t !== 'move') toast('평면도에서 시작점부터 끝점까지 끌어 주세요.')
}
function select(id) {
  selected = id
  plan.render(scene(), id)
  list()
  inspector()
}
function add(kind, props = {}) {
  if (scene().items.length >= 200) {
    toast('셋업당 200개까지 배치할 수 있습니다.')
    return
  }
  checkpoint()
  const n = scene().items.filter((o) => o.kind === kind).length
  const o = make(kind, {
    name: catalog[kind][0] + ' ' + (n + 1),
    x: Math.min(1 + n * 0.2, scene().width / 2),
    z: Math.min(1, scene().depth / 2),
    ...props,
  })
  if (kind === 'person' && props.yaw === undefined) o.yaw = 180
  const target = scene().items.find((i) => i.kind === 'person')
  if (target && props.yaw === undefined && (light(o) || o.kind === 'camera'))
    aim(o, { ...target, h: target.h + 1.55 })
  scene().items.push(o)
  selected = o.id
  if (kind === 'camera') scene().activeCamera = o.id
  changeTool('move')
  save()
  render()
}
function duplicate() {
  const o = item()
  if (!o) return
  add(o.kind, {
    ...structuredClone(o),
    id: crypto.randomUUID(),
    name: o.name + ' 복사',
    x: clamp(o.x + 0.28, -scene().width / 2, scene().width / 2),
    z: clamp(o.z + 0.28, -scene().depth / 2, scene().depth / 2),
  })
}
function remove() {
  if (!item()) return
  checkpoint()
  const s = scene()
  s.items = s.items.filter((o) => o.id !== selected)
  for (const o of s.items) if (o.source === selected) delete o.source
  if (s.activeCamera === selected) s.activeCamera = s.items.find((o) => o.kind === 'camera')?.id || null
  selected = s.items[0]?.id
  save()
  render()
}
const wbPanel = createBalancePanel({
  scene,
  commit(fn) {
    checkpoint()
    fn()
    save()
    render()
  },
  refresh() {
    cameraInfo()
    updateStage()
  },
  example() {
    newSetup(setup('wb'))
  },
  download: file,
  notify: toast,
})
function updateStage() {
  if (!stage || frameRequest) return
  frameRequest = requestAnimationFrame(() => {
    frameRequest = 0
    stage.update(scene())
  })
}
const plan = createPlan($('plan'), {
  select,
  add,
  start: checkpoint,
  zoom: (n) => ($('fit').textContent = n + '%'),
  move() {
    plan.render(scene(), selected)
    inspector()
    updateStage()
  },
  end: save,
})
function cameraInfo() {
  const s = scene(),
    cams = s.items.filter((o) => o.kind === 'camera'),
    active = cams.find((o) => o.id === s.activeCamera) || cams[0]
  $('cameras').replaceChildren(...cams.map((o) => new Option(o.name, o.id)))
  if (active) $('cameras').value = active.id
  $('cameras').hidden = mode === 'orbit' || !cams.length
  $('feed').textContent = mode === 'orbit' ? '3D SET' : active?.wb?.held ? 'CAMERA · WB 고정' : 'CAMERA'
  $('lens').textContent =
    mode === 'orbit' ? '드래그 회전 · 휠 확대' : active ? active.lens + ' mm  /  16:9' : ''
  document.querySelector('.marks').hidden = mode === 'orbit' || !active
  const msg =
    stageError ||
    (!stage
      ? '3D 세트를 불러오는 중…'
      : !active && mode === 'camera'
        ? '장비 추가에서 카메라를 배치해 주세요.'
        : '')
  $('stageMessage').hidden = !msg
  $('stageMessage').textContent = msg
  wbPanel.controls(stageError || (!stage ? '3D 세트를 불러오는 중…' : ''))
}
function list() {
  const s = scene()
  $('list').innerHTML =
    s.items
      .map(
        (o) =>
          '<button class="row" data-id="' +
          esc(o.id) +
          '" aria-pressed="' +
          (selected === o.id) +
          '"><span style="color:' +
          catalog[o.kind][2] +
          '">' +
          icon(o.kind) +
          '</span><span>' +
          esc(o.name) +
          '</span><span class="type">' +
          (light(o) && !o.on ? '꺼짐 · ' : '') +
          catalog[o.kind][0] +
          '</span></button>',
      )
      .join('') || '<p class="hint">장비 추가에서 첫 항목을 선택하세요.</p>'
  $('count').textContent = String(s.items.length).padStart(2, '0')
}
function inspector() {
  const o = item(),
    s = scene()
  $('duplicate').disabled = $('remove').disabled = !o
  if (!o) {
    $('inspector').innerHTML = '<p class="hint">평면도나 목록에서 항목을 선택하세요.</p>'
    return
  }
  function field(key, label, min, max, step = 1, range = false) {
    const value = +(o[key] ?? 0).toFixed(2)
    return (
      '<label class="field"><span>' +
      label +
      (range ? '<output>' + value + '</output>' : '') +
      '</span><input type="' +
      (range ? 'range' : 'number') +
      '" data-key="' +
      key +
      '" min="' +
      min +
      '" max="' +
      max +
      '" step="' +
      step +
      '" value="' +
      value +
      '"></label>'
    )
  }
  let controls = ''
  if (light(o))
    controls +=
      field('power', '밝기 (%)', 0, 100, 1, true) +
      field('kelvin', '색온도 (K)', 2000, 10000, 50, true) +
      field('beam', '빔 각도 (°)', 5, 145, 1, true)
  if (o.kind === 'camera') controls += field('lens', '초점거리 (mm)', 14, 200, 1, true)
  controls +=
    field('x', '좌우 X (m)', -s.width / 2, s.width / 2, 0.01) +
    field('z', '앞뒤 Z (m)', -s.depth / 2, s.depth / 2, 0.01)
  if (!['measure', 'note'].includes(o.kind))
    controls += field('h', o.kind === 'person' ? '바닥 높이 (m)' : '설치 높이 (m)', 0, 12, 0.01)
  controls += field('yaw', '수평 회전 (°)', -180, 180, 0.1)
  if (light(o) || o.kind === 'camera') controls += field('tilt', '상하 기울기 (°)', -89, 89, 0.1)
  if (light(o))
    controls +=
      '<label class="field">컬러 젤<input type="color" data-key="gel" value="' +
      o.gel +
      '"></label>' +
      field('watts', '정격 전력 (W)', 0, 50000, 1)
  if ('width' in o) controls += field('width', '길이 (m)', 0.08, 30, 0.01)
  if (light(o)) {
    const sources = s.items.filter(supply)
    controls += field('lux1m', '100% 중심 조도 (lx @ 1m)', 0, 1000000, 1)
    controls +=
      '<label class="field">연결 전원<select data-key="source"><option value="">연결 안 함</option>' +
      sources
        .map(
          (i) =>
            '<option value="' +
            esc(i.id) +
            '" ' +
            (o.source === i.id ? 'selected' : '') +
            '>' +
            esc(i.name) +
            '</option>',
        )
        .join('') +
      '</select></label>'
  }
  let readout = ''
  if (o.kind === 'camera')
    controls +=
      '<label class="field">카메라 지지대<select data-key="mount">' +
      Object.entries(mounts)
        .map(
          ([k, v]) =>
            '<option value="' +
            k +
            '" ' +
            ((o.mount || 'tripod') === k ? 'selected' : '') +
            '>' +
            v +
            '</option>',
        )
        .join('') +
      '</select></label>'
  if (['person', 'camera'].includes(o.kind)) {
    const marks = o.marks || []
    readout =
      '<div class="rowActions"><span class="hint">동선 마크 </span>' +
      marks
        .map(
          (m, i) =>
            '<button data-mark="' +
            i +
            '" title="저장한 위치로 이동">' +
            String.fromCharCode(65 + i) +
            '로 이동</button>',
        )
        .join(' ') +
      ' <button data-mark="add" ' +
      (marks.length >= 3 ? 'disabled' : '') +
      '>현재 위치 기록</button>' +
      (marks.length ? ' <button data-mark="pop">마지막 마크 삭제</button>' : '') +
      '</div>'
  }
  if (o.kind === 'meter') {
    const lights = s.items.filter((i) => light(i) && i.on)
    const uncalibrated = lights.filter((i) => !i.lux1m && beamAt(i, o) > 0).length
    const lux = lights.reduce((sum, i) => sum + beamAt(i, o) * (i.lux1m || 0), 0)
    readout =
      '<p class="hint">직사광 추정 ' +
      Math.round(lux).toLocaleString() +
      ' lx' +
      (uncalibrated ? ' · 기준 조도 미입력 ' + uncalibrated + '등 제외' : '') +
      '<br>각 조명에 1 m 중심 조도를 입력하세요. 차폐물과 반사광은 계산에서 제외됩니다.</p>'
  }
  if (supply(o)) {
    const loads = s.items.filter((i) => light(i) && i.source === o.id)
    readout =
      '<p class="hint">연결된 조명 ' +
      loads.length +
      '등 · 정격 합계 ' +
      loads.reduce((n, i) => n + i.watts, 0) +
      ' W</p>'
  }
  if (o.height) controls += field('height', '물체 높이 (m)', 0.05, 15, 0.01)
  $('inspector').innerHTML =
    '<div class="itemHead"><span class="itemIcon" style="color:' +
    catalog[o.kind][2] +
    '">' +
    icon(o.kind) +
    '</span><input type="text" data-key="name" aria-label="항목 이름" maxlength="80" value="' +
    esc(o.name) +
    '">' +
    (light(o)
      ? '<label><input type="checkbox" data-key="on" ' + (o.on ? 'checked' : '') + '> 점등</label>'
      : '') +
    '</div><div class="fields">' +
    controls +
    '</div>' +
    readout +
    ((light(o) || o.kind === 'camera') && s.items.some((i) => i.kind === 'person')
      ? '<div class="rowActions"><button id="aim">가장 가까운 인물 향하기</button></div>'
      : '')
}
function render() {
  $('setups').replaceChildren(...project.setups.map((s) => new Option(s.name, s.id)))
  $('setups').value = project.active
  $('roomSize').textContent = scene().width + ' × ' + scene().depth + ' m'
  plan.render(scene(), selected)
  cameraInfo()
  list()
  inspector()
  updateStage()
}
function changeProperty(el, live = false) {
  const o = item(),
    key = el.dataset.key
  if (!o || !key) return
  let value = el.value
  if (el.type === 'checkbox') value = el.checked
  else if (['range', 'number'].includes(el.type)) {
    if (!value.trim() || !Number.isFinite(Number(value))) {
      el.value = o[key]
      return
    }
    value = clamp(Number(value), Number(el.min), Number(el.max))
    el.value = value
  } else if (key === 'name') {
    value = value.trim() || catalog[o.kind][0]
    el.value = value
  }
  if (o[key] === value) return
  if (!live || el.dataset.sliding !== 'yes') {
    checkpoint()
    if (live) el.dataset.sliding = 'yes'
  }
  o[key] = value
  const output = el.closest('label')?.querySelector('output')
  if (output) output.value = value
  plan.render(scene(), selected)
  list()
  cameraInfo()
  updateStage()
  save()
}
$('inspector').oninput = (e) => {
  if (['range', 'color'].includes(e.target.type)) changeProperty(e.target, true)
}
$('inspector').onchange = (e) => {
  changeProperty(e.target)
  delete e.target.dataset.sliding
}
$('inspector').onclick = (e) => {
  const mark = e.target.dataset.mark
  if (mark !== undefined && item()) {
    const o = item()
    checkpoint()
    o.marks ??= []
    if (mark === 'add' && o.marks.length < 3)
      o.marks.push({ x: o.x, z: o.z, h: o.h, yaw: o.yaw, tilt: o.tilt || 0 })
    else if (mark === 'pop') o.marks.pop()
    else if (o.marks[Number(mark)]) {
      const m = o.marks[Number(mark)]
      Object.assign(o, {
        x: clamp(m.x, -scene().width / 2, scene().width / 2),
        z: clamp(m.z, -scene().depth / 2, scene().depth / 2),
        h: m.h,
        yaw: m.yaw,
      })
      if (o.kind === 'camera') o.tilt = m.tilt
    }
    save()
    render()
    return
  }
  if (e.target.id !== 'aim') return
  const o = item(),
    nearest = scene()
      .items.filter((i) => i.kind === 'person')
      .sort((a, b) => Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z))[0]
  if (nearest) {
    checkpoint()
    aim(o, { ...nearest, h: nearest.h + 1.55 })
    save()
    render()
  }
}
$('list').onclick = (e) => {
  const id = e.target.closest('[data-id]')?.dataset.id
  if (id) select(id)
}
$('duplicate').onclick = duplicate
$('remove').onclick = remove
$('historyUndo').onclick = () => restore(undo, redo)
$('historyRedo').onclick = () => restore(redo, undo)
$('plus').onclick = () => plan.zoom(1.2)
$('minus').onclick = () => plan.zoom(1 / 1.2)
$('fit').onclick = () => plan.reset()
$('tools').onclick = (e) => {
  if (e.target.dataset.tool) changeTool(e.target.dataset.tool)
}
$('modes').onclick = (e) => {
  if (!e.target.dataset.mode) return
  mode = e.target.dataset.mode
  toggleButtons('modes', 'mode', mode)
  stage?.setMode(mode)
  cameraInfo()
}
$('setups').onchange = (e) => {
  project.active = e.target.value
  selected = scene().items[0]?.id
  changeTool('move')
  plan.reset()
  save()
  render()
}
$('cameras').onchange = (e) => {
  checkpoint()
  scene().activeCamera = e.target.value
  save()
  render()
}
function dialog(title, html) {
  $('dialogTitle').textContent = title
  $('dialogBody').innerHTML = html
  if (!$('dialog').open) $('dialog').showModal()
}
const close = () => $('dialog').close()
$('close').onclick = close
$('dialog').onclick = (e) => {
  if (e.target === $('dialog')) {
    const r = $('dialog').getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close()
  }
}
let teamGear = []
function equipmentType(g) {
  if (g.cat === 'Camera') return 'camera'
  if (g.cat !== 'Light') return null
  const name = g.name
  if (/반사판/.test(name)) return 'bounce'
  if (/디퓨저|커튼/.test(name)) return 'diffusion'
  if (/튜브/.test(name)) return 'tube'
  if (/소형 조명|방송용/.test(name)) return 'panel'
  if (/소프트박스/.test(name)) return null
  return 'spot'
}
fetch('../gear/gear_data.json')
  .then((r) => (r.ok ? r.json() : []))
  .then((rows) => {
    teamGear = rows
      .map((g) => ({ kind: equipmentType(g), name: g.name.replace(/\s+/g, ' ') }))
      .filter((g) => g.kind)
  })
  .catch(() => {})
$('add').onclick = () => {
  const groups = [...new Set(Object.values(catalog).map((v) => v[1]))]
  const team = teamGear.length
    ? '<section><h3>케어센터 보유 장비</h3><div class="dialogRow"><select id="teamGear" aria-label="케어센터 보유 장비">' +
      teamGear.map((g, i) => '<option value="' + i + '">' + esc(g.name) + '</option>').join('') +
      '</select><button data-action="teamAdd">배치</button></div></section>'
    : ''
  dialog(
    '장비 추가',
    team +
      groups
        .map(
          (group) =>
            '<section><h3>' +
            group +
            '</h3><div class="library">' +
            Object.entries(catalog)
              .filter(([, v]) => v[1] === group)
              .map(
                ([k, v]) =>
                  '<button data-add="' +
                  k +
                  '"><span style="color:' +
                  v[2] +
                  '">' +
                  icon(k) +
                  '</span>' +
                  v[0] +
                  '</button>',
              )
              .join('') +
            '</div></section>',
        )
        .join(''),
  )
}
$('manage').onclick = () => {
  const s = scene()
  dialog(
    '셋업 관리',
    '<h3>현재 셋업</h3><div class="dialogRow"><input id="setupName" type="text" aria-label="셋업 이름" maxlength="80" value="' +
      esc(s.name) +
      '"></div><div class="dialogRow"><label>가로 (m)<input id="roomW" type="number" min="2" max="30" step=".1" value="' +
      s.width +
      '"></label><label>세로 (m)<input id="roomD" type="number" min="2" max="30" step=".1" value="' +
      s.depth +
      '"></label><button data-action="apply">적용</button></div><h3>공간 스캔 (OBJ)</h3><div class="dialogRow"><select id="objUnit" aria-label="OBJ 단위"><option value="1">미터</option><option value=".01">센티미터</option><option value=".001">밀리미터</option></select><select id="objUp" aria-label="위쪽 축"><option value="y">Y 위쪽</option><option value="z">Z 위쪽</option></select><button data-action="objOpen">OBJ 가져오기</button></div>' +
      (s.room
        ? '<div class="dialogRow"><span class="hint">' +
          esc(s.room.name) +
          '</span><button data-action="objRemove">공간 모델 제거</button></div>'
        : '') +
      '<h3>셋업 추가</h3><div class="dialogRow"><button data-preset="interview">3점 인터뷰</button><button data-preset="split">사이드 라이트</button><button data-preset="empty">빈 세트</button></div><div class="dialogRow"><button data-action="cloneSetup">현재 셋업 복제</button><button data-action="deleteSetup" ' +
      (project.setups.length === 1 ? 'disabled' : '') +
      '>셋업 삭제</button></div>',
  )
}
$('files').onclick = () =>
  dialog(
    '프로젝트 파일',
    '<p class="hint">이 브라우저에 모든 셋업을 자동 저장합니다. 파일로 내려받아 다른 기기에서 이어갈 수 있습니다.</p><button data-action="download">전체 프로젝트 저장 (.json)</button><button data-action="open">프로젝트 파일 불러오기</button>',
  )
$('export').onclick = () =>
  dialog(
    '내보내기',
    '<button data-action="sheet">배치도 + 현재 모니터 PNG</button><button data-action="still">현재 모니터 PNG</button><button data-action="compare">여러 셋업 비교 시트 PNG</button><button data-action="print">배치도와 장비 목록 인쇄 / PDF</button><button data-action="gear">장비 · 전력 목록 CSV</button>',
  )
$('help').onclick = () =>
  dialog(
    '사용법 · 모델 정보',
    '<p class="hint">평면도에서 장비를 끌어 옮기고 연두색 손잡이로 방향을 돌리세요. 선택 항목에서 높이와 회전을 조절하세요. 벽과 거리는 도면 위에서 시작점부터 끝점까지 끌어 그립니다. 빈 곳을 끌어 이동하고 휠로 확대합니다.</p><p class="hint">카메라 프레임은 선택한 카메라의 풀프레임 환산 렌즈를 사용합니다. 3D 세트에서는 드래그로 회전하고 두 손가락으로 확대할 수 있습니다. 조명 밝기는 상대값이며 광량과 그림자는 현장 조명의 근사치입니다. 점등된 앞쪽 다섯 광원에 실시간 그림자를 적용합니다. 반사판은 앞면으로 받은 빛을 반사하며 디퓨전은 조명의 중심 빔이 통과할 때 광량을 줄이고 빔을 넓힙니다.</p><p class="hint">⌘/Ctrl Z 실행 취소 · ⇧⌘/Ctrl Z 다시 실행 · ⌘/Ctrl D 복제 · 방향키 이동 · Delete 삭제 · V 이동 · W 벽 · M 거리</p><p class="hint">인물 얼굴은 Lee Perry-Smith의 Infinite 3D Head Scan을 사용했습니다. <a href="https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf/LeePerrySmith">모델 출처</a> · <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a> · <a href="./vendor/three-LICENSE.txt">Three.js 라이선스</a></p>',
  )
function file(blob, name) {
  const url = URL.createObjectURL(blob),
    a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
function drawMonitor(s) {
  if (!stage) throw Error('3D 모니터가 준비된 후 내보낼 수 있습니다.')
  if (mode === 'camera' && !s.items.some((o) => o.kind === 'camera'))
    throw Error(s.name + ' 셋업에 카메라를 추가하거나 3D 세트로 전환해 주세요.')
  stage.update(s)
  stage.draw()
}
async function drawPlan(ctx, s, x, y, w, h) {
  plan.render(s, null)
  const svg = $('plan').cloneNode(true)
  const sw = s.width * 65 + 40,
    sd = s.depth * 65 + 65
  svg.setAttribute('viewBox', [-sw / 2, -sd / 2, sw, sd].join(' '))
  svg.setAttribute('width', w)
  svg.setAttribute('height', h)
  const img = new Image(),
    url = URL.createObjectURL(
      new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }),
    )
  try {
    img.src = url
    await img.decode()
    ctx.drawImage(img, x, y, w, h)
  } finally {
    URL.revokeObjectURL(url)
  }
}
async function png(which, scenes = [scene()]) {
  const c = document.createElement('canvas'),
    ctx = c.getContext('2d'),
    w = 1000,
    h = 563,
    still = which === 'still'
  c.width = still ? w : 2 * w
  c.height = still ? h : (h + 72) * scenes.length
  ctx.fillStyle = '#171d20'
  ctx.fillRect(0, 0, c.width, c.height)
  try {
    for (const [index, s] of scenes.entries()) {
      drawMonitor(s)
      const y = (h + 72) * index
      ctx.drawImage($('screen'), still ? 0 : w, still ? 0 : y + 72, w, h)
      if (still) break
      await drawPlan(ctx, s, 0, y + 72, w, h)
      ctx.fillStyle = '#dce8da'
      ctx.font = 'bold 27px sans-serif'
      ctx.fillText(s.name, 24, y + 46)
      const cam =
        s.items.find((o) => o.id === s.activeCamera && o.kind === 'camera') ||
        s.items.find((o) => o.kind === 'camera')
      ctx.font = '21px sans-serif'
      ctx.fillText(mode === 'orbit' ? '3D 세트' : cam.name + ' · ' + cam.lens + ' mm', w + 24, y + 46)
    }
  } finally {
    plan.render(scene(), selected)
    stage?.update(scene())
  }
  const blob = await new Promise((resolve) => c.toBlob(resolve))
  if (!blob) throw Error('이미지를 저장하지 못했습니다.')
  file(blob, (scenes.length > 1 ? '셋업 비교' : scene().name) + '-' + which + '.png')
}
function newSetup(s) {
  if (project.setups.length >= 100) {
    toast('프로젝트당 셋업 100개까지 저장할 수 있습니다.')
    return
  }
  checkpoint()
  project.setups.push(s)
  project.active = s.id
  selected = (s.items.find(light) || s.items[0])?.id
  changeTool('move')
  plan.reset()
  save()
  render()
  close()
}
$('obj').onchange = async (e) => {
  const f = e.target.files[0]
  e.target.value = ''
  if (!f) return
  try {
    if (f.size > 6000000) throw Error('6 MB 이하의 OBJ를 선택해 주세요.')
    const room = parseRoom(await f.text(), f.name, +$('objUnit').value, $('objUp').value)
    checkpoint()
    const s = scene()
    s.room = room
    s.width = Math.max(s.width, Math.ceil(room.width))
    s.depth = Math.max(s.depth, Math.ceil(room.depth))
    save()
    render()
    close()
    toast('공간 모델을 배치했습니다.')
  } catch (err) {
    toast(err.message)
  }
}
let imported
$('upload').onchange = async (e) => {
  const f = e.target.files[0]
  e.target.value = ''
  if (!f) return
  try {
    if (f.size > 4000000) throw Error('4 MB 이하의 프로젝트 파일을 선택해 주세요.')
    imported = validate(JSON.parse(await f.text()))
    dialog(
      '프로젝트 열기',
      '<p class="hint">현재 프로젝트를 파일에 담긴 ' +
        imported.setups.length +
        '개 셋업으로 교체합니다. 실행 취소로 되돌릴 수 있습니다.</p><button data-action="import">프로젝트 열기</button>',
    )
  } catch (e) {
    toast(e instanceof SyntaxError ? 'JSON 파일을 확인해 주세요.' : e.message)
  }
}
$('dialogBody').onclick = async (e) => {
  const b = e.target.closest('button')
  if (!b) return
  if (b.dataset.add) {
    close()
    if (['wall', 'measure'].includes(b.dataset.add)) changeTool(b.dataset.add)
    else add(b.dataset.add)
    return
  }
  if (b.dataset.preset) {
    newSetup(setup(b.dataset.preset))
    return
  }
  const a = b.dataset.action,
    s = scene()
  if (a === 'teamAdd') {
    const g = teamGear[+$('teamGear').value]
    const watts = g.name.match(/(\d+)\s*W/i)
    const props = light(g) ? { watts: watts ? Number(watts[1]) : 0 } : {}
    close()
    add(g.kind, { ...props, name: g.name })
    return
  }
  try {
    if (a === 'objOpen') {
      $('obj').click()
      return
    }
    if (a === 'objRemove') {
      checkpoint()
      delete s.room
    } else if (a === 'apply') {
      if (![$('roomW'), $('roomD')].every((i) => i.value && i.reportValidity())) return
      checkpoint()
      s.name = $('setupName').value.trim() || s.name
      s.width = +$('roomW').value
      s.depth = +$('roomD').value
      for (const o of s.items) {
        o.x = clamp(o.x, -s.width / 2, s.width / 2)
        o.z = clamp(o.z, -s.depth / 2, s.depth / 2)
      }
    } else if (a === 'cloneSetup') {
      newSetup({ ...structuredClone(s), id: crypto.randomUUID(), name: s.name + ' 복사' })
      return
    } else if (a === 'deleteSetup') {
      dialog(
        '셋업 삭제',
        '<p class="hint">' +
          esc(s.name) +
          ' 셋업을 삭제할까요?</p><button data-action="confirmDelete">삭제</button>',
      )
      return
    } else if (a === 'confirmDelete' && project.setups.length > 1) {
      checkpoint()
      project.setups = project.setups.filter((i) => i !== s)
      project.active = project.setups[0].id
      selected = scene().items[0]?.id
    } else if (a === 'download') {
      file(new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' }), 'Care-Lighting.json')
      close()
      return
    } else if (a === 'open') {
      $('upload').click()
      return
    } else if (a === 'import' && imported) {
      checkpoint()
      project = imported
      imported = null
      selected = scene().items[0]?.id
    } else if (a === 'compare') {
      dialog(
        '비교할 셋업 선택',
        '<p class="hint">한 시트에 최대 4개 셋업의 평면도와 현재 모니터 시점을 담습니다.</p>' +
          project.setups
            .map(
              (set, i) =>
                '<label><input type="checkbox" name="compare" value="' +
                i +
                '" ' +
                (i < 4 ? 'checked' : '') +
                '> ' +
                esc(set.name) +
                '</label>',
            )
            .join('') +
          '<button data-action="compareSave">비교 시트 저장</button>',
      )
      return
    } else if (a === 'compareSave') {
      const scenes = [...document.querySelectorAll('input[name=compare]:checked')].map(
        (el) => project.setups[+el.value],
      )
      if (!scenes.length || scenes.length > 4) throw Error('셋업 1~4개를 선택해 주세요.')
      close()
      await png('sheet', scenes)
      return
    } else if (a === 'sheet' || a === 'still') {
      close()
      await png(a)
      return
    } else if (a === 'print') {
      close()
      stage?.draw()
      window.print()
      return
    } else if (a === 'gear') {
      const cell = (v) =>
        '"' +
        String(v)
          .replace(/^[=+@-]/, "'$&")
          .replace(/"/g, '""') +
        '"'
      const rows = [
        ['셋업', '이름', '장비', '정격 전력 W', '점등'],
        ...s.items.map((o) => [
          s.name,
          o.name,
          catalog[o.kind][0],
          o.watts ?? '',
          light(o) ? (o.on ? '켜짐' : '꺼짐') : '',
        ]),
      ]
      file(
        new Blob(['\uFEFF' + rows.map((row) => row.map(cell).join(',')).join('\r\n')], {
          type: 'text/csv;charset=utf-8',
        }),
        s.name + '-장비.csv',
      )
      close()
      return
    } else return
    save()
    render()
    close()
  } catch (err) {
    toast(err.message)
  }
}
window.addEventListener('keydown', (e) => {
  if ($('dialog').open || e.target.closest('input,select,textarea,[contenteditable=true]')) return
  const mod = e.ctrlKey || e.metaKey,
    k = e.key.toLowerCase()
  if (mod && k === 'z') {
    e.preventDefault()
    e.shiftKey ? restore(redo, undo) : restore(undo, redo)
  } else if (mod && k === 'd') {
    e.preventDefault()
    duplicate()
  } else if (mod && k === 's') {
    e.preventDefault()
    $('files').click()
  } else if (k === 'delete' || k === 'backspace') {
    e.preventDefault()
    remove()
  } else if (['v', 'w', 'm', 'escape'].includes(k)) changeTool({ w: 'wall', m: 'measure' }[k] || 'move')
  else if (k.startsWith('arrow') && item()) {
    e.preventDefault()
    checkpoint()
    const delta = e.shiftKey ? 0.5 : 0.05,
      o = item()
    o.x = clamp(
      o.x + ({ arrowleft: -delta, arrowright: delta }[k] || 0),
      -scene().width / 2,
      scene().width / 2,
    )
    o.z = clamp(o.z + ({ arrowup: -delta, arrowdown: delta }[k] || 0), -scene().depth / 2, scene().depth / 2)
    save()
    render()
  }
})
historyButtons()
render()
if (loadWarning) toast(loadWarning)
try {
  const { createStage } = await import('./stage.js?v=wb1')
  stage = await createStage($('screen'), wbPanel)
  stage.setMode(mode)
  stage.update(scene())
  cameraInfo()
} catch (err) {
  console.error(err)
  stageError = '3D 미리보기에는 WebGL 2가 필요합니다. 브라우저의 그래픽 가속을 확인해 주세요.'
  cameraInfo()
}
