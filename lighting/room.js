// Plain OBJ geometry in metres, centred on the floor plan with its base at Y=0.
export function parseRoom(source, name, scale, up) {
  const points = [],
    faces = []
  for (const raw of source.split(/\r?\n/)) {
    const [type, ...args] = raw.split('#')[0].trim().split(/\s+/)
    if (type === 'v') {
      const v = args.slice(0, 3).map(Number)
      if (v.length !== 3 || !v.every(Number.isFinite)) throw Error('OBJ 정점 좌표가 올바르지 않습니다.')
      points.push((up === 'z' ? [v[0], v[2], -v[1]] : v).map((n) => n * scale))
    } else if (type === 'f') {
      const ids = args.map((a) => {
        const i = Number(a.split('/')[0])
        return i < 0 ? points.length + i : i - 1
      })
      if (ids.some((i) => !Number.isInteger(i) || i < 0 || i >= points.length))
        throw Error('OBJ 면 인덱스를 확인해 주세요.')
      for (let i = 2; i < ids.length; i++) faces.push(ids[0], ids[i - 1], ids[i])
    }
    if (points.length > 16000 || faces.length > 90000)
      throw Error('공간 모델은 정점 16,000개 · 삼각형 30,000개 이하로 단순화해 주세요.')
  }
  if (!faces.length) throw Error('OBJ 파일에서 공간 면을 찾지 못했습니다.')
  const bounds = [0, 1, 2].map((k) => {
    const a = points.map((v) => v[k])
    return [Math.min(...a), Math.max(...a)]
  })
  const [w, h, d] = bounds.map(([a, b]) => b - a)
  if (Math.max(w, h, d) > 30 || Math.max(w, h, d) < 0.05)
    throw Error('모델 크기가 범위를 벗어납니다. OBJ 단위와 위쪽 축을 확인해 주세요 (최대 30 m).')
  const offset = bounds.map(([a, b], k) => (k === 1 ? a : (a + b) / 2))
  const vertices = points.flatMap((v) => v.map((n, k) => Math.round((n - offset[k]) * 10000) / 10000))
  return { name: String(name).slice(0, 120), vertices, faces, width: w, depth: d }
}
export function validRoom(r) {
  return (
    typeof r?.name === 'string' &&
    Number.isFinite(r.width) &&
    Number.isFinite(r.depth) &&
    r.width >= 0 &&
    r.depth >= 0 &&
    r.width <= 30 &&
    r.depth <= 30 &&
    Array.isArray(r.vertices) &&
    r.vertices.length >= 9 &&
    r.vertices.length % 3 === 0 &&
    r.vertices.length <= 48000 &&
    r.vertices.every((n) => Number.isFinite(n) && Math.abs(n) <= 30) &&
    Array.isArray(r.faces) &&
    r.faces.length >= 3 &&
    r.faces.length % 3 === 0 &&
    r.faces.length <= 90000 &&
    r.faces.every((i) => Number.isInteger(i) && i >= 0 && i < r.vertices.length / 3)
  )
}
// Project boundary edges and creases. Coplanar triangulation lines stay hidden.
const paths = new WeakMap()
export function outline(r, unit) {
  if (paths.has(r)) return paths.get(r)
  const edges = new Map(),
    v = r.vertices
  for (let i = 0; i < r.faces.length; i += 3) {
    const [a, b, c] = r.faces.slice(i, i + 3)
    const u = [0, 1, 2].map((k) => v[b * 3 + k] - v[a * 3 + k]),
      w = [0, 1, 2].map((k) => v[c * 3 + k] - v[a * 3 + k])
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
    const len = Math.hypot(...n) || 1
    n.forEach((value, k) => (n[k] = value / len))
    for (const [p, q] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      const key = p < q ? p + ':' + q : q + ':' + p,
        e = edges.get(key)
      if (!e) edges.set(key, { p, q, n, show: true })
      else e.show = Math.abs(e.n.reduce((sum, x, k) => sum + x * n[k], 0)) < 0.92
    }
  }
  const path = []
  for (const { p, q, show } of edges.values())
    if (show)
      path.push(
        'M' +
          (v[p * 3] * unit).toFixed(1) +
          ' ' +
          (v[p * 3 + 2] * unit).toFixed(1) +
          'L' +
          (v[q * 3] * unit).toFixed(1) +
          ' ' +
          (v[q * 3 + 2] * unit).toFixed(1),
      )
  paths.set(r, path.join(''))
  return paths.get(r)
}
