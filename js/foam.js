// Heuristic for limited-flight balls. The relative boost reaches half of
// the selected maximum at 80 mph and flattens out on faster swings.
function compensatedSpeed(mph, maxPercent) {
  const ratio = (mph / 80) ** 2
  return mph * (1 + maxPercent / 100 * ratio / (1 + ratio))
}

// Short-game heuristic, about 3,020 rpm at 31.7 mph and 33°.
// Bound the angle for unusual launches and cap only the modeled component.
function modeledSpin(mph, launch) {
  const degrees = Math.max(5, Math.min(50, launch))
  const rpm = 175 * mph * Math.sin(degrees * Math.PI / 180)
  return Math.min(12000, Math.round(rpm / 10) * 10)
}

function compensateFoam(input, boost, blend) {
  const speed = compensatedSpeed(input.speed, boost)
  const estimate = modeledSpin(speed, input.launch)
  const spin = input.spin + (estimate - input.spin) * (blend / 100)
  return {...input, speed, spin}
}

function setupFoamControls() {
  const enabled = document.getElementById('foam')
  const strength = document.getElementById('strength')
  const blend = document.getElementById('spinBlend')
  const key = 'golf.foam'
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    blend.value = Number.isFinite(saved?.spinBlend) ? saved.spinBlend : 75
    enabled.checked = saved?.enabled === true
    if (Number.isFinite(saved?.strength)) strength.value = saved.strength
  } catch {
    // Storage may be unavailable in private browsing or over file://.
  }

  function render() {
    document.getElementById('foamOptions').hidden = !enabled.checked
    document.getElementById('boost').textContent = strength.value + '%'
    document.getElementById('spinMix').textContent = blend.value + '%'
    const examples = [40, 80, 120].map(speed =>
      speed + ' → ' + compensatedSpeed(speed, strength.valueAsNumber).toFixed(1))
    document.getElementById('foamPreview').textContent =
      'R10 and Ball speed only · mph\n' + examples.join('  ·  ')
  }

  function save() {
    render()
    try {
      localStorage.setItem(key, JSON.stringify({
        enabled: enabled.checked,
        strength: strength.valueAsNumber,
        spinBlend: blend.valueAsNumber
      }))
    } catch {
      // The setting still applies for this page.
    }
  }
  enabled.onchange = save
  strength.oninput = save
  blend.oninput = save
  render()
}
