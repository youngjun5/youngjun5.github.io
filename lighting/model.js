import { validRoom } from './room.js'
export const catalog = {
  soft: ['소프트박스', '조명', '#f5bd72', 'soft'],
  spot: ['스포트라이트', '조명', '#fac66b', 'spot'],
  tube: ['튜브 라이트', '조명', '#a99bff', 'tube'],
  panel: ['LED 패널', '조명', '#94d8ff', 'panel'],
  person: ['인물', '피사체', '#dba59b', 'person'],
  camera: ['카메라', '카메라', '#86c7ff', 'camera'],
  box: ['제품 박스', '피사체', '#e0b6ac', 'box'],
  flag: ['플래그', '그립', '#92ccac', 'flag'],
  backdrop: ['배경지', '공간', '#a0b2cc', 'wall'],
  wall: ['벽', '공간', '#9caac0', 'wall'],
  door: ['문', '공간', '#bdab98', 'door'],
  window: ['창문', '공간', '#9acbdb', 'window'],
  bounce: ['반사판', '그립', '#c2e0d4', 'flag'],
  diffusion: ['디퓨전', '그립', '#c2e0d4', 'flag'],
  truss: ['트러스', '그립', '#96b8af', 'wall'],
  meter: ['조도계', '측정', '#b8d78b', 'measure'],
  generator: ['발전기', '전원', '#bfd181', 'power'],
  battery: ['배터리', '전원', '#bfd181', 'power'],
  outlet: ['콘센트', '전원', '#bfd181', 'power'],
  distro: ['분전함', '전원', '#bfd181', 'power'],
  note: ['메모', '표시', '#dbcc95', 'note'],
  measure: ['거리 측정', '표시', '#96d8c5', 'measure'],
}
export const glyph = {
  soft: '<path d="m6 5 4-2h4l4 2 3 5v4l-4 5H7l-4-5v-4zM7 7l10 9M17 7 7 16"/>',
  spot: '<path d="M3 8h9l5-4v16l-5-4H3zM20 7l2-2m-2 7h3m-3 5 2 2"/>',
  panel: '<rect x="3" y="5" width="18" height="13" rx="2"/><path d="M7 9h10M7 13h10m-5 5v4"/>',
  tube: '<path d="m4 17 13-13 3 3L7 20zM3 21l2-2M19 5l2-2"/>',
  person: '<circle cx="12" cy="7" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
  camera: '<rect x="2" y="6" width="14" height="12" rx="2"/><path d="m16 10 6-3v10l-6-3z"/>',
  box: '<path d="m3 7 9-5 9 5v10l-9 5-9-5zm0 0 9 5 9-5m-9 5v10"/>',
  flag: '<path d="M5 22V3h14v11H5"/>',
  wall: '<path d="M2 6h20v12H2zM2 12h20M7 6v6m9-6v6m-5 0v6"/>',
  door: '<path d="M5 21V3h14v18M8 20V5l8 2v12zm5-7v1"/>',
  window: '<path d="M3 4h18v16H3zM12 4v16M3 12h18"/>',
  power: '<path d="m14 2-9 12h6l-1 8 9-13h-6z"/>',
  note: '<path d="M4 3h16v12l-5 6H4zm11 18v-6h5M7 8h9M7 12h6"/>',
  measure: '<path d="m3 17 14-14 4 4L7 21zm4-4 3 3m1-7 3 3m1-7 3 3"/>',
}
export const light = (o) => catalog[o.kind]?.[1] === '조명'
export const mounts = { tripod: '삼각대', hand: '핸드헬드', dolly: '달리', slider: '슬라이더', jib: '지미집' }
export const clamp = (v, min, max) => Math.max(min, Math.min(max, v))
export const rad = (deg) => (deg * Math.PI) / 180
export function aim(o, target) {
  const dx = target.x - o.x,
    dz = target.z - o.z
  o.yaw = Math.round((Math.atan2(dx, -dz) * 180) / Math.PI)
  o.tilt = Math.round((Math.atan2(target.h - o.h, Math.hypot(dx, dz)) * 180) / Math.PI)
}
export function make(kind, props = {}) {
  const defaults = { id: crypto.randomUUID(), kind, name: catalog[kind][0], x: 0, z: 0, h: 0, yaw: 0 }
  if (catalog[kind][1] === '조명')
    Object.assign(defaults, {
      h: 2.4,
      tilt: -18,
      power: 70,
      beam: kind === 'spot' ? 35 : 72,
      kelvin: 4800,
      gel: '#ffffff',
      on: true,
      watts: kind === 'tube' ? 60 : 300,
    })
  if (kind === 'meter') defaults.h = 1.55
  if (kind === 'truss') Object.assign(defaults, { h: 2.8, width: 3, height: 0.22 })
  if (['bounce', 'diffusion'].includes(kind)) Object.assign(defaults, { width: 1.2, height: 1.25, h: 0.62 })
  if (kind === 'camera') Object.assign(defaults, { h: 1.52, lens: 50, tilt: -2 })
  if (['wall', 'backdrop', 'door', 'window', 'flag', 'box', 'measure'].includes(kind))
    Object.assign(defaults, {
      width: { wall: 3, backdrop: 5, door: 0.9, window: 1.4, flag: 1, box: 0.5, measure: 1 }[kind],
      height: { wall: 2.8, backdrop: 3, door: 2, window: 1, flag: 1.2, box: 0.6, measure: 0 }[kind],
      h: kind === 'window' ? 0.9 : kind === 'flag' ? 0.7 : 0,
    })
  return Object.assign(defaults, props)
}
export function setup(preset = 'interview', name) {
  const subject = make('person', { name: '인물 A', yaw: 180 })
  const cam = make('camera', { name: '카메라 A', z: 2.45, lens: 70 })
  aim(cam, { x: 0, z: 0, h: 1.54 })
  const key = make('soft', { name: '키라이트', x: -1.8, z: 1.65, h: 2.4, power: 82, kelvin: 4100 })
  const fill = make('panel', { name: '필라이트', x: 1.95, z: 1.05, h: 1.85, power: 19, kelvin: 6800 })
  const rim = make('spot', { name: '림라이트', x: 1.75, z: -1.45, h: 2.45, power: 59, kelvin: 6600 })
  for (const o of [key, fill, rim]) aim(o, { x: 0, z: 0, h: 1.58 })
  let items = [
    subject,
    cam,
    key,
    fill,
    rim,
    make('backdrop', { name: '스튜디오 배경', z: -2.7, width: 7.4, height: 3.5 }),
  ]
  if (preset === 'split') {
    key.x = -2
    key.z = 0.12
    key.kelvin = 3300
    aim(key, { x: 0, z: 0, h: 1.58 })
    fill.power = 5
    rim.gel = '#80b2ff'
  }
  if (preset === 'wb') {
    key.kelvin = 3200
    key.power = 65
    rim.name = '백라이트'
    rim.kelvin = 8500
    rim.power = 55
    rim.x = 1.3
    rim.z = -0.35
    rim.h = 1.95
    aim(rim, { x: 0, z: 0, h: 1.58 })
    items = items.filter((i) => i !== fill)
    cam.wb = { source: key.id, point: [0.523, 0.44] }
  }
  if (preset === 'empty') items = [cam]
  return {
    id: crypto.randomUUID(),
    ...(preset === 'wb' ? { ambient: 0 } : {}),
    name:
      name ||
      { interview: '인터뷰 · 3점 조명', split: '사이드 라이트', empty: '빈 세트', wb: '혼합광 WB 실습' }[
        preset
      ],
    width: 8,
    depth: 7,
    activeCamera: cam.id,
    items,
  }
}
export function validate(doc) {
  if (doc?.version !== 1 || !Array.isArray(doc.setups) || !doc.setups.length || doc.setups.length > 100)
    throw Error('셋업 파일 형식을 확인해 주세요.')
  const unique = (ids) =>
    ids.every((id) => typeof id === 'string' && id.length > 0 && id.length < 100) &&
    new Set(ids).size === ids.length
  if (!unique(doc.setups.map((s) => s.id))) throw Error('셋업 ID가 올바르지 않습니다.')
  for (const s of doc.setups) {
    if (s.ambient !== undefined && (!Number.isFinite(s.ambient) || s.ambient < 0 || s.ambient > 2))
      throw Error('환경광 수치를 확인해 주세요.')
    if (s.room && !validRoom(s.room)) throw Error('공간 모델의 좌표를 확인해 주세요.')
    if (
      typeof s.name !== 'string' ||
      !Array.isArray(s.items) ||
      s.items.length > 200 ||
      !unique(s.items.map((o) => o.id))
    )
      throw Error('장비 목록을 확인해 주세요.')
    for (const k of ['width', 'depth'])
      if (!Number.isFinite(s[k]) || s[k] < 2 || s[k] > 30) throw Error('세트 크기를 확인해 주세요.')
    for (const o of s.items) {
      if (!Object.hasOwn(catalog, o.kind) || typeof o.name !== 'string')
        throw Error('장비 종류를 확인해 주세요.')
      if (
        o.marks !== undefined &&
        (!Array.isArray(o.marks) ||
          o.marks.length > 3 ||
          !o.marks.every(
            (m) =>
              m &&
              ['x', 'z', 'h', 'yaw', 'tilt'].every((k) => Number.isFinite(m[k]) && Math.abs(m[k]) <= 360),
          ))
      )
        throw Error('동선 마크를 확인해 주세요.')
      if (o.mount !== undefined && !Object.hasOwn(mounts, o.mount))
        throw Error('카메라 지지대를 확인해 주세요.')
      if (o.wb !== undefined) {
        const w = o.wb
        if (
          o.kind !== 'camera' ||
          !w ||
          typeof w !== 'object' ||
          Array.isArray(w) ||
          (w.source !== undefined && typeof w.source !== 'string') ||
          (w.point !== undefined &&
            (!Array.isArray(w.point) ||
              w.point.length !== 2 ||
              !w.point.every((n) => Number.isFinite(n) && n >= 0 && n <= 1))) ||
          (w.held !== undefined &&
            (!w.held ||
              !['key', 'mixed'].includes(w.held.from) ||
              !Array.isArray(w.held.gains) ||
              w.held.gains.length !== 3 ||
              !w.held.gains.every((n) => Number.isFinite(n) && n > 0 && n <= 128) ||
              !(
                w.held.kelvin === null ||
                (Number.isFinite(w.held.kelvin) && w.held.kelvin >= 2000 && w.held.kelvin <= 10000)
              )))
        )
          throw Error('카메라의 WB 설정을 확인해 주세요.')
      }
      const base = make(o.kind)
      for (const [key, value] of Object.entries(base)) {
        if (typeof value === 'number' && (!Number.isFinite(o[key]) || Math.abs(o[key]) > 100000))
          throw Error('장비 수치를 확인해 주세요.')
      }
      if (
        light(o) &&
        o.lux1m !== undefined &&
        (!Number.isFinite(o.lux1m) || o.lux1m < 0 || o.lux1m > 1000000)
      )
        throw Error('조명 기준 조도를 확인해 주세요.')
      if (light(o) && (!/^#[0-9a-f]{6}$/i.test(o.gel) || typeof o.on !== 'boolean'))
        throw Error('조명 설정을 확인해 주세요.')
    }
  }
  if (!doc.setups.some((s) => s.id === doc.active)) doc.active = doc.setups[0].id
  return doc
}

export const supply = (o) => catalog[o.kind][1] === '전원'
export function beamAt(lamp, point) {
  const dx = point.x - lamp.x,
    dy = point.h - lamp.h,
    dz = point.z - lamp.z
  const distance = Math.max(0.15, Math.hypot(dx, dy, dz))
  const y = rad(lamp.yaw),
    t = rad(lamp.tilt)
  const cos = (dx * Math.sin(y) * Math.cos(t) + dy * Math.sin(t) - dz * Math.cos(y) * Math.cos(t)) / distance
  const edge = Math.cos(rad(lamp.beam / 2))
  if (cos <= edge || !lamp.on) return 0
  const inner = Math.cos(rad((lamp.beam / 2) * (lamp.kind === 'spot' ? 0.82 : 0.3)))
  const blend = clamp((cos - edge) / (inner - edge), 0, 1)
  return ((lamp.power / 100) * blend * blend * (3 - 2 * blend)) / (distance * distance)
}
