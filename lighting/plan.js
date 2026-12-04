import { outline } from './room.js'
import { catalog, light, clamp, rad } from './model.js?v=wb1'
export const escapeHtml = (v) =>
  String(v).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const unit = 65
function symbol(o) {
  if (o.kind === 'person')
    return '<ellipse cy="2" rx="16" ry="8"/><circle cy="-2" r="8"/><path d="m-3-9 3-4 3 4"/>'
  if (o.kind === 'camera')
    return '<rect x="-10" y="-6" width="20" height="15" rx="3"/><path d="M-5-6v-6H5v6m-13 6h4"/>'
  if (o.kind === 'soft') return '<path d="m-17-5 5-4h24l5 4-5 11h-24zM-17-5h34M-7 6v4H7V6"/>'
  if (o.kind === 'tube') return '<rect x="-17" y="-3" width="34" height="6" rx="2"/>'
  if (o.kind === 'panel')
    return '<rect x="-16" y="-5" width="32" height="10" rx="2"/><path d="M-12-2h24M-6 5v4H6V5"/>'
  if (o.kind === 'spot') return '<path d="M-10-8h20l-3 12H-7zM-8-8l-6-6m22 6 6-6M-4 4v5h8V4"/>'
  if (o.kind === 'measure') {
    const n = (o.width * unit) / 2
    return '<path d="M-' + n + ' -5v10m0-5H' + n + 'm0-5v10" fill="none"/>'
  }
  if (['wall', 'backdrop', 'flag', 'door', 'window', 'bounce', 'diffusion', 'truss'].includes(o.kind)) {
    const n = o.width * unit
    return '<rect x="' + -n / 2 + '" y="-3" width="' + n + '" height="6"/>'
  }
  if (o.kind === 'box') {
    const n = o.width * unit
    return '<rect x="' + -n / 2 + '" y="' + -n / 2 + '" width="' + n + '" height="' + n + '"/>'
  }
  return '<rect x="-9" y="-9" width="18" height="18" rx="3"/><path d="M-5-2H5m-10 5h7"/>'
}
export function createPlan(svg, hooks) {
  let s,
    selected,
    tool = 'move',
    scale = 1,
    ox = 0,
    oz = 0,
    drag,
    ghost,
    fit
  const pt = (e) => {
    const p = svg.createSVGPoint()
    p.x = e.clientX
    p.y = e.clientY
    return p.matrixTransform(svg.getScreenCTM().inverse())
  }
  function view() {
    const aspect = svg.clientWidth / Math.max(1, svg.clientHeight)
    const h = Math.max(s.depth * unit + 70, (s.width * unit + 70) / aspect)
    fit = { w: (h * aspect) / scale, h: h / scale }
    svg.setAttribute('viewBox', [ox - fit.w / 2, oz - fit.h / 2, fit.w, fit.h].join(' '))
    hooks.zoom(Math.round(scale * 100))
  }
  function render(scene = s, sel = selected) {
    s = scene
    selected = sel
    view()
    const w = s.width * unit,
      d = s.depth * unit
    const defs =
      '<defs><pattern id="grid" width="65" height="65" patternUnits="userSpaceOnUse"><rect width="65" height="65" fill="#182024"/><path d="M65 0H0V65" fill="none" stroke="#435052" stroke-width="1"/><path d="M32.5 0v65M0 32.5h65" stroke="#283335" stroke-width=".7"/></pattern></defs>'
    let cones = '',
      objects = ''
    for (const o of s.items) {
      const x = o.x * unit,
        y = o.z * unit,
        c = catalog[o.kind][2],
        a = o.yaw
      const transform = 'translate(' + x + ' ' + y + ') rotate(' + a + ')'
      if ((light(o) && o.on) || o.kind === 'camera') {
        const length = o.kind === 'camera' ? 155 : 114
        const angle = rad(o.kind === 'camera' ? (Math.atan(18 / o.lens) * 180) / Math.PI : o.beam / 2)
        const wx = Math.sin(angle) * length,
          dy = Math.cos(angle) * length
        cones +=
          '<path transform="' +
          transform +
          '" d="M0 0L-' +
          wx +
          ' -' +
          dy +
          'Q0 -' +
          length * 1.12 +
          ' ' +
          wx +
          ' -' +
          dy +
          'Z" fill="' +
          c +
          '" fill-opacity=".075" stroke="' +
          c +
          '" stroke-opacity=".32" stroke-width="1" stroke-dasharray="4 4"/>'
      }
      if (o.marks?.length) {
        const points = o.marks.map((m) => m.x * unit + ',' + m.z * unit).join(' ')
        cones +=
          '<polyline points="' +
          points +
          '" fill="none" stroke="' +
          c +
          '" stroke-width="1.6" stroke-dasharray="5 3"/>'
        o.marks.forEach((m, i) => {
          cones +=
            '<circle cx="' +
            m.x * unit +
            '" cy="' +
            m.z * unit +
            '" r="6" stroke="' +
            c +
            '" fill="#1a2022"/><text x="' +
            (m.x * unit + 8) +
            '" y="' +
            (m.z * unit - 7) +
            '" fill="' +
            c +
            '" font-size="14">' +
            String.fromCharCode(65 + i) +
            '</text>'
        })
      }
      const isSel = o.id === selected
      const label = escapeHtml(o.kind === 'measure' ? o.width.toFixed(2) + ' m' : o.name)
      objects +=
        '<g data-id="' +
        escapeHtml(o.id) +
        '" style="cursor:grab" opacity="' +
        (light(o) && !o.on ? 0.52 : 1) +
        '"><g transform="' +
        transform +
        '" stroke="' +
        c +
        '" stroke-width="1.8" stroke-linejoin="round" fill="#222b30">'
      if (isSel)
        objects +=
          '<g data-turn="yes" style="cursor:crosshair" stroke="#c9ec7a"><path d="M0 -22v-11"/><circle cy="-34" r="5" fill="#c9ec7a"/><circle cy="-34" r="11" fill="transparent" stroke="none"/></g><circle r="23" fill="none" stroke="#c9ec7a" stroke-dasharray="3 4" stroke-width="1.6"/>'
      objects +=
        '<circle r="19" fill="transparent" stroke="none"/>' +
        symbol(o) +
        '</g><text x="' +
        x +
        '" y="' +
        (y + 29) +
        '" text-anchor="middle" fill="' +
        (isSel ? '#d6eda1' : '#d0d5d7') +
        '" font-size="14" font-family="sans-serif" stroke="#192025" stroke-width="3" paint-order="stroke">' +
        label +
        '</text></g>'
    }
    const walls = s.room
      ? '<path d="' + outline(s.room, unit) + '" fill="none" stroke="#9faeb0" stroke-width="2"/>'
      : ''
    let cables = ''
    for (const o of s.items) {
      if (!light(o) || !o.source) continue
      const source = s.items.find((n) => n.id === o.source)
      if (source)
        cables +=
          '<path d="M' +
          o.x * unit +
          ' ' +
          o.z * unit +
          'L' +
          source.x * unit +
          ' ' +
          source.z * unit +
          '" fill="none" stroke="#b4bc77" stroke-dasharray="2 4" stroke-width="1.6"/>'
    }
    svg.innerHTML =
      defs +
      '<rect x="' +
      -w / 2 +
      '" y="' +
      -d / 2 +
      '" width="' +
      w +
      '" height="' +
      d +
      '" fill="url(#grid)" stroke="#738080" stroke-width="1.5"/>' +
      walls +
      cones +
      cables +
      objects +
      (ghost || '')
  }
  function zoom(amount, anchor) {
    const prev = scale
    scale = clamp(scale * amount, 0.45, 4)
    if (anchor) {
      ox = anchor.x - ((anchor.x - ox) * prev) / scale
      oz = anchor.y - ((anchor.y - oz) * prev) / scale
    }
    view()
  }
  svg.onwheel = (e) => {
    e.preventDefault()
    zoom(Math.exp(-e.deltaY * 0.0015), pt(e))
  }
  svg.onpointerdown = (e) => {
    if (drag || e.button > 2) return
    const p = pt(e),
      id = e.target.closest('[data-id]')?.dataset.id
    const o = s.items.find((i) => i.id === id)
    const action =
      e.button === 1 || e.button === 2
        ? 'pan'
        : tool === 'move'
          ? e.target.closest('[data-turn]')
            ? 'turn'
            : o
              ? 'item'
              : 'pan'
          : tool
    drag = {
      p,
      client: [e.clientX, e.clientY],
      o,
      action,
      ox,
      oz,
      x: o?.x,
      z: o?.z,
      id: e.pointerId,
      changed: false,
    }
    if (action === 'item') hooks.select(o.id)
    svg.setPointerCapture(e.pointerId)
  }
  svg.oncontextmenu = (e) => e.preventDefault()
  svg.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return
    const p = pt(e),
      v = drag
    if (Math.hypot(e.clientX - v.client[0], e.clientY - v.client[1]) < 2 && !v.changed) return
    if (v.action === 'pan') {
      const ratio = fit.w / svg.clientWidth
      ox = v.ox - (e.clientX - v.client[0]) * ratio
      oz = v.oz - (e.clientY - v.client[1]) * ratio
      view()
    } else if (v.action === 'turn') {
      if (!v.changed) hooks.start()
      v.o.yaw = Math.round((Math.atan2(p.x - v.o.x * unit, -(p.y - v.o.z * unit)) * 180) / Math.PI)
      hooks.move()
    } else if (v.action === 'item') {
      if (!v.changed) hooks.start()
      v.o.x = Math.round(clamp(v.x + (p.x - v.p.x) / unit, -s.width / 2, s.width / 2) * 100) / 100
      v.o.z = Math.round(clamp(v.z + (p.y - v.p.y) / unit, -s.depth / 2, s.depth / 2) * 100) / 100
      hooks.move()
    } else {
      ghost =
        '<line x1="' +
        v.p.x +
        '" y1="' +
        v.p.y +
        '" x2="' +
        p.x +
        '" y2="' +
        p.y +
        '" stroke="#d6ee95" stroke-width="3" stroke-dasharray="6 4"/>'
      render()
    }
    v.changed = true
  }
  function end(e, cancelled) {
    if (drag?.id !== e.pointerId) return
    const v = drag,
      p = pt(e)
    drag = null
    ghost = ''
    if (!cancelled && ['wall', 'measure'].includes(v.action)) {
      const x1 = clamp(v.p.x / unit, -s.width / 2, s.width / 2),
        z1 = clamp(v.p.y / unit, -s.depth / 2, s.depth / 2)
      const x2 = clamp(p.x / unit, -s.width / 2, s.width / 2),
        z2 = clamp(p.y / unit, -s.depth / 2, s.depth / 2)
      const width = Math.hypot(x2 - x1, z2 - z1)
      if (width > 0.08)
        hooks.add(v.action, {
          x: (x1 + x2) / 2,
          z: (z1 + z2) / 2,
          width,
          yaw: (Math.atan2(z2 - z1, x2 - x1) * 180) / Math.PI,
        })
    } else if (['turn', 'item'].includes(v.action) && v.changed) hooks.end()
    render()
  }
  svg.onpointerup = (e) => end(e, false)
  svg.onpointercancel = (e) => end(e, true)
  new ResizeObserver(() => {
    if (s) view()
  }).observe(svg)
  return {
    render,
    zoom,
    reset() {
      scale = 1
      ox = oz = 0
      view()
    },
    tool(t) {
      tool = t
      svg.style.cursor = t === 'move' ? 'grab' : 'crosshair'
    },
  }
}
