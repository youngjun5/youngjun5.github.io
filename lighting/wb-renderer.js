import * as T from './vendor/engine.js?v=wb1'
import { reading } from './wb-color.js'

// All display materials share the same linear gain immediately before tone mapping.
// The neutral probe has its own shader and never contains the subject's albedo.
export function createWhiteBalanceRenderer(renderer, scene) {
  const gain = { value: new T.Vector3(1, 1, 1) },
    installed = new WeakSet()
  const probeSize = 5,
    target = new T.WebGLRenderTarget(probeSize, probeSize)
  const buffer = new Uint8Array(probeSize * probeSize * 4)
  const neutral = new T.MeshLambertMaterial({
    color: new T.Color(0.18, 0.18, 0.18),
    side: T.DoubleSide,
    toneMapped: false,
  })
  neutral.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 lightAtCard = max(outgoingLight, vec3(0.0));
      float peak = max(max(lightAtCard.r, lightAtCard.g), lightAtCard.b);
      float exponent = clamp(ceil(log2(max(peak, 1.e-8))), -24.0, 24.0);
      gl_FragColor = vec4(lightAtCard * exp2(-exponent), (exponent+32.0)/255.0);
    `,
    )
  }
  function install() {
    scene.traverse((n) => {
      if (!n.isMesh) return
      for (const m of Array.isArray(n.material) ? n.material : [n.material]) {
        if (installed.has(m)) continue
        installed.add(m)
        m.onBeforeCompile = (shader) => {
          shader.uniforms.wbGain = gain
          shader.fragmentShader =
            'uniform vec3 wbGain;\n' +
            shader.fragmentShader.replace(
              '#include <tonemapping_fragment>',
              'gl_FragColor.rgb *= wbGain;\n#include <tonemapping_fragment>',
            )
        }
        m.needsUpdate = true
      }
    })
  }
  function draw(eye, gains) {
    gain.value.fromArray(gains || [1, 1, 1])
    const background = scene.background
    if (gains && background?.isColor) scene.background = background.clone().multiply(new T.Color(...gains))
    try {
      renderer.render(scene, eye)
    } finally {
      scene.background = background
      gain.value.set(1, 1, 1)
    }
  }
  function measure(eye, point, width, height) {
    const oldTarget = renderer.getRenderTarget(),
      oldBackground = scene.background,
      oldMaterial = scene.overrideMaterial
    const oldAlpha = renderer.getClearAlpha(),
      oldColor = renderer.getClearColor(new T.Color())
    const crop = eye.clone()
    crop.setViewOffset(
      width,
      height,
      Math.round(point[0] * (width - 1)) - 2,
      Math.round(point[1] * (height - 1)) - 2,
      probeSize,
      probeSize,
    )
    try {
      scene.background = null
      scene.overrideMaterial = neutral
      renderer.setClearColor(0, 0)
      renderer.setRenderTarget(target)
      renderer.render(scene, crop)
      renderer.readRenderTargetPixels(target, 0, 0, probeSize, probeSize, buffer)
    } finally {
      renderer.setRenderTarget(oldTarget)
      renderer.setClearColor(oldColor, oldAlpha)
      scene.overrideMaterial = oldMaterial
      scene.background = oldBackground
    }
    const sum = [0, 0, 0]
    let count = 0
    for (let i = 0; i < buffer.length; i += 4) {
      if (!buffer[i + 3]) continue
      const scale = 2 ** (buffer[i + 3] - 32) / 255
      for (let c = 0; c < 3; c++) sum[c] += buffer[i + c] * scale
      count++
    }
    return count >= 13 ? reading(sum.map((c) => c / count)) : null
  }
  return { install, draw, measure }
}
