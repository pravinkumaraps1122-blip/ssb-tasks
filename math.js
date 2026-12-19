window.SSB = window.SSB || {};

(function (SSB) {
  const V3 = {
    create: (x = 0, y = 0, z = 0) => [x, y, z],
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    scale: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ],
    len: (a) => Math.hypot(a[0], a[1], a[2]),
    norm: (a) => {
      const l = Math.hypot(a[0], a[1], a[2]) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    },
    lerp: (a, b, t) => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t,
    ],
    dist: (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
  };

  // Column-major 4x4 matrices (WebGL convention)
  const M4 = {
    identity: () => new Float32Array([
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1,
    ]),
    multiply: (a, b) => {
      const out = new Float32Array(16);
      for (let c = 0; c < 4; c++) {
        for (let r = 0; r < 4; r++) {
          out[c * 4 + r] =
            a[0 * 4 + r] * b[c * 4 + 0] +
            a[1 * 4 + r] * b[c * 4 + 1] +
            a[2 * 4 + r] * b[c * 4 + 2] +
            a[3 * 4 + r] * b[c * 4 + 3];
        }
      }
      return out;
    },
    perspective: (fovRad, aspect, near, far) => {
      const f = 1 / Math.tan(fovRad / 2);
      const nf = 1 / (near - far);
      return new Float32Array([
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far + near) * nf, -1,
        0, 0, 2 * far * near * nf, 0,
      ]);
    },
    ortho: (left, right, bottom, top, near, far) => {
      const lr = 1 / (left - right);
      const bt = 1 / (bottom - top);
      const nf = 1 / (near - far);
      return new Float32Array([
        -2 * lr, 0, 0, 0,
        0, -2 * bt, 0, 0,
        0, 0, 2 * nf, 0,
        (left + right) * lr, (top + bottom) * bt, (far + near) * nf, 1,
      ]);
    },
    lookAt: (eye, target, up = [0, 1, 0]) => {
      const z = V3.norm(V3.sub(eye, target));
      const x = V3.norm(V3.cross(up, z));
      const y = V3.cross(z, x);
      return new Float32Array([
        x[0], y[0], z[0], 0,
        x[1], y[1], z[1], 0,
        x[2], y[2], z[2], 0,
        -V3.dot(x, eye), -V3.dot(y, eye), -V3.dot(z, eye), 1,
      ]);
    },
    translate: (x, y, z) => new Float32Array([
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      x, y, z, 1,
    ]),
    scale: (x, y, z) => new Float32Array([
      x, 0, 0, 0,
      0, y, 0, 0,
      0, 0, z, 0,
      0, 0, 0, 1,
    ]),
    rotX: (a) => {
      const c = Math.cos(a), s = Math.sin(a);
      return new Float32Array([
        1, 0, 0, 0,
        0, c, s, 0,
        0, -s, c, 0,
        0, 0, 0, 1,
      ]);
    },
    rotY: (a) => {
      const c = Math.cos(a), s = Math.sin(a);
      return new Float32Array([
        c, 0, -s, 0,
        0, 1, 0, 0,
        s, 0, c, 0,
        0, 0, 0, 1,
      ]);
    },
    rotZ: (a) => {
      const c = Math.cos(a), s = Math.sin(a);
      return new Float32Array([
        c, s, 0, 0,
        -s, c, 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1,
      ]);
    },
    composeTRS: (pos, rot = [0, 0, 0], scl = [1, 1, 1]) => {
      let m = M4.translate(pos[0], pos[1], pos[2]);
      if (rot[1]) m = M4.multiply(m, M4.rotY(rot[1]));
      if (rot[0]) m = M4.multiply(m, M4.rotX(rot[0]));
      if (rot[2]) m = M4.multiply(m, M4.rotZ(rot[2]));
      if (scl[0] !== 1 || scl[1] !== 1 || scl[2] !== 1) {
        m = M4.multiply(m, M4.scale(scl[0], scl[1], scl[2]));
      }
      return m;
    },
    invert: (m) => {
      const out = new Float32Array(16);
      const a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3];
      const a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7];
      const a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11];
      const a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];

      const b00 = a00 * a11 - a01 * a10;
      const b01 = a00 * a12 - a02 * a10;
      const b02 = a00 * a13 - a03 * a10;
      const b03 = a01 * a12 - a02 * a11;
      const b04 = a01 * a13 - a03 * a11;
      const b05 = a02 * a13 - a03 * a12;
      const b06 = a20 * a31 - a21 * a30;
      const b07 = a20 * a32 - a22 * a30;
      const b08 = a20 * a33 - a23 * a30;
      const b09 = a21 * a32 - a22 * a31;
      const b10 = a21 * a33 - a23 * a31;
      const b11 = a22 * a33 - a23 * a32;

      let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
      if (!det) return null;
      det = 1.0 / det;

      out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
      out[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
      out[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
      out[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
      out[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
      out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
      out[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
      out[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
      out[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
      out[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
      out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
      out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
      out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
      out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
      out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
      out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
      return out;
    },
    transformPoint: (m, p) => {
      const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15] || 1;
      return [
        (m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w,
        (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w,
        (m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]) / w,
      ];
    },
    transformDir: (m, d) => [
      m[0] * d[0] + m[4] * d[1] + m[8] * d[2],
      m[1] * d[0] + m[5] * d[1] + m[9] * d[2],
      m[2] * d[0] + m[6] * d[1] + m[10] * d[2],
    ],
    normalMat3: (m) => {
      const inv = M4.invert(m);
      if (!inv) return new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
      return new Float32Array([
        inv[0], inv[4], inv[8],
        inv[1], inv[5], inv[9],
        inv[2], inv[6], inv[10],
      ]);
    },
  };

  // Ray utilities
  function rayFromScreen(nx, ny, invVP) {
    // nx, ny in NDC [-1, 1]
    const pNear = M4.transformPoint(invVP, [nx, ny, -1]);
    const pFar = M4.transformPoint(invVP, [nx, ny, 1]);
    return {
      origin: pNear,
      dir: V3.norm(V3.sub(pFar, pNear)),
    };
  }

  function intersectRayPlane(ray, planePoint, planeNormal) {
    const denom = V3.dot(ray.dir, planeNormal);
    if (Math.abs(denom) < 1e-6) return null;
    const t = V3.dot(V3.sub(planePoint, ray.origin), planeNormal) / denom;
    if (t < 0) return null;
    return V3.add(ray.origin, V3.scale(ray.dir, t));
  }

  function intersectRayAABB(ray, min, max) {
    let tmin = -Infinity, tmax = Infinity;
    for (let i = 0; i < 3; i++) {
      if (Math.abs(ray.dir[i]) < 1e-7) {
        if (ray.origin[i] < min[i] || ray.origin[i] > max[i]) return null;
      } else {
        let t1 = (min[i] - ray.origin[i]) / ray.dir[i];
        let t2 = (max[i] - ray.origin[i]) / ray.dir[i];
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
        if (tmin > tmax) return null;
      }
    }
    return tmin >= 0 ? tmin : (tmax >= 0 ? tmax : null);
  }

  function intersectRayOBB(ray, modelMatrix, halfExtents) {
    const inv = M4.invert(modelMatrix);
    if (!inv) return null;
    const localOrigin = M4.transformPoint(inv, ray.origin);
    const localDir = V3.norm(M4.transformDir(inv, ray.dir));
    const min = [-halfExtents[0], -halfExtents[1], -halfExtents[2]];
    const max = [halfExtents[0], halfExtents[1], halfExtents[2]];
    const t = intersectRayAABB({ origin: localOrigin, dir: localDir }, min, max);
    if (t === null) return null;
    const localHit = V3.add(localOrigin, V3.scale(localDir, t));
    const worldHit = M4.transformPoint(modelMatrix, localHit);
    return V3.dist(ray.origin, worldHit);
  }

  function projectToScreen(point, vpMatrix, width, height) {
    const x = vpMatrix[0] * point[0] + vpMatrix[4] * point[1] + vpMatrix[8] * point[2] + vpMatrix[12];
    const y = vpMatrix[1] * point[0] + vpMatrix[5] * point[1] + vpMatrix[9] * point[2] + vpMatrix[13];
    const z = vpMatrix[2] * point[0] + vpMatrix[6] * point[1] + vpMatrix[10] * point[2] + vpMatrix[14];
    const w = vpMatrix[3] * point[0] + vpMatrix[7] * point[1] + vpMatrix[11] * point[2] + vpMatrix[15];
    if (w <= 0.001) return null;
    const ndcX = x / w, ndcY = y / w, ndcZ = z / w;
    if (ndcZ < -1 || ndcZ > 1) return null;
    return [
      (ndcX * 0.5 + 0.5) * width,
      (0.5 - ndcY * 0.5) * height,
      ndcZ,
    ];
  }

  function pointDistToSegment2D(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    let t = lenSq ? ((px - ax) * dx + (py - ay) * dy) / lenSq : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }

  function computeLocalAABB(geo) {
    if (geo._localAABB) return geo._localAABB;
    const pos = geo.positions;
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i], y = pos[i + 1], z = pos[i + 2];
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }
    geo._localAABB = { min: [minX, minY, minZ], max: [maxX, maxY, maxZ] };
    return geo._localAABB;
  }

  // Möller–Trumbore ray-triangle intersection (local space)
  function intersectRayTriangle(orig, dir, v0, v1, v2) {
    const EPS = 1e-6;
    const e1x = v1[0] - v0[0], e1y = v1[1] - v0[1], e1z = v1[2] - v0[2];
    const e2x = v2[0] - v0[0], e2y = v2[1] - v0[1], e2z = v2[2] - v0[2];
    const px = dir[1] * e2z - dir[2] * e2y;
    const py = dir[2] * e2x - dir[0] * e2z;
    const pz = dir[0] * e2y - dir[1] * e2x;
    const det = e1x * px + e1y * py + e1z * pz;
    if (Math.abs(det) < EPS) return null;
    const invDet = 1 / det;
    const tx = orig[0] - v0[0], ty = orig[1] - v0[1], tz = orig[2] - v0[2];
    const u = (tx * px + ty * py + tz * pz) * invDet;
    if (u < 0 || u > 1) return null;
    const qx = ty * e1z - tz * e1y;
    const qy = tz * e1x - tx * e1z;
    const qz = tx * e1y - ty * e1x;
    const v = (dir[0] * qx + dir[1] * qy + dir[2] * qz) * invDet;
    if (v < 0 || u + v > 1) return null;
    const t = (e2x * qx + e2y * qy + e2z * qz) * invDet;
    if (t <= EPS) return null;
    // Face normal
    const nx = e1y * e2z - e1z * e2y;
    const ny = e1z * e2x - e1x * e2z;
    const nz = e1x * e2y - e1y * e2x;
    return { t, normal: [nx, ny, nz] };
  }

  function intersectRayMesh(ray, geo, modelMatrix, maxDist = Infinity) {
    const inv = M4.invert(modelMatrix);
    if (!inv) return null;
    const localOrigin = M4.transformPoint(inv, ray.origin);
    const localDir = V3.norm(M4.transformDir(inv, ray.dir));

    // Fast AABB broad-phase
    const aabb = computeLocalAABB(geo);
    if (intersectRayAABB({ origin: localOrigin, dir: localDir }, aabb.min, aabb.max) === null) {
      return null;
    }

    const pos = geo.positions;
    const idx = geo.indices;
    let bestT = Infinity;
    let bestN = null;

    for (let i = 0; i < idx.length; i += 3) {
      const i0 = idx[i] * 3, i1 = idx[i + 1] * 3, i2 = idx[i + 2] * 3;
      const v0 = [pos[i0], pos[i0 + 1], pos[i0 + 2]];
      const v1 = [pos[i1], pos[i1 + 1], pos[i1 + 2]];
      const v2 = [pos[i2], pos[i2 + 1], pos[i2 + 2]];
      const hit = intersectRayTriangle(localOrigin, localDir, v0, v1, v2);
      if (hit && hit.t < bestT) {
        bestT = hit.t;
        bestN = hit.normal;
      }
    }
    if (!bestN) return null;

    const localHit = V3.add(localOrigin, V3.scale(localDir, bestT));
    const worldHit = M4.transformPoint(modelMatrix, localHit);
    const worldDist = V3.dist(ray.origin, worldHit);
    if (worldDist >= maxDist) return null;

    const nm = M4.normalMat3(modelMatrix);
    let wn = V3.norm([
      nm[0] * bestN[0] + nm[3] * bestN[1] + nm[6] * bestN[2],
      nm[1] * bestN[0] + nm[4] * bestN[1] + nm[7] * bestN[2],
      nm[2] * bestN[0] + nm[5] * bestN[1] + nm[8] * bestN[2],
    ]);
    // Ensure normal always faces toward camera ray
    if (V3.dot(wn, ray.dir) > 0) wn = V3.scale(wn, -1);

    return { point: worldHit, normal: wn, dist: worldDist };
  }

  function hexToRgb01(hex) {
    const clean = (hex || '#ffffff').replace('#', '');
    const full = clean.length === 3
      ? clean.split('').map((c) => c + c).join('')
      : clean.padEnd(6, '0').slice(0, 6);
    const n = parseInt(full, 16);
    if (Number.isNaN(n)) return [1, 1, 1];
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  SSB.Math = {
    V3,
    M4,
    rayFromScreen,
    intersectRayPlane,
    intersectRayAABB,
    intersectRayOBB,
    intersectRayTriangle,
    intersectRayMesh,
    computeLocalAABB,
    projectToScreen,
    pointDistToSegment2D,
    hexToRgb01,
  };
})(window.SSB);
