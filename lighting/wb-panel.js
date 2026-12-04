import { light, clamp } from './model.js?v=wb1'
const $ = (id) => document.getElementById(id)
const names = { key: '키라이트', mixed: '혼합광' }
const valueText = (r) =>
  r
    ? r.kelvin == null
      ? '색온도로 표현하기 어려움'
      : '약 ' + r.kelvin.toLocaleString('ko-KR') + ' K'
    : '측정 불가'
export function createBalancePanel({ scene, commit, refresh, example, download, notify }) {
  const details = $('wb'),
    pick = $('wbPick'),
    otherPicks = new Map()
  let latest
  const camera = () =>
    scene().items.find((o) => o.kind === 'camera' && o.id === scene().activeCamera) ||
    scene().items.find((o) => o.kind === 'camera')
  const open = (s) => details.open && (!s || s === scene())
  function references(s, cam) {
    const sources = s.items.filter(light)
    const source =
      sources.find((o) => o.id === cam?.wb?.source) ||
      sources.find((o) => /키라이트|key light/i.test(o.name)) ||
      sources[0]
    const candidates = sources.filter((o) => o !== source)
    const other =
      candidates.find((o) => o.id === otherPicks.get(s.id)) ||
      candidates.find((o) => /림라이트|백라이트|back|rim/i.test(o.name)) ||
      candidates[0]
    return { source, other, point: cam?.wb?.point || [0.55, 0.42] }
  }
  function options(select, items, active) {
    if (
      select.options.length !== items.length ||
      items.some((o, i) => select.options[i].value !== o.id || select.options[i].text !== o.name)
    )
      select.replaceChildren(...items.map((o) => new Option(o.name, o.id)))
    if (active) select.value = active.id
    select.disabled = !items.length
  }
  function controls(error = '') {
    if (!open()) return
    const s = scene(),
      cam = camera(),
      { source, other, point } = references(s, cam)
    const lights = s.items.filter(light)
    options($('wbSource'), lights, source)
    options(
      $('wbOther'),
      lights.filter((o) => o !== source),
      other,
    )
    for (const [id, o] of [
      ['wbKeyK', source],
      ['wbOtherK', other],
    ]) {
      if (document.activeElement !== $(id)) $(id).value = o?.kelvin ?? ''
      $(id).disabled = !o
    }
    $('wbOtherOn').checked = Boolean(other?.on)
    $('wbOtherOn').disabled = !other
    $('wbMark').style.left = point[0] * 100 + '%'
    $('wbMark').style.top = point[1] * 100 + '%'
    const held = cam?.wb?.held
    $('wbHeld').textContent = held
      ? '촬영 모니터에 고정된 WB · ' + names[held.from] + ' / ' + valueText(held)
      : '촬영 모니터 WB · 기본값'
    $('wbReset').disabled = !held
    const message = error || (!cam ? '셋업에 카메라를 추가해 주세요.' : '')
    $('wbStatus').textContent = message
    if (message) {
      latest = null
      for (const id of ['wbKeyFrame', 'wbMixedFrame']) {
        const c = $(id)
        c.getContext('2d').clearRect(0, 0, c.width, c.height)
      }
      for (const id of ['wbApplyKey', 'wbApplyMixed', 'wbExport']) $(id).disabled = true
      $('wbKeyValue').textContent = $('wbMixedValue').textContent = '—'
      $('wbExplain').textContent = ''
    }
  }
  function capture(slot, frame) {
    const c = $(slot === 'key' ? 'wbKeyFrame' : 'wbMixedFrame')
    const h = Math.round((frame.width * 9) / 16)
    if (c.width !== frame.width || c.height !== h) {
      c.width = frame.width
      c.height = h
    }
    c.getContext('2d').drawImage(frame, 0, 0, c.width, c.height)
  }
  function report(s, cam, key, mixed) {
    latest = { cam, key, mixed }
    $('wbKeyValue').textContent = valueText(key)
    $('wbMixedValue').textContent = valueText(mixed)
    $('wbApplyKey').disabled = !key
    $('wbApplyMixed').disabled = !mixed
    $('wbExport').disabled = !key || !mixed
    let message
    if (!key)
      message = 'A의 기준광을 켜고 밝기와 컬러 젤을 확인하세요. 측정할 수 없는 프레임은 기본 WB로 표시합니다.'
    else if (!mixed) message = 'B의 측정점을 빛이 닿는 표면으로 옮겨 주세요. 지금은 B를 기본 WB로 표시합니다.'
    else {
      const ratio = mixed.gains[0] / mixed.gains[2] / (key.gains[0] / key.gains[2])
      if (ratio > 1.045)
        message =
          'B의 회색 카드는 키라이트보다 푸른 빛을 받습니다. B로 WB를 잡으면 키라이트가 닿는 피부가 A보다 따뜻해집니다.'
      else if (ratio < 0.957)
        message =
          'B의 회색 카드는 키라이트보다 따뜻한 빛을 받습니다. B로 WB를 잡으면 키라이트가 닿는 피부가 A보다 차가워집니다.'
      else if (Math.abs(Math.log(mixed.gains[1] / key.gains[1])) > 0.04)
        message =
          '두 기준의 온도는 비슷하지만 녹색·자홍색 보정량이 다릅니다. 같은 볼의 피부색을 비교해 보세요.'
      else
        message =
          '두 기준이 받는 빛의 색이 비슷합니다. B의 측정점을 백라이트가 닿는 볼 가장자리로 옮겨 보세요.'
    }
    $('wbExplain').textContent = message
  }
  function edit(fn) {
    latest = null
    commit(fn)
  }
  details.ontoggle = () => {
    if (open()) {
      controls()
      refresh()
    }
  }
  $('wbExample').onclick = example
  $('wbSource').onchange = (e) => {
    const cam = camera()
    if (cam)
      edit(() => {
        cam.wb ??= {}
        cam.wb.source = e.target.value
      })
  }
  $('wbOther').onchange = (e) => {
    otherPicks.set(scene().id, e.target.value)
    controls()
  }
  for (const [id, role] of [
    ['wbKeyK', 'source'],
    ['wbOtherK', 'other'],
  ]) {
    $(id).onchange = (e) => {
      const o = references(scene(), camera())[role],
        v = e.target.valueAsNumber
      if (!o) return
      if (!Number.isFinite(v)) {
        e.target.value = o.kelvin
        return
      }
      const k = clamp(Math.round(v), 2000, 10000)
      e.target.value = k
      if (o.kelvin !== k) edit(() => (o.kelvin = k))
    }
  }
  $('wbOtherOn').onchange = (e) => {
    const { other } = references(scene(), camera())
    if (other) edit(() => (other.on = e.target.checked))
  }
  function setPoint(x, y) {
    const cam = camera()
    if (!cam) return
    edit(() => {
      cam.wb ??= {}
      cam.wb.point = [x, y].map((n) => clamp(n, 0, 1))
    })
  }
  pick.onclick = (e) => {
    if (e.detail === 0) return
    const r = pick.getBoundingClientRect()
    setPoint((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)
  }
  pick.onkeydown = (e) => {
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    e.stopPropagation()
    const [x, y] = references(scene(), camera()).point,
      step = e.shiftKey ? 0.025 : 0.005
    setPoint(
      x + ({ ArrowLeft: -step, ArrowRight: step }[e.key] || 0),
      y + ({ ArrowUp: -step, ArrowDown: step }[e.key] || 0),
    )
  }
  function apply(from) {
    const r = latest?.[from],
      cam = camera()
    if (!r || latest.cam !== cam) return
    edit(() => {
      cam.wb ??= {}
      cam.wb.held = { from, ...r }
    })
  }
  $('wbApplyKey').onclick = () => apply('key')
  $('wbApplyMixed').onclick = () => apply('mixed')
  $('wbReset').onclick = () => {
    const cam = camera()
    if (cam?.wb?.held) edit(() => delete cam.wb.held)
  }
  $('wbExport').onclick = async () => {
    if (!latest?.key || !latest.mixed) return
    const c = document.createElement('canvas'),
      ctx = c.getContext('2d')
    const w = $('wbKeyFrame').width,
      h = $('wbKeyFrame').height
    const { point, source, other } = references(scene(), camera())
    c.width = w * 2
    c.height = h + 108
    ctx.fillStyle = '#171d20'
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.fillStyle = '#ecf0e6'
    ctx.font = 'bold 18px sans-serif'
    for (const [i, slot] of ['key', 'mixed'].entries()) {
      ctx.fillText(
        (i ? 'B · 측정 지점 혼합광' : 'A · 키라이트') + ' WB   ' + valueText(latest[slot]),
        i * w + 12,
        30,
        w - 24,
      )
      ctx.drawImage($(i ? 'wbMixedFrame' : 'wbKeyFrame'), i * w, 45, w, h)
    }
    ctx.beginPath()
    ctx.arc(w + point[0] * w, 45 + point[1] * h, 7, 0, 2 * Math.PI)
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.font = '16px sans-serif'
    ctx.fillStyle = '#d7e6c4'
    ctx.fillText(
      [source, other]
        .filter(Boolean)
        .map((o) => o.name + ' ' + o.kelvin + ' K · ' + (o.on ? o.power + '%' : '꺼짐'))
        .join('     '),
      12,
      h + 76,
      c.width - 24,
    )
    ctx.fillStyle = '#c4cbce'
    ctx.font = '14px sans-serif'
    ctx.fillText($('wbExplain').textContent, 12, h + 98, c.width - 24)
    const blob = await new Promise((r) => c.toBlob(r))
    if (blob) download(blob, scene().name + '-WB-비교.png')
    else notify('비교 이미지를 저장할 수 없습니다.')
  }
  if (location.hash === '#wb') details.open = true
  return { open, references, capture, report, controls }
}
