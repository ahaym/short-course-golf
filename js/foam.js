// Calibration for Almost Golf limited-flight balls: a bounded
// two-factor model. The foam ball's impact deficit is attributed to
// two mechanisms that the two 2026-12-30 R10 calibration anchors
// cannot tell apart, so each carries half the weight until the
// planned 3/4-swing 8-iron experiment estimates the split:
//
//   R(v, L) = 1.229 + 0.067 x [ w x S(xL) + (1 - w) x S(xv) ], w = 0.5
//   xL = (tan^2 L - tan^2 22.8) / (tan^2 30.2 - tan^2 22.8)
//   xv = (84.5 - v) / (84.5 - 72.0)
//
// Anchors, exact by construction: the 8-iron (84.5 mph, 22.8 deg)
// needs x1.229 and the PW (72.0 mph, 30.2 deg) needs x1.296 to
// reproduce Mark's real-ball carries (~140 / ~115 yd).
//
// Geometry term: tan^2 is the first-order feature of the oblique
// collision expansion, with launch standing in for spin loft. Note
// the pure tangential-velocity effect is capped near x1.24 at wedge
// departure angles (R_n / cos delta), so geometry alone cannot
// explain the PW anchor. Speed term: restitution depends on impact
// speed (measured for real balls in USGA data; foam is a nonlinear,
// dissipative material), and explaining the whole anchor gap needs
// the foam COR to move only 0.320 -> 0.252 between the two anchors.
// Neither mechanism earns 100% on current evidence.
//
// S() is the identity inside the calibration range and saturates
// smoothly outside it, so R stays within x1.209-x1.336 for every
// shot: no extrapolation blowups on flops, chips, or drivers. The
// x1.21 low end is the COR-ratio estimate — an approximate lower
// bound, not a law. The strength slider is a plain additive offset
// on R (23 = no offset). Spin passes through exactly as measured:
// the R10's spin reads are mostly estimates, and correcting from
// them would fit sensor noise for at most ~5 yards of carry.
//
// The weight w is the one free parameter left. A 3/4 8-iron at
// ~72 mph and ~21 deg launch needs x1.296 if impact speed explains
// everything, x1.220 if geometry does, x1.258 at w = 0.5. Measure
// the needed correction for that shot and set w from the data.
const FOAM = {
  base: 1.229, span: 0.067, weight: 0.5,
  launchLo: 22.8, launchHi: 30.2, speedHi: 84.5, speedLo: 72.0
}

function saturate(x) {
  if (x < 0) return 0.3 * Math.expm1(x / 0.3)
  if (x > 1) return 1 - 0.6 * Math.expm1(-(x - 1) / 0.6)
  return x
}

function tanSquared(degrees) {
  return Math.tan(degrees * Math.PI / 180) ** 2
}

function foamRatio(speed, launch) {
  const xL = (tanSquared(launch) - tanSquared(FOAM.launchLo)) /
    (tanSquared(FOAM.launchHi) - tanSquared(FOAM.launchLo))
  const xv = (FOAM.speedHi - speed) / (FOAM.speedHi - FOAM.speedLo)
  return FOAM.base + FOAM.span *
    (FOAM.weight * saturate(xL) + (1 - FOAM.weight) * saturate(xv))
}

function compensatedSpeed(mph, launch, strength) {
  return mph * (foamRatio(mph, launch) + (strength - 23) / 100)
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
    // v4: strength is now a plain offset on the two-factor model's
    // ratio, so only honor a strength saved by this version.
    if (saved?.v === 4 && Number.isFinite(saved?.strength)) {
      strength.value = saved.strength
    }
  } catch {
    // Storage may be unavailable in private browsing or over file://.
  }

  function render() {
    document.getElementById('foamOptions').hidden = !enabled.checked
    const offset = strength.valueAsNumber - 23
    document.getElementById('boost').textContent =
      (offset > 0 ? '+' : '') + offset + ' pts'
    const shots = [[125, 12, 'Driver'], [84.5, 22.8, '8i'], [72, 30.2, 'PW'], [35, 32, 'Chip']]
    const examples = shots.map(([v, l, name]) =>
      name + ' ×' + (foamRatio(v, l) + offset / 100).toFixed(2))
    document.getElementById('foamPreview').textContent =
      'R10 and Ball speed only · multiplier by shot\n' + examples.join('  ·  ')
  }

  function save() {
    render()
    try {
      localStorage.setItem(key, JSON.stringify({
        v: 4,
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
