import * as T from './vendor/engine.js?v=wb1'
import { kelvinColor, keyReading } from './wb-color.js'
import { createWhiteBalanceRenderer } from './wb-renderer.js'
import { rad, light, supply, beamAt } from './model.js?v=wb1'

const geom = {
  cube: new T.BoxGeometry(),
  ball: new T.SphereGeometry(1, 32, 24),
  rod: new T.CylinderGeometry(1, 1, 1, 16),
  lens: new T.CylinderGeometry(1, 0.78, 1, 24),
}
geom.shirt = new T.LatheGeometry(
  [
    [0.16, 0.78],
    [0.185, 0.81],
    [0.192, 0.94],
    [0.214, 1.14],
    [0.249, 1.34],
    [0.243, 1.37],
    [0.201, 1.398],
    [0.157, 1.426],
    [0.099, 1.451],
    [0.07, 1.46],
  ].map(([radius, y]) => new T.Vector2(radius, y)),
  48,
)
const materials = new Map()
function material(color) {
  if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.83 }))
  return materials.get(color)
}
function mesh(g, shape, color, x, y, z, sx, sy, sz) {
  const m = new T.Mesh(geom[shape], material(color))
  m.position.set(x, y, z)
  m.scale.set(sx, sy, sz)
  m.castShadow = m.receiveShadow = true
  g.add(m)
  return m
}
export async function createStage(canvas, balancePanel) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.12
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6))
  const scene = new T.Scene()
  scene.background = new T.Color('#222a30')
  const ambient = new T.HemisphereLight(0xe2ecff, 0x786e64, 0.24)
  scene.add(ambient)
  const balance = createWhiteBalanceRenderer(renderer, scene)
  let activeCamera
  const stage = new T.Group()
  scene.add(stage)
  const cam = new T.PerspectiveCamera(30, 16 / 9, 0.035, 120)
  const orbitCam = new T.PerspectiveCamera(43, 16 / 9, 0.04, 150)
  orbitCam.position.set(5.9, 4.8, 6.6)
  const controls = new T.OrbitControls(orbitCam, canvas)
  controls.target.set(0, 1, 0)
  controls.maxPolarAngle = Math.PI * 0.49
  controls.minDistance = 0.5
  controls.maxDistance = 48
  controls.update()
  const lampMetal = '#303a40',
    cloth = '#35434c',
    skin = '#bf8c72'
  let head,
    mode = 'camera',
    hasCamera = false,
    lastScene,
    queued = false
  new T.GLTFLoader().load('./assets/LeePerrySmith.glb', (gltf) => {
    const scan = gltf.scene.getObjectByName('LeePerrySmith')
    head = new T.Mesh(scan.geometry, new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.93 }))
    head.scale.setScalar(0.054)
    head.position.y = 1.52
    head.castShadow = head.receiveShadow = true
    head.material.color.set(skin)
    new T.TextureLoader().load('./assets/Map-COL.jpg', (map) => {
      map.colorSpace = T.SRGBColorSpace
      head.material.map = map
      head.material.color.set('#ffffff')
      head.material.needsUpdate = true
      request()
    })
    if (lastScene) update(lastScene)
  })
  function person(g) {
    mesh(g, 'shirt', cloth, 0, 0, -0.035, 1, 1, 0.77)
    for (const s of [-1, 1]) {
      mesh(g, 'ball', cloth, s * 0.211, 1.16, -0.035, 0.076, 0.21, 0.088).rotation.z = s * 0.09
      mesh(g, 'ball', skin, s * 0.235, 0.855, 0.015, 0.053, 0.158, 0.054)
      mesh(g, 'ball', '#2c343c', s * 0.107, 0.5, 0, 0.098, 0.49, 0.099)
      mesh(g, 'ball', '#212830', s * 0.107, 0.065, 0.051, 0.103, 0.066, 0.166)
    }
    if (head) g.add(head.clone())
    else mesh(g, 'ball', skin, 0, 1.58, 0, 0.103, 0.152, 0.107)
  }
  function stand(g, h) {
    mesh(g, 'rod', lampMetal, 0, h / 2, 0, 0.018, h, 0.018)
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * Math.PI) / 3
      const leg = mesh(g, 'rod', lampMetal, 0.14 * Math.sin(a), 0.14, 0.14 * Math.cos(a), 0.015, 0.39, 0.015)
      leg.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        new T.Vector3(-Math.sin(a), 1, -Math.cos(a)).normalize(),
      )
    }
  }
  function fixture(g, o, shadow) {
    stand(g, o.h)
    const body = new T.Group()
    body.position.y = o.h
    body.rotation.x = rad(o.tilt)
    g.add(body)
    const w = o.kind === 'tube' ? 0.08 : o.kind === 'spot' ? 0.23 : 0.64
    const h = o.kind === 'tube' ? 0.85 : o.kind === 'spot' ? 0.23 : 0.42
    mesh(body, 'cube', lampMetal, 0, 0, 0.09, w, h, 0.16)
    mesh(body, 'cube', o.on ? '#f4e7cc' : '#7d8584', 0, 0, -0.005, w * 0.94, h * 0.94, 0.022)
    if (!o.on || !o.power) return
    const color = kelvinColor(o.kelvin).multiply(new T.Color(o.gel))
    const lamp = new T.SpotLight(
      color,
      (o.power * (o.lux1m || 2700)) / 10000,
      0,
      rad(o.beam / 2),
      o.kind === 'spot' ? 0.18 : 0.7,
      2,
    )
    lamp.position.set(0, 0, -0.04)
    lamp.target.position.set(0, 0, -1)
    if (shadow) {
      lamp.castShadow = true
      lamp.shadow.mapSize.set(1024, 1024)
      lamp.shadow.camera.near = 0.05
      lamp.shadow.camera.far = 60
      lamp.shadow.radius = o.kind === 'soft' ? 4 : o.kind === 'panel' ? 2.5 : 1
      lamp.shadow.bias = -0.00015
      lamp.shadow.normalBias = 0.003
    }
    body.add(lamp, lamp.target)
  }
  function equipment(g, o) {
    const w = o.width,
      h = o.height
    if (o.kind === 'box') return mesh(g, 'cube', '#bc9682', 0, o.h + h / 2, 0, w, h, w)
    if (o.kind === 'window' || o.kind === 'door') {
      const c = o.kind === 'door' ? '#997a60' : '#a7b2b9'
      for (const side of [-1, 1]) mesh(g, 'cube', c, (side * w) / 2, o.h + h / 2, 0, 0.07, h, 0.12)
      mesh(g, 'cube', c, 0, o.h + h, 0, w + 0.07, 0.07, 0.12)
      if (o.kind === 'window') for (const y of [0, h / 2]) mesh(g, 'cube', c, 0, o.h + y, 0, w, 0.05, 0.12)
    } else if (o.kind === 'diffusion' || o.kind === 'bounce') {
      stand(g, o.h)
      const m = mesh(g, 'cube', '#e4e3db', 0, o.h + h / 2, 0, w, h, 0.026)
      if (o.kind === 'diffusion') {
        if (!materials.has('silk')) {
          const silk = material('#e8e7dd').clone()
          silk.transparent = true
          silk.opacity = 0.48
          silk.depthWrite = false
          materials.set('silk', silk)
        }
        m.material = materials.get('silk')
        m.castShadow = false
      }
    } else if (o.kind === 'truss') {
      for (const y of [o.h, o.h + h])
        for (const z of [-h / 2, h / 2])
          mesh(g, 'rod', '#848d8f', 0, y, z, 0.024, w, 0.024).rotation.z = Math.PI / 2
      const n = Math.ceil(w / 0.32)
      for (let i = 0; i < n; i++)
        mesh(
          g,
          'rod',
          '#848d8f',
          -w / 2 + ((i + 0.5) * w) / n,
          o.h + h / 2,
          0,
          0.016,
          Math.hypot(w / n, h),
          0.016,
        ).rotation.z = (i % 2 ? 1 : -1) * Math.atan2(w / n, h)
    } else if (['flag', 'wall', 'backdrop'].includes(o.kind)) {
      if (o.kind === 'flag') stand(g, o.h)
      mesh(
        g,
        'cube',
        { flag: '#101215', wall: '#a9a49c', backdrop: '#52616b' }[o.kind],
        0,
        o.h + h / 2,
        0,
        w,
        h,
        0.075,
      )
    } else if (o.kind === 'camera') {
      if (o.mount !== 'hand') stand(g, o.h)
      if (o.mount === 'dolly') {
        mesh(g, 'cube', '#5d6264', 0, 0.12, 0, 0.66, 0.09, 0.74)
        for (const side of [-1, 1]) {
          mesh(g, 'cube', '#888b88', side * 0.26, 0.02, 0, 0.035, 0.028, 2.8)
          for (const z of [-0.25, 0.25])
            mesh(g, 'rod', '#1f2426', side * 0.26, 0.085, z, 0.066, 0.047, 0.066).rotation.z = Math.PI / 2
        }
      }
      if (o.mount === 'slider') mesh(g, 'cube', '#41494c', 0, o.h - 0.1, 0, 1.1, 0.05, 0.12)
      if (o.mount === 'jib')
        mesh(g, 'cube', '#48535a', 0, o.h - 0.1, 0.8, 0.075, 0.095, 1.8).rotation.x = 0.15
      mesh(g, 'cube', '#26333b', 0, o.h, 0, 0.24, 0.16, 0.15)
      mesh(g, 'rod', '#1c232b', 0, o.h, -0.12, 0.061, 0.12, 0.061).rotation.x = Math.PI / 2
    } else if (supply(o)) mesh(g, 'cube', '#474c40', 0, o.h + 0.088, 0, 0.25, 0.175, 0.19)
  }
  function reflected(panel, items) {
    const center = { ...panel, h: panel.h + panel.height / 2 }
    const direction = rad(panel.yaw),
      color = new T.Color(0)
    let sum = 0
    for (const o of items.filter(light)) {
      const dx = o.x - panel.x,
        dz = o.z - panel.z
      const facing = Math.max(
        0,
        (dx * Math.sin(direction) - dz * Math.cos(direction)) / Math.max(0.15, Math.hypot(dx, dz)),
      )
      const incident = beamAt(o, center) * facing
      color.add(kelvinColor(o.kelvin).multiply(new T.Color(o.gel)).multiplyScalar(incident))
      sum += incident
    }
    return sum > 0.0001
      ? { color: color.multiplyScalar(1 / sum).getHex(), power: sum * panel.width * panel.height * 4 }
      : null
  }
  function throughSilk(o, items) {
    const yaw = rad(o.yaw),
      tilt = rad(o.tilt),
      dx = Math.sin(yaw) * Math.cos(tilt),
      dz = -Math.cos(yaw) * Math.cos(tilt)
    for (const p of items.filter((i) => i.kind === 'diffusion')) {
      const a = rad(p.yaw),
        nx = Math.sin(a),
        nz = -Math.cos(a)
      const dot = dx * nx + dz * nz
      if (Math.abs(dot) < 0.005) continue
      const d = ((p.x - o.x) * nx + (p.z - o.z) * nz) / dot
      const h = o.h + d * Math.sin(tilt)
      if (
        d > 0 &&
        h >= p.h &&
        h <= p.h + p.height &&
        Math.hypot(o.x + d * dx - p.x, o.z + d * dz - p.z) <= p.width / 2
      )
        return { ...o, power: o.power * 0.55, beam: Math.min(150, o.beam * 1.4) }
    }
    return o
  }
  const nodes = new Map()
  let floorKey = '',
    floor,
    grid,
    roomSource,
    roomMesh
  function discard(entry) {
    entry.group.traverse((n) => {
      if (n.isSpotLight) n.dispose()
    })
    stage.remove(entry.group)
  }
  function update(s) {
    lastScene = s
    ambient.intensity = s.ambient ?? 0.24
    if (s.room !== roomSource) {
      if (roomMesh) {
        stage.remove(roomMesh)
        roomMesh.geometry.dispose()
        roomMesh.material.dispose()
        roomMesh = null
      }
      roomSource = s.room
      if (roomSource) {
        const geometry = new T.BufferGeometry()
        geometry.setAttribute('position', new T.Float32BufferAttribute(roomSource.vertices, 3))
        geometry.setIndex(roomSource.faces)
        geometry.computeVertexNormals()
        roomMesh = new T.Mesh(
          geometry,
          new T.MeshStandardMaterial({ color: '#ada9a1', roughness: 0.94, side: T.DoubleSide }),
        )
        roomMesh.position.y = 0.006
        roomMesh.castShadow = roomMesh.receiveShadow = true
        stage.add(roomMesh)
      }
    }
    const nextFloor = [s.width, s.depth, mode].join('/')
    if (nextFloor !== floorKey) {
      floorKey = nextFloor
      if (floor) stage.remove(floor)
      if (grid) {
        stage.remove(grid)
        grid.geometry.dispose()
        grid.material.dispose()
        grid = null
      }
      floor = mesh(stage, 'cube', '#686766', 0, -0.061, 0, s.width, 0.12, s.depth)
      if (mode === 'orbit') {
        const size = Math.max(s.width, s.depth)
        grid = new T.GridHelper(size, Math.ceil(size), 0x60696c, 0x444c50)
        grid.position.y = 0.004
        stage.add(grid)
      }
    }
    const active =
      s.items.find((o) => o.kind === 'camera' && o.id === s.activeCamera) ||
      s.items.find((o) => o.kind === 'camera')
    activeCamera = active
    const visible = new Set()
    hasCamera = Boolean(active)
    let shadowCount = 0
    for (const o of s.items) {
      if (['note', 'measure', 'meter'].includes(o.kind)) continue
      const shadow = light(o) && o.on && o.power > 0 && shadowCount++ < 5
      const hiddenCamera = o === active && mode === 'camera'
      const source = light(o) ? throughSilk(o, s.items) : o
      const bounce = o.kind === 'bounce' ? reflected(o, s.items) : null
      const key = JSON.stringify([
        source.power,
        source.beam,
        source.kind,
        bounce,
        o.kind,
        o.lux1m,
        o.mount,
        o.h,
        o.width,
        o.height,
        o.beam,
        o.power,
        o.tilt,
        o.kelvin,
        o.gel,
        o.on,
        shadow,
        hiddenCamera,
        o.kind === 'person' && Boolean(head),
      ])
      let entry = nodes.get(o.id)
      if (entry?.key !== key) {
        if (entry) discard(entry)
        const g = new T.Group()
        if (o.kind === 'person') person(g)
        else if (light(o)) fixture(g, source, shadow)
        else if (!hiddenCamera) equipment(g, o)
        if (bounce) {
          const lamp = new T.SpotLight(bounce.color, bounce.power, 0, rad(65), 0.85, 2)
          lamp.position.set(0, o.h + o.height / 2, -0.05)
          lamp.target.position.set(0, lamp.position.y, -1)
          g.add(lamp, lamp.target)
        }
        entry = { key, group: g }
        nodes.set(o.id, entry)
        stage.add(g)
      }
      visible.add(o.id)
      entry.group.position.set(o.x, o.kind === 'person' ? o.h : 0, o.z)
      entry.group.rotation.y = -rad(o.yaw) + (o.kind === 'person' ? Math.PI : 0)
      if (o === active) {
        cam.position.set(o.x, o.h, o.z)
        cam.rotation.order = 'YXZ'
        cam.rotation.set(rad(o.tilt), -rad(o.yaw), 0, 'YXZ')
        cam.fov = (2 * Math.atan(20.25 / (2 * o.lens)) * 180) / Math.PI
      }
    }
    for (const [id, entry] of nodes)
      if (!visible.has(id)) {
        discard(entry)
        nodes.delete(id)
      }
    balance.install()
    request()
  }
  function draw() {
    queued = false
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    if (
      canvas.width !== Math.floor(w * renderer.getPixelRatio()) ||
      canvas.height !== Math.floor(h * renderer.getPixelRatio())
    )
      renderer.setSize(w, h, false)
    const eye = mode === 'orbit' ? orbitCam : cam
    eye.aspect = w / h
    eye.updateProjectionMatrix()
    if (mode === 'camera' && !hasCamera) renderer.clear()
    else balance.draw(eye, mode === 'camera' ? activeCamera?.wb?.held?.gains : null)
    if (!balancePanel?.open(lastScene) || !activeCamera || !lastScene) return
    // Both takes use the active camera even when the main monitor is orbiting the set.
    cam.aspect = 16 / 9
    cam.updateProjectionMatrix()
    const fixtureGroup = nodes.get(activeCamera.id)?.group
    if (fixtureGroup) fixtureGroup.visible = false
    if (grid) grid.visible = false
    const oldUpdates = renderer.shadowMap.autoUpdate
    try {
      renderer.shadowMap.autoUpdate = false
      const { source, point } = balancePanel.references(lastScene, activeCamera)
      const key = keyReading(source)
      const mixed = balance.measure(cam, point, canvas.width, Math.round((canvas.width * 9) / 16))
      for (const [slot, value] of [
        ['key', key],
        ['mixed', mixed],
      ]) {
        balance.draw(cam, value?.gains)
        balancePanel.capture(slot, canvas)
      }
      balancePanel.report(lastScene, activeCamera, key, mixed)
    } finally {
      renderer.shadowMap.autoUpdate = oldUpdates
      if (fixtureGroup) fixtureGroup.visible = true
      if (grid) grid.visible = true
      eye.aspect = w / h
      eye.updateProjectionMatrix()
      balance.draw(eye, mode === 'camera' ? activeCamera.wb?.held?.gains : null)
    }
  }
  function request() {
    if (!queued) {
      queued = true
      requestAnimationFrame(draw)
    }
  }
  controls.addEventListener('change', request)
  controls.enabled = false
  new ResizeObserver(request).observe(canvas)
  return {
    update,
    draw,
    setMode(value) {
      mode = value
      controls.enabled = value === 'orbit'
      if (lastScene) update(lastScene)
    },
  }
}
