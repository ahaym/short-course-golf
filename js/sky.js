// Procedural sky dome and lighting presets.
const SKY_PRESETS = {
 clear: {
  label: 'Clear Day',
  zenith: '#2c6fb8', mid: '#78b4e3', horizon: '#dcecf6', ground: '#9db89a',
  sunColor: 0xfff5dc, sunIntensity: 2.35, sunAz: 205, sunEl: 50,
  hemiSky: 0xfffef5, hemiGround: 0x8ea465, hemiIntensity: 1.72,
  fog: 0xd4e5ee, fogDensity: 0.00055,
  cloudAlpha: 0.38, cloudColor: '#ffffff', cloudShadow: '#c7d9ea',
  sunDisc: '#fffbe8', sunGlow: 'rgba(255,244,205,0.45)', dusk: false
 },
 golden: {
  label: 'Golden Hour',
  zenith: '#2d4f84', mid: '#8e7794', horizon: '#f6b376', ground: '#8c6e58',
  sunColor: 0xffc07a, sunIntensity: 2.45, sunAz: 256, sunEl: 13,
  hemiSky: 0xffe0b8, hemiGround: 0x7b6a4f, hemiIntensity: 1.45,
  fog: 0xe6b994, fogDensity: 0.00068,
  cloudAlpha: 0.48, cloudColor: '#ffe0b5', cloudShadow: '#9e7784',
  sunDisc: '#fff3c4', sunGlow: 'rgba(255,180,95,0.68)', dusk: false
 },
 morning: {
  label: 'Crisp Morning',
  zenith: '#4c86c0', mid: '#9bc4e2', horizon: '#f2e8d9', ground: '#95ab8e',
  sunColor: 0xffedd0, sunIntensity: 2.15, sunAz: 96, sunEl: 22,
  hemiSky: 0xf4f9ff, hemiGround: 0x849b76, hemiIntensity: 1.65,
  fog: 0xdbe5e8, fogDensity: 0.00072,
  cloudAlpha: 0.32, cloudColor: '#fff9ef', cloudShadow: '#b9cadb',
  sunDisc: '#fff9df', sunGlow: 'rgba(255,232,185,0.52)', dusk: false
 },
 overcast: {
  label: 'NJ Overcast',
  zenith: '#7a8a98', mid: '#a2b0bc', horizon: '#cfd7dd', ground: '#7f8c7a',
  sunColor: 0xe6ecf2, sunIntensity: 1.15, sunAz: 185, sunEl: 58,
  hemiSky: 0xdce4ec, hemiGround: 0x6f7f62, hemiIntensity: 1.85,
  fog: 0xc2ccd3, fogDensity: 0.00088,
  cloudAlpha: 0.72, cloudColor: '#e3e8ec', cloudShadow: '#8d9ba6',
  sunDisc: '#eef2f5', sunGlow: 'rgba(235,240,245,0.22)', dusk: false
 },
 sunset: {
  label: 'Sunset Dusk',
  zenith: '#182447', mid: '#563c6b', horizon: '#e87954', ground: '#3e3545',
  sunColor: 0xff8c52, sunIntensity: 1.75, sunAz: 278, sunEl: 5.5,
  hemiSky: 0x9c7ea6, hemiGround: 0x45403c, hemiIntensity: 1.18,
  fog: 0x8a6472, fogDensity: 0.00075,
  cloudAlpha: 0.55, cloudColor: '#ffb184', cloudShadow: '#49375a',
  sunDisc: '#ffd89a', sunGlow: 'rgba(255,126,64,0.75)', dusk: true
 }
}

function createSky(scene, sun, hemi, course, radius, bearing = 0) {
 const T = THREE
 const canvas = document.createElement('canvas')
 canvas.width = 1024
 canvas.height = 512
 const ctx = canvas.getContext('2d')
 const texture = new T.CanvasTexture(canvas)
 texture.colorSpace = T.SRGBColorSpace
 const dome = new T.Mesh(
  new T.SphereGeometry(radius, 40, 24),
  new T.MeshBasicMaterial({ map: texture, side: T.BackSide, fog: false, depthWrite: false })
 )
 dome.renderOrder = -1
 scene.add(dome)

 const listeners = []
 let current = null

 function paint(p, shortCourse) {
  const w = canvas.width, h = canvas.height, hor = h * 0.52
  const grad = ctx.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0.0, p.zenith)
  grad.addColorStop(0.28, p.mid)
  grad.addColorStop(0.50, p.horizon)
  grad.addColorStop(0.56, p.ground)
  grad.addColorStop(1.0, p.ground)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  // Sun halo and disc anchored at u = 0.5 (+X in SphereGeometry), then rotated via dome.rotation.y.
  const sunX = w * 0.5
  const sunY = h * (0.5 - p.sunEl / 180)
  const glowR = p.sunEl < 18 ? 195 : 135
  const glow = ctx.createRadialGradient(sunX, sunY, 3, sunX, sunY, glowR)
  glow.addColorStop(0, p.sunGlow)
  glow.addColorStop(0.35, p.sunGlow.replace(/[\d.]+\)$/, '0.18)'))
  glow.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = glow
  ctx.fillRect(sunX - glowR, Math.max(0, sunY - glowR), glowR * 2, glowR * 2)

  if (p.cloudAlpha < 0.65) {
   ctx.fillStyle = p.sunDisc
   ctx.beginPath()
   ctx.arc(sunX, sunY, p.sunEl < 16 ? 11 : 8, 0, Math.PI * 2)
   ctx.fill()
  }

  // Deterministic layered clouds with subtle underside shading.
  const rand = d3.randomLcg(0.618)
  const R = (a, b) => a + (b - a) * rand()
  const count = p.cloudAlpha > 0.6 ? 68 : 34
  for (let i = 0; i < count; i++) {
   const cx = R(0, w)
   const cy = R(h * 0.08, hor - 16)
   const distHor = 1 - (hor - cy) / hor
   const rx = R(28, 95) * (0.65 + 0.8 * distHor)
   const ry = R(7, 22) * (1 - 0.45 * distHor)
   const puffs = 3 + Math.floor(R(0, 4))
   for (let k = 0; k < puffs; k++) {
    const px = cx + R(-rx * 0.65, rx * 0.65)
    const py = cy + R(-ry * 0.45, ry * 0.45)
    const prx = rx * R(0.4, 0.8)
    const pry = ry * R(0.45, 0.85)
    for (const shift of [-w, 0, w]) {
     if (px + shift + prx < 0 || px + shift - prx > w) continue
     ctx.save()
     ctx.globalAlpha = p.cloudAlpha * R(0.35, 0.85)
     ctx.fillStyle = p.cloudShadow
     ctx.beginPath()
     ctx.ellipse(px + shift, py + pry * 0.25, prx, pry * 0.82, 0, 0, Math.PI * 2)
     ctx.fill()
     ctx.fillStyle = p.cloudColor
     ctx.beginPath()
     ctx.ellipse(px + shift, py - pry * 0.12, prx * 0.94, pry * 0.78, 0, 0, Math.PI * 2)
     ctx.fill()
     ctx.restore()
    }
   }
  }
  texture.needsUpdate = true

  // Align sun DirectionalLight and dome rotation to real compass bearing.
  const el = p.sunEl * Math.PI / 180
  const relAz = (p.sunAz - bearing) * Math.PI / 180
  const dx = Math.cos(el) * Math.sin(relAz)
  const dy = Math.sin(el)
  const dz = -Math.cos(el) * Math.cos(relAz)
  sun.position.set(dx * 220, dy * 220, dz * 220)
  sun.color.setHex(p.sunColor)
  sun.intensity = p.sunIntensity
  dome.rotation.y = Math.atan2(-dz, dx)

  hemi.color.setHex(p.hemiSky)
  hemi.groundColor.setHex(p.hemiGround)
  hemi.intensity = p.hemiIntensity

  const fogColor = p.fog
  scene.background = new T.Color(fogColor)
  const density = shortCourse ? p.fogDensity * 2.4 : p.fogDensity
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
  // Respect course-specific default tint when using 'auto' on courses with explicit sky/fog (e.g. Tideline).
  if ((!id || id === 'auto') && course.sky && !course.defaultSky) {
   const skyHex = '#' + course.sky.toString(16).padStart(6, '0')
   const fogHex = '#' + (course.fog ?? course.sky).toString(16).padStart(6, '0')
   return { ...base, zenith: skyHex, mid: skyHex, horizon: fogHex, fog: course.fog ?? course.sky }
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
