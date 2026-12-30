// Calibration for Almost Golf limited-flight balls: the foam ball's
// impact deficit, corrected as a multiplier on ball speed that depends
// on launch angle, not ball speed.
//
//   adjusted = raw x R(launch)
//   R(launch) = max(1.21, 1 + strength/100 + 0.009 x (launch - 22.8))
//
// The 1.21 floor is the COR floor: (1 + 0.32) / (1 + 0.78) for the
// published CORs, corrected for the foam ball's mass advantage, says a
// real ball leaves about 21% faster even on a perfectly direct blow.
// No impact can need less. The slope is the obliquity term: the more
// glancing the blow (higher dynamic loft, proxied by launch), the more
// energy the foam absorbs tangentially instead of returning. Fit
// through the two R10 calibration anchors from 2026-12-30 at the
// default strength of 23: 8-iron (launch 22.8 deg) needs x1.229 and
// PW (30.2 deg) needs x1.296 to reproduce Mark's real-ball carries
// (~140 yd and ~115 yd). Ball speed itself gets no term: swing energy
// does not enter the deficit ratio, it only appeared to because speed
// was confounded with club in the calibration sessions. Longer clubs
// launch lower and sit on the floor, so the model cannot over-boost
// them. Spin passes through exactly as measured: the R10's spin reads
// are mostly estimates, and correcting from them would fit sensor
// noise for at most ~5 yards of carry.
function foamRatio(launch, strength) {
  return Math.max(1.21, 1 + strength / 100 + 0.009 * (launch - 22.8))
}

function compensatedSpeed(mph, launch, strength) {
  return mph * foamRatio(launch, strength)
}

function compensateFoam(input, strength) {
  return {...input, speed: compensatedSpeed(input.speed, input.launch, strength)}
}

function setupFoamControls() {
  const enabled = document.getElementById('foam')
  const strength = document.getElementById('strength')
  const key = 'golf.foam'
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    enabled.checked = saved?.enabled === true
    // v3: strength changed meaning again (boost at 23 deg launch under
    // the launch model, not boost at 72 mph), so only honor a strength
    // saved by this version.
    if (saved?.v === 3 && Number.isFinite(saved?.strength)) {
      strength.value = saved.strength
    }
  } catch {
    // Storage may be unavailable in private browsing or over file://.
  }

  function render() {
    document.getElementById('foamOptions').hidden = !enabled.checked
    document.getElementById('boost').textContent = strength.value + '%'
    const examples = [15, 23, 30, 35].map(launch =>
      launch + '° → ×' + foamRatio(launch, strength.valueAsNumber).toFixed(2))
    document.getElementById('foamPreview').textContent =
      'R10 and Ball speed only · multiplier by launch\n' + examples.join('  ·  ')
  }

  function save() {
    render()
    try {
      localStorage.setItem(key, JSON.stringify({
        v: 3,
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
