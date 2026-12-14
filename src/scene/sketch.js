import * as THREE from 'three'
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'

export const INK = 0x4157a3
export const FINE = 0x9aa8d6

const fillColors = {
  paper: 0xf9fafd,
  wall: 0xf2f4fa,
  floor: 0xeceff7,
  concrete: 0xe4e7f0,
  rug: 0xdfe4f5,
  hex: 0xd3dcfa,
  hexDeep: 0xb8c6f4,
  steel: 0xe6e9f1,
  dark: 0x1d2236,
  glass: 0xc9d4f2,
  car: 0xf1f3f8,
  foam: 0x3a4058,
  plant: 0xd9e6dc,
  leaf: 0xc5d9c9,
  leafDeep: 0xb0cab8,
  leafDark: 0x9fbaa8,
  leafLight: 0xdbe9cf,
  needle: 0xa9c4b6,
  needleDark: 0x91ae9f,
  autumn: 0xf2dfb2,
  autumnDeep: 0xe6c592,
  autumnLight: 0xf8ebc9,
  bloomDeep: 0xeebdd0,
  apple: 0xf2b3a8,
  trunk: 0xbcaa96,
  pineBark: 0xc9a88c,
  lawn: 0xe9f0e8,
  bark: 0xd8cbbb,
  soil: 0xc9bcae,
  bloom: 0xf6d3df,
  warm: 0xfff1d6,
}

const fills = {}

export function fillMaterials() {
  return Object.values(fills)
}

function pathLength(arr) {
  let total = 0
  for (let i = 0; i < arr.length; i += 6) {
    total += Math.hypot(arr[i + 3] - arr[i], arr[i + 4] - arr[i + 1], arr[i + 5] - arr[i + 2])
  }
  return total
}

export function fill(key) {
  if (!fills[key]) {
    fills[key] = new THREE.MeshLambertMaterial({
      color: fillColors[key] ?? fillColors.paper,
      polygonOffset: true,
      polygonOffsetFactor: 2,
      polygonOffsetUnits: 2,
    })
  }
  return fills[key]
}

const _a = new THREE.Vector3()
const _b = new THREE.Vector3()

export class Sketch {
  constructor() {
    this.ink = []
    this.fine = []
    this.meshes = []
  }

  line(ax, ay, az, bx, by, bz, fine = false) {
    ;(fine ? this.fine : this.ink).push(ax, ay, az, bx, by, bz)
    return this
  }

  edgesOf(geometry, matrix, fine = false, threshold = 20) {
    const edges = new THREE.EdgesGeometry(geometry, threshold)
    const pos = edges.attributes.position.array
    const out = fine ? this.fine : this.ink
    for (let i = 0; i < pos.length; i += 6) {
      _a.set(pos[i], pos[i + 1], pos[i + 2]).applyMatrix4(matrix)
      _b.set(pos[i + 3], pos[i + 4], pos[i + 5]).applyMatrix4(matrix)
      out.push(_a.x, _a.y, _a.z, _b.x, _b.y, _b.z)
    }
    edges.dispose()
  }

  solid(geometry, matrix, material, lines = true, fine = false) {
    if (lines) this.edgesOf(geometry, matrix, fine)
    if (material) {
      const mesh = new THREE.Mesh(geometry, typeof material === 'string' ? fill(material) : material)
      mesh.applyMatrix4(matrix)
      this.meshes.push(mesh)
    } else {
      geometry.dispose()
    }
    return this
  }

  box(w, h, d, x, y, z, material = 'paper', { yaw = 0, pitch = 0, roll = 0, lines = true, fine = false } = {}) {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')),
      new THREE.Vector3(1, 1, 1),
    )
    return this.solid(new THREE.BoxGeometry(w, h, d), m, material, lines, fine)
  }

  cyl(x, y, z, rTop, rBot, h, material = 'paper', { n = 16, axis = 'y', lines = true, fine = false } = {}) {
    const q = new THREE.Quaternion()
    if (axis === 'x') q.setFromEuler(new THREE.Euler(0, 0, Math.PI / 2))
    if (axis === 'z') q.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0))
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1))
    return this.solid(new THREE.CylinderGeometry(rTop, rBot, h, n), m, material, lines, fine)
  }

  hull(points, material = 'paper', { lines = true, fine = false } = {}) {
    const geo = new ConvexGeometry(points.map((p) => new THREE.Vector3(...p)))
    return this.solid(geo, new THREE.Matrix4(), material, lines, fine)
  }

  sphere(x, y, z, r, material = 'paper', { lines = true } = {}) {
    const m = new THREE.Matrix4().makeTranslation(x, y, z)
    const geo = new THREE.IcosahedronGeometry(r, 1)
    if (material) {
      const mesh = new THREE.Mesh(geo, fill(material))
      mesh.applyMatrix4(m)
      this.meshes.push(mesh)
    }
    if (lines) this.ringY(x, y, z, r * 0.98, 18)
    return this
  }

  ringY(x, y, z, r, n = 16, fine = false) {
    for (let i = 0; i < n; i += 1) {
      const a0 = (i / n) * Math.PI * 2
      const a1 = ((i + 1) / n) * Math.PI * 2
      this.line(x + Math.cos(a0) * r, y, z + Math.sin(a0) * r, x + Math.cos(a1) * r, y, z + Math.sin(a1) * r, fine)
    }
    return this
  }

  ringX(x, y, z, r, n = 16, fine = false) {
    for (let i = 0; i < n; i += 1) {
      const a0 = (i / n) * Math.PI * 2
      const a1 = ((i + 1) / n) * Math.PI * 2
      this.line(x, y + Math.cos(a0) * r, z + Math.sin(a0) * r, x, y + Math.cos(a1) * r, z + Math.sin(a1) * r, fine)
    }
    return this
  }

  ringZ(x, y, z, r, n = 16, fine = false) {
    for (let i = 0; i < n; i += 1) {
      const a0 = (i / n) * Math.PI * 2
      const a1 = ((i + 1) / n) * Math.PI * 2
      this.line(x + Math.cos(a0) * r, y + Math.sin(a0) * r, z, x + Math.cos(a1) * r, y + Math.sin(a1) * r, z, fine)
    }
    return this
  }

  rectX(x, y, z, d, h, fine = false) {
    const y0 = y - h / 2
    const y1 = y + h / 2
    const z0 = z - d / 2
    const z1 = z + d / 2
    this.line(x, y0, z0, x, y0, z1, fine)
    this.line(x, y0, z1, x, y1, z1, fine)
    this.line(x, y1, z1, x, y1, z0, fine)
    this.line(x, y1, z0, x, y0, z0, fine)
    return this
  }

  rectZ(x, y, z, w, h, fine = false) {
    const x0 = x - w / 2
    const x1 = x + w / 2
    const y0 = y - h / 2
    const y1 = y + h / 2
    this.line(x0, y0, z, x1, y0, z, fine)
    this.line(x1, y0, z, x1, y1, z, fine)
    this.line(x1, y1, z, x0, y1, z, fine)
    this.line(x0, y1, z, x0, y0, z, fine)
    return this
  }

  rectY(x, y, z, w, d, fine = false) {
    const x0 = x - w / 2
    const x1 = x + w / 2
    const z0 = z - d / 2
    const z1 = z + d / 2
    this.line(x0, y, z0, x1, y, z0, fine)
    this.line(x1, y, z0, x1, y, z1, fine)
    this.line(x1, y, z1, x0, y, z1, fine)
    this.line(x0, y, z1, x0, y, z0, fine)
    return this
  }

  hexZ(x, y, z, r, fine = false) {
    for (let i = 0; i < 6; i += 1) {
      const a0 = Math.PI / 6 + (i * Math.PI) / 3
      const a1 = Math.PI / 6 + ((i + 1) * Math.PI) / 3
      this.line(x + Math.cos(a0) * r, y + Math.sin(a0) * r, z, x + Math.cos(a1) * r, y + Math.sin(a1) * r, z, fine)
    }
    return this
  }

  hexX(x, y, z, r, fine = false) {
    for (let i = 0; i < 6; i += 1) {
      const a0 = Math.PI / 6 + (i * Math.PI) / 3
      const a1 = Math.PI / 6 + ((i + 1) * Math.PI) / 3
      this.line(x, y + Math.sin(a0) * r, z + Math.cos(a0) * r, x, y + Math.sin(a1) * r, z + Math.cos(a1) * r, fine)
    }
    return this
  }

  build(name, { ink = INK, fineColor = FINE, width = 1.9, fineWidth = 1 } = {}) {
    const group = new THREE.Group()
    group.name = name
    const byMaterial = new Map()
    for (const mesh of this.meshes) {
      if (!byMaterial.has(mesh.material)) byMaterial.set(mesh.material, [])
      byMaterial.get(mesh.material).push(mesh)
    }
    for (const [material, list] of byMaterial) {
      if (list.length === 1) {
        group.add(list[0])
        continue
      }
      const geos = list.map((mesh) => {
        mesh.updateMatrix()
        let geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry
        if (geo !== mesh.geometry) mesh.geometry.dispose()
        geo.deleteAttribute('uv')
        geo.applyMatrix4(mesh.matrix)
        geo.clearGroups()
        return geo
      })
      const merged = mergeGeometries(geos)
      for (const geo of geos) geo.dispose()
      group.add(new THREE.Mesh(merged, material))
    }

    const inkMat = new LineMaterial({ color: ink, linewidth: width, transparent: true, opacity: 1, worldUnits: false })
    const fineMat = new LineMaterial({ color: fineColor, linewidth: fineWidth, transparent: true, opacity: 1, worldUnits: false })

    if (this.ink.length) {
      const geo = new LineSegmentsGeometry()
      geo.setPositions(this.ink)
      const lines = new LineSegments2(geo, inkMat)
      lines.computeLineDistances()
      lines.frustumCulled = false
      lines.renderOrder = 2
      group.add(lines)
    }
    if (this.fine.length) {
      const geo = new LineSegmentsGeometry()
      geo.setPositions(this.fine)
      const lines = new LineSegments2(geo, fineMat)
      lines.computeLineDistances()
      lines.frustumCulled = false
      lines.renderOrder = 1
      group.add(lines)
    }

    group.userData.ink = inkMat
    group.userData.fine = fineMat
    group.userData.inkLen = pathLength(this.ink)
    group.userData.fineLen = pathLength(this.fine)
    group.userData.baseWidth = width
    return group
  }
}
