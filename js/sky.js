// Procedural sky dome with multi-octave fBm backlit clouds and dynamic lighting presets.
const SKY_PRESETS = {
 clear: {
  label: 'Clear Day',
  zenith: [38, 104, 182], mid: [110, 174, 226], horizon: [224, 239, 249], ground: [130, 156, 128],
  sunColor: 0xfff6df, sunIntensity: 2.4, sunAz: 205, sunEl: 48,
  hemiSky: 0xf4f9ff, hemiGround: 0x5d7442, hemiIntensity: 1.55,
  fog: 0xd0e3ef, fogDensity: 0.00038,
  waterColor: 0x1b4d63, waterSpec: 0xd8f0ff,
  cloudCover: 0.44, cloudDark: [152, 175, 198], cloudLight: [255, 255, 252], cloudRim: [255, 250, 232],
  sunGlow: [255, 248, 218], sunBurst: 0.55, dusk: false
 },
 golden: {
  label: 'Golden Hour',
  zenith: [46, 86, 138], mid: [132, 144, 168], horizon: [255, 206, 122], ground: [98, 106, 72],
  sunColor: 0xffce7c, sunIntensity: 2.55, sunAz: 282, sunEl: 14,
  hemiSky: 0xffe6bd, hemiGround: 0x5c7542, hemiIntensity: 1.52,
  fog: 0xe6be8c, fogDensity: 0.00030,
  waterColor: 0x1e4c62, waterSpec: 0xffe6a6,
  cloudCover: 0.56, cloudDark: [68, 74, 94], cloudLight: [236, 186, 134], cloudRim: [255, 244, 190],
  sunGlow: [255, 246, 196], sunBurst: 1.0, dusk: false
 },
 morning: {
  label: 'Crisp Morning',
  zenith: [66, 126, 188], mid: [148, 192, 224], horizon: [246, 232, 206], ground: [122, 142, 116],
  sunColor: 0xffebd0, sunIntensity: 2.25, sunAz: 96, sunEl: 20,
  hemiSky: 0xf2f7ff, hemiGround: 0x566f46, hemiIntensity: 1.48,
  fog: 0xd8e3e6, fogDensity: 0.00046,
  waterColor: 0x235264, waterSpec: 0xfff0cc,
  cloudCover: 0.42, cloudDark: [146, 166, 188], cloudLight: [252, 244, 232], cloudRim: [255, 242, 210],
  sunGlow: [255, 238, 198], sunBurst: 0.68, dusk: false
 },
 overcast: {
  label: 'NJ Overcast',
  zenith: [106, 122, 136], mid: [152, 166, 178], horizon: [204, 212, 218], ground: [104, 116, 102],
  sunColor: 0xe6ecf2, sunIntensity: 1.25, sunAz: 185, sunEl: 54,
  hemiSky: 0xdce4ec, hemiGround: 0x4c5c42, hemiIntensity: 1.72,
  fog: 0xbfc9d0, fogDensity: 0.00062,
  waterColor: 0x2f4854, waterSpec: 0xd6e0e8,
  cloudCover: 0.78, cloudDark: [112, 124, 136], cloudLight: [212, 218, 224], cloudRim: [236, 240, 244],
  sunGlow: [235, 240, 244], sunBurst: 0.25, dusk: false
 },
 sunset: {
  label: 'Sunset Dusk',
  zenith: [26, 42, 82], mid: [102, 72, 112], horizon: [250, 142, 76], ground: [56, 48, 54],
  sunColor: 0xff9c54, sunIntensity: 2.15, sunAz: 286, sunEl: 6.5,
  hemiSky: 0xc89ab0, hemiGround: 0x45523b, hemiIntensity: 1.24,
  fog: 0xa67474, fogDensity: 0.00038,
  waterColor: 0x1d3b52, waterSpec: 0xffbe7e,
  cloudCover: 0.58, cloudDark: [46, 44, 72], cloudLight: [204, 122, 102], cloudRim: [255, 212, 138],
  sunGlow: [255, 212, 138], sunBurst: 0.95, dusk: true
 }
}

function createSky(scene, sun, hemi, course, radius, bearing = 0) {
 const T = THREE
 const W = 640, H = 320
 const canvas = document.createElement('canvas')
 canvas.width = W
 canvas.height = H
 const ctx = canvas.getContext('2d')
 const img = ctx.createImageData(W, H)
 const texture = new T.CanvasTexture(canvas)
 texture.colorSpace = T.SRGBColorSpace
 texture.minFilter = T.LinearFilter
 texture.magFilter = T.LinearFilter

 const dome = new T.Mesh(
  new T.SphereGeometry(radius, 48, 28),
  new T.MeshBasicMaterial({ map: texture, side: T.BackSide, fog: false, depthWrite: false })
 )
 dome.renderOrder = -1
 scene.add(dome)

 // Seamless periodic 2D hash + multi-octave fBm noise for billowing clouds.
 function hash2(ix, iy, px) {
  const x = ((ix % px) + px) % px
  let n = (Math.imul(x, 374761393) + Math.imul(iy, 668265263)) | 0
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
 }

 function vnoise(x, y, px) {
  const ix = Math.floor(x), iy = Math.floor(y)
  const fx = x - ix, fy = y - iy
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy)
  const a = hash2(ix, iy, px), b = hash2(ix + 1, iy, px)
  const c = hash2(ix, iy + 1, px), d = hash2(ix + 1, iy + 1, px)
  return (a + (b - a) * ux) * (1 - uy) + (c + (d - c) * ux) * uy
 }

 function fbm(u, v) {
  let sum = 0, amp = 0.52, freq = 5
  for (let o = 0; o < 5; o++) {
   sum += amp * vnoise(u * freq + o * 1.7, v * freq + o * 3.1, freq)
   freq *= 2
   amp *= 0.52
  }
  return sum
 }

 // Precompute dramatic billowing cloud density & crisp cumulus detail once per session.
 const cloudBase = new Float32Array(W * H)
 const cloudDetail = new Float32Array(W * H)
 for (let y = 0; y < H; y++) {
  const v = y / H
  if (v > 0.54) continue
  const elev = Math.max(0.01, 0.505 - v)
  // Stretch clouds dramatically across the 4-35 deg viewing band above the horizon.
  const perspV = Math.pow(elev * 2, 0.52) * 2.5
  for (let x = 0; x < W; x++) {
   const u = x / W
   const wx = (fbm(u + 0.13, perspV * 0.55) - 0.5) * 0.16
   const wy = (fbm(u + 0.57, perspV * 0.55 + 0.3) - 0.5) * 0.28
   const n = fbm(u + wx, perspV + wy)
   // Billow shaping: widen contrast around 0.5 so clear golden sky breaks open between storm clouds.
   const billow = 0.5 + (n - 0.5) * 2.1
   const idx = y * W + x
   cloudBase[idx] = Math.min(1, Math.max(0, billow))
   cloudDetail[idx] = vnoise((u + wx) * 20, (perspV + wy) * 20, 20)
  }
 }

 const listeners = []
 let current = null
 const lerp = (a, b, t) => a + (b - a) * t
 const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]

 function paint(p, shortCourse) {
  const d = img.data
  const sunElRad = p.sunEl * Math.PI / 180
  // Sun is painted at u = 0.5 (phi = PI, +X direction); dome.rotation.y aims +X at sunDir.
  const sx = Math.cos(sunElRad), sy = Math.sin(sunElRad), sz = 0
  const thresh = 0.96 - p.cloudCover * 0.72

  for (let y = 0; y < H; y++) {
   const v = y / H
   const theta = v * Math.PI // 0 at zenith (+Y), PI/2 at horizon, PI at nadir
   const sinT = Math.sin(theta), cosT = Math.cos(theta)

   // Base sky gradient.
   let skyR, skyG, skyB
   if (v < 0.28) {
    const t = Math.pow(v / 0.28, 0.85)
    ;[skyR, skyG, skyB] = mix3(p.zenith, p.mid, t)
   } else if (v < 0.505) {
    const t = Math.pow((v - 0.28) / 0.225, 1.25)
    ;[skyR, skyG, skyB] = mix3(p.mid, p.horizon, t)
   } else if (v < 0.56) {
    const t = (v - 0.505) / 0.055
    ;[skyR, skyG, skyB] = mix3(p.horizon, p.ground, t)
   } else {
    ;[skyR, skyG, skyB] = p.ground
   }

   const horizFade = v < 0.505 ? Math.min(1, Math.max(0, (0.502 - v) / 0.038)) : 0
   const zenithFade = v < 0.08 ? v / 0.08 : 1

   for (let x = 0; x < W; x++) {
    const u = x / W
    const phi = u * Math.PI * 2
    const vx = -Math.cos(phi) * sinT
    const vy = cosT
    const vz = Math.sin(phi) * sinT
    const cosSun = Math.max(0, vx * sx + vy * sy + vz * sz)

    // Atmospheric Mie sun scatter & blazing horizon sun burst.
    const wideGlow = Math.pow(cosSun, 4.5) * 0.52 * p.sunBurst
    const tightGlow = Math.pow(cosSun, 36) * 0.92 * p.sunBurst
    const disc = Math.pow(cosSun, 520) * (p.cloudCover < 0.72 ? 1.5 : 0.35) * p.sunBurst
    const sunMix = Math.min(1, wideGlow + tightGlow)

    let r = lerp(skyR, p.sunGlow[0], sunMix) + disc * 255
    let g = lerp(skyG, p.sunGlow[1], sunMix) + disc * 246
    let b = lerp(skyB, p.sunGlow[2], sunMix) + disc * 210

    // Volumetric-lit multi-octave fBm clouds above horizon.
    if (horizFade > 0.001) {
     const idx = y * W + x
     const raw = cloudBase[idx]
     const c = Math.max(0, (raw - thresh) / Math.max(0.12, 1 - thresh))
     if (c > 0.001) {
      const density = Math.min(1, Math.pow(c, 0.78) * 1.42)
      const alpha = Math.min(0.94, density * horizFade * (0.68 + 0.32 * zenithFade))
      // Strong dark storm-cloud cores contrasted against blazing molten-gold undersides & edges!
      const coreDark = Math.min(1, Math.pow(c, 1.15) * 1.35)
      const edgeRim = Math.pow(1 - Math.min(1, c * 1.05), 1.45) * (0.55 + 1.05 * Math.pow(cosSun, 1.8))
      const underLit = Math.min(1, Math.pow(Math.max(0, 1 - (0.502 - v) * 4.5), 1.6) * 0.82 + Math.pow(cosSun, 2.6) * 0.9)
      const detail = cloudDetail[idx]

      let cr = lerp(p.cloudLight[0], p.cloudDark[0], coreDark * (0.94 - 0.28 * underLit))
      let cg = lerp(p.cloudLight[1], p.cloudDark[1], coreDark * (0.94 - 0.28 * underLit))
      let cb = lerp(p.cloudLight[2], p.cloudDark[2], coreDark * (0.90 - 0.22 * underLit))

      // Molten gold / silver-lining rim glow facing the sun.
      const rim = Math.min(1, (edgeRim + underLit * 0.45 * (1 - coreDark * 0.6)) * (0.55 + 0.45 * detail) * p.sunBurst)
      cr = lerp(cr, p.cloudRim[0], rim)
      cg = lerp(cg, p.cloudRim[1], rim)
      cb = lerp(cb, p.cloudRim[2], rim)

      // Extra blazing glow where sun punches through thin clouds near horizon.
      const punch = tightGlow * (1 - coreDark * 0.55)
      cr += punch * 140
      cg += punch * 115
      cb += punch * 62

      r = lerp(r, cr, alpha)
      g = lerp(g, cg, alpha)
      b = lerp(b, cb, alpha)
     }
    }

    const o = (y * W + x) * 4
    d[o] = Math.min(255, Math.max(0, r))
    d[o + 1] = Math.min(255, Math.max(0, g))
    d[o + 2] = Math.min(255, Math.max(0, b))
    d[o + 3] = 255
   }
  }
  ctx.putImageData(img, 0, 0)
  texture.needsUpdate = true

  // Align sun DirectionalLight and dome rotation to real compass bearing.
  const el = sunElRad
  const relAz = (p.sunAz - bearing) * Math.PI / 180
  const dx = Math.cos(el) * Math.sin(relAz)
  const dy = Math.sin(el)
  const dz = -Math.cos(el) * Math.cos(relAz)
  sun.position.set(dx * 240, dy * 240, dz * 240)
  sun.color.setHex(p.sunColor)
  sun.intensity = p.sunIntensity
  dome.rotation.y = Math.atan2(-dz, dx)

  hemi.color.setHex(p.hemiSky)
  hemi.groundColor.setHex(p.hemiGround)
  hemi.intensity = p.hemiIntensity

  const fogColor = p.fog
  scene.background = new T.Color(fogColor)
  const density = shortCourse ? p.fogDensity * 3.0 : p.fogDensity
  if (scene.fog) {
   scene.fog.color.setHex(fogColor)
   scene.fog.density = density
  } else {
   scene.fog = new T.FogExp2(fogColor, density)
  }
 }

 function resolve(id) {
  const key = id && id !== 'auto' && SKY_PRESETS[id] ? id : (course.defaultSky || 'clear')
  const base = SKY_PRESETS[key] || SKY_PRESETS.clear
  if ((!id || id === 'auto') && course.sky && !course.defaultSky) {
   const toRgb = hex => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255]
   const skyRgb = toRgb(course.sky), fogRgb = toRgb(course.fog ?? course.sky)
   return { ...base, zenith: skyRgb, mid: skyRgb, horizon: fogRgb, fog: course.fog ?? course.sky }
  }
  return base
 }

 function apply(id, shortCourse = false) {
  current = resolve(id)
  paint(current, shortCourse)
  for (const fn of listeners) fn(current)
 }

 function onChange(fn) {
  listeners.push(fn)
  if (current) fn(current)
 }

 return { dome, apply, onChange, get current() { return current } }
}
