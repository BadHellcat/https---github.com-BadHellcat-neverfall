import * as THREE from 'three'

/* Car centre path: reverse out of the garage onto the road, then tow to the camp. */

export const BALL = 2.5
export const AXLE = 3.5
export const ROAD_Y = -0.7
export const ROAD_Z = 13.3
export const HITCH_X = -10.6

const p = (x, z) => new THREE.Vector3(x, 0, z)

export const backOut = new THREE.CatmullRomCurve3(
  [p(-6.1, 0.3), p(-6.1, 5.4), p(-6.3, 9.3), p(-7.5, 12.2), p(-9.4, ROAD_Z), p(HITCH_X, ROAD_Z)],
  false,
  'centripetal',
)

export const towRoad = new THREE.CatmullRomCurve3(
  [p(HITCH_X, ROAD_Z), p(-3, ROAD_Z), p(6, ROAD_Z), p(12.5, 12.9), p(16.5, 10.6), p(19.2, 7.2), p(22.5, 4.7), p(26, 4.0), p(29, 4.0)],
  false,
  'centripetal',
)
towRoad.arcLengthDivisions = 400

const towLength = towRoad.getLength()
const backLength = backOut.getLength()
const _p = new THREE.Vector3()
const _t = new THREE.Vector3()

function groundY(x, z) {
  if (x < -14.5 || x > 11.5 || z > 11.8) return ROAD_Y
  if (z > 10.2) return -0.25 + ((ROAD_Y + 0.25) * (z - 10.2)) / 1.6
  if (z > 4.3) return -0.25
  if (z > 3.6) return (-0.25 * (z - 3.6)) / 0.7
  return 0
}

export function carPose(back, tow, out = {}) {
  if (tow > 0) {
    towRoad.getPointAt(tow, _p)
    towRoad.getTangentAt(tow, _t)
    out.yaw = Math.atan2(-_t.x, -_t.z)
    out.s = tow * towLength
    out.roll = -backLength + out.s
  } else {
    backOut.getPointAt(back, _p)
    backOut.getTangentAt(back, _t)
    out.yaw = Math.atan2(_t.x, _t.z)
    out.s = 0
    out.roll = -back * backLength
  }
  out.x = _p.x
  out.z = _p.z
  const sn = Math.sin(out.yaw)
  const cs = Math.cos(out.yaw)
  const yf = groundY(out.x - 1.5 * sn, out.z - 1.5 * cs)
  const yr = groundY(out.x + 1.45 * sn, out.z + 1.45 * cs)
  out.y = (yf + yr) / 2
  out.pitch = Math.atan2(yf - yr, 2.95)
  return out
}

const here = {}
const ahead = {}
const WHEELBASE = 2.95
const HALF_TRACK = 0.9
const BEND = 6
const STEER_MAX = 0.16

function wrap(a) {
  while (a > Math.PI) a -= Math.PI * 2
  while (a < -Math.PI) a += Math.PI * 2
  return a
}

/* Front-wheel angle for the bend ahead. Positive steers left.
   Kept small so the tyre stays inside the fixed wheel arch. */
export function carSteer(back, tow) {
  carPose(back, tow, here)
  if (tow > 0) carPose(back, Math.min(1, tow + BEND / towLength), ahead)
  else carPose(Math.min(1, back + BEND / backLength), 0, ahead)
  const ds = ahead.roll - here.roll
  const kappa = Math.abs(ds) < 1e-3 ? 0 : wrap(ahead.yaw - here.yaw) / ds
  const at = (offset) => {
    if (Math.abs(kappa) < 0.004) return 0
    const arm = 1 / kappa + offset
    if (Math.abs(arm) < WHEELBASE) return Math.sign(kappa) * STEER_MAX
    return Math.max(-STEER_MAX, Math.min(STEER_MAX, Math.atan(WHEELBASE / arm)))
  }
  return { left: at(-HALF_TRACK), right: at(HALF_TRACK) }
}

function roadPoint(s, out) {
  if (s <= 0) return out.set(HITCH_X + s, 0, ROAD_Z)
  return towRoad.getPointAt(Math.min(1, s / towLength), out)
}

/* Caravan origin is its coupling head; the body trails along local +Z. */
export function caravanPose(car, out = {}) {
  if (car.s <= 0) {
    out.x = HITCH_X - BALL
    out.z = ROAD_Z
    out.yaw = -Math.PI / 2
    return out
  }
  out.x = car.x + BALL * Math.sin(car.yaw)
  out.z = car.z + BALL * Math.cos(car.yaw)
  roadPoint(car.s - BALL - AXLE, _p)
  out.yaw = Math.atan2(_p.x - out.x, _p.z - out.z)
  return out
}

export function toWorld(pose, x, y, z) {
  const c = Math.cos(pose.yaw)
  const s = Math.sin(pose.yaw)
  return [pose.x + x * c + z * s, ROAD_Y + y, pose.z - x * s + z * c]
}

export const carEnd = carPose(1, 1)
export const caravanEnd = caravanPose(carEnd)
