import * as T from './vendor/engine.js?v=wb1'
export function kelvinColor(k) {
  const t = k / 100
  const r = t <= 66 ? 255 : 329.6987 * Math.pow(t - 60, -0.1332)
  const g = t <= 66 ? 99.4708 * Math.log(t) - 161.1196 : 288.1222 * Math.pow(t - 60, -0.0755)
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177 * Math.log(t - 10) - 305.0448
  const byte = (v) => Math.max(0, Math.min(255, Math.round(v)))
  return new T.Color((byte(r) << 16) | (byte(g) << 8) | byte(b))
}

// Distance in CIE 1960 UCS to the same temperature curve used by our fixtures.
// Strongly gelled sources can have a measurable white point without a meaningful Kelvin label.
function uv([r, g, b]) {
  const x = 0.4124564 * r + 0.3575761 * g + 0.1804375 * b
  const y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b
  const z = 0.0193339 * r + 0.119192 * g + 0.9503041 * b
  const d = x + 15 * y + 3 * z
  return [(4 * x) / d, (6 * y) / d]
}
const curve = []
for (let k = 2000; k <= 10000; k += 25) curve.push({ k, uv: uv(kelvinColor(k).toArray()) })
export function reading(rgb, knownK) {
  if (
    !rgb ||
    !rgb.every(Number.isFinite) ||
    Math.min(...rgb) <= Math.max(...rgb) * 0.008 ||
    Math.max(...rgb) < 0.00015
  )
    return null
  const [u, v] = uv(rgb)
  let distance = Infinity,
    nearest
  for (const t of curve) {
    const d = Math.hypot(u - t.uv[0], v - t.uv[1])
    if (d < distance) {
      distance = d
      nearest = t.k
    }
  }
  const y = rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722
  return { gains: rgb.map((c) => y / c), kelvin: knownK ?? (distance < 0.013 ? nearest : null) }
}
export function keyReading(o) {
  if (!o?.on || o.power <= 0) return null
  return reading(
    kelvinColor(o.kelvin).multiply(new T.Color(o.gel)).toArray(),
    o.gel.toLowerCase() === '#ffffff' ? o.kelvin : null,
  )
}
