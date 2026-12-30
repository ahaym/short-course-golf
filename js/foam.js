// Calibration for Almost Golf limited-flight balls, fit on R10 sessions
// from 2026-12-30 (PW and 8-iron) so compensated shots reproduce Mark's
// real-ball carries: PW ~115 yd off a ~72 mph read, 8-iron ~140 off ~85.
// The needed boost falls as ball speed rises — a real ball's COR drops
// with impact speed while the foam ball's barely changes, so the gap
// narrows on faster shots. The strength slider sets the boost at 72 mph;
// each mph above that costs 0.52 points of boost, each below adds them.
// Spin passes through exactly as measured. The old modeled-spin blend
// moved spin by at most ~±400 rpm on these sessions (the reads swing by
// thousands) and changed neither the needed boost nor the dispersion.
function compensatedSpeed(mph, strength) {
  const boost = Math.max(0, strength - 0.52 * (mph - 72)) / 100
  return mph * (1 + boost)
}

function compensateFoam(input, strength) {
  return {...input, speed: compensatedSpeed(input.speed, strength)}
}

function setupFoamControls() {
  const enabled = document.getElementById('foam')
  const strength = document.getElementById('strength')
  const key = 'golf.foam'
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    enabled.checked = saved?.enabled === true
    // v2: strength changed meaning (boost at 72 mph, not a tapered max),
    // so only honor a strength saved by this version.
    if (saved?.v === 2 && Number.isFinite(saved?.strength)) {
      strength.value = saved.strength
    }
  } catch {
    // Storage may be unavailable in private browsing or over file://.
  }

  function render() {
    document.getElementById('foamOptions').hidden = !enabled.checked
    document.getElementById('boost').textContent = strength.value + '%'
    const examples = [60, 72, 85, 100].map(speed =>
      speed + ' → ' + compensatedSpeed(speed, strength.valueAsNumber).toFixed(1))
    document.getElementById('foamPreview').textContent =
      'R10 and Ball speed only · mph\n' + examples.join('  ·  ')
  }

  function save() {
    render()
    try {
      localStorage.setItem(key, JSON.stringify({
        v: 2,
        enabled: enabled.checked,
        strength: strength.valueAsNumber
      }))
    } catch {
      // The setting still applies for this page.
    }
  }
  enabled.onchange = save
  strength.oninput = save
  render()
}
