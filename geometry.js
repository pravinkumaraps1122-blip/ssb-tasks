window.SSB = window.SSB || {};

(function (SSB) {
  function mergeBuffers(parts) {
    const pos = [], norm = [], uv = [], idx = [];
    let offset = 0;
    for (const p of parts) {
      for (let i = 0; i < p.positions.length; i++) pos.push(p.positions[i]);
      for (let i = 0; i < p.normals.length; i++) norm.push(p.normals[i]);
      for (let i = 0; i < p.uvs.length; i++) uv.push(p.uvs[i]);
      for (let i = 0; i < p.indices.length; i++) idx.push(p.indices[i] + offset);
      offset += p.positions.length / 3;
    }
    return {
      positions: new Float32Array(pos),
      normals: new Float32Array(norm),
      uvs: new Float32Array(uv),
      indices: new Uint16Array(idx),
    };
  }

  function transformGeo(geo, m) {
    const { M4, V3 } = SSB.Math;
    const nm = M4.normalMat3(m);
    const positions = new Float32Array(geo.positions.length);
    const normals = new Float32Array(geo.normals.length);
    for (let i = 0; i < geo.positions.length; i += 3) {
      const p = M4.transformPoint(m, [geo.positions[i], geo.positions[i + 1], geo.positions[i + 2]]);
      positions[i] = p[0]; positions[i + 1] = p[1]; positions[i + 2] = p[2];
      const nx = nm[0] * geo.normals[i] + nm[3] * geo.normals[i + 1] + nm[6] * geo.normals[i + 2];
      const ny = nm[1] * geo.normals[i] + nm[4] * geo.normals[i + 1] + nm[7] * geo.normals[i + 2];
      const nz = nm[2] * geo.normals[i] + nm[5] * geo.normals[i + 1] + nm[8] * geo.normals[i + 2];
      const n = V3.norm([nx, ny, nz]);
      normals[i] = n[0]; normals[i + 1] = n[1]; normals[i + 2] = n[2];
    }
    return {
      positions,
      normals,
      uvs: new Float32Array(geo.uvs),
      indices: new Uint16Array(geo.indices),
    };
  }

  function createBox(w = 1, h = 1, d = 1, uvScaleX = 1, uvScaleY = 1) {
    const hw = w / 2, hh = h / 2, hd = d / 2;
    const positions = [
      // +Z front
      -hw, -hh,  hd,  hw, -hh,  hd,  hw,  hh,  hd, -hw,  hh,  hd,
      // -Z back
       hw, -hh, -hd, -hw, -hh, -hd, -hw,  hh, -hd,  hw,  hh, -hd,
      // +Y top
      -hw,  hh,  hd,  hw,  hh,  hd,  hw,  hh, -hd, -hw,  hh, -hd,
      // -Y bottom
      -hw, -hh, -hd,  hw, -hh, -hd,  hw, -hh,  hd, -hw, -hh,  hd,
      // +X right
       hw, -hh,  hd,  hw, -hh, -hd,  hw,  hh, -hd,  hw,  hh,  hd,
      // -X left
      -hw, -hh, -hd, -hw, -hh,  hd, -hw,  hh,  hd, -hw,  hh, -hd,
    ];
    const normals = [
      0,0,1, 0,0,1, 0,0,1, 0,0,1,
      0,0,-1, 0,0,-1, 0,0,-1, 0,0,-1,
      0,1,0, 0,1,0, 0,1,0, 0,1,0,
      0,-1,0, 0,-1,0, 0,-1,0, 0,-1,0,
      1,0,0, 1,0,0, 1,0,0, 1,0,0,
      -1,0,0, -1,0,0, -1,0,0, -1,0,0,
    ];
    const u = uvScaleX, v = uvScaleY;
    const uvs = [];
    for (let i = 0; i < 6; i++) {
      uvs.push(0, 0, u, 0, u, v, 0, v);
    }
    const indices = [];
    for (let i = 0; i < 6; i++) {
      const o = i * 4;
      indices.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    return {
      positions: new Float32Array(positions),
      normals: new Float32Array(normals),
      uvs: new Float32Array(uvs),
      indices: new Uint16Array(indices),
    };
  }

  function createPlane(w = 10, d = 10, uvX = 1, uvZ = 1) {
    const hw = w / 2, hd = d / 2;
    return {
      positions: new Float32Array([
        -hw, 0,  hd,
         hw, 0,  hd,
         hw, 0, -hd,
        -hw, 0, -hd,
      ]),
      normals: new Float32Array([
        0, 1, 0,
        0, 1, 0,
        0, 1, 0,
        0, 1, 0,
      ]),
      uvs: new Float32Array([
        0, 0,
        uvX, 0,
        uvX, uvZ,
        0, uvZ,
      ]),
      indices: new Uint16Array([0, 1, 2, 0, 2, 3]),
    };
  }

  // Cylinder along Y axis centered at 0
  function createCylinder(radiusTop = 0.5, radiusBottom = 0.5, height = 1, segs = 20, openEnded = false) {
    const positions = [], normals = [], uvs = [], indices = [];
    const hh = height / 2;
    const slope = (radiusBottom - radiusTop) / height;

    for (let y = 0; y <= 1; y++) {
      const r = y === 0 ? radiusBottom : radiusTop;
      const py = y === 0 ? -hh : hh;
      for (let i = 0; i <= segs; i++) {
        const theta = (i / segs) * Math.PI * 2;
        const sinT = Math.sin(theta), cosT = Math.cos(theta);
        positions.push(r * sinT, py, r * cosT);
        const len = Math.hypot(sinT, slope, cosT) || 1;
        normals.push(sinT / len, slope / len, cosT / len);
        uvs.push(i / segs, y);
      }
    }

    const row = segs + 1;
    for (let i = 0; i < segs; i++) {
      const a = i, b = i + 1, c = i + row, d = i + row + 1;
      indices.push(a, b, d, a, d, c);
    }

    if (!openEnded) {
      if (radiusTop > 0.0001) {
        const centerIdx = positions.length / 3;
        positions.push(0, hh, 0);
        normals.push(0, 1, 0);
        uvs.push(0.5, 0.5);
        for (let i = 0; i <= segs; i++) {
          const theta = (i / segs) * Math.PI * 2;
          const sinT = Math.sin(theta), cosT = Math.cos(theta);
          positions.push(radiusTop * sinT, hh, radiusTop * cosT);
          normals.push(0, 1, 0);
          uvs.push(sinT * 0.5 + 0.5, cosT * 0.5 + 0.5);
        }
        for (let i = 0; i < segs; i++) {
          indices.push(centerIdx, centerIdx + 1 + i, centerIdx + 2 + i);
        }
      }
      if (radiusBottom > 0.0001) {
        const centerIdx = positions.length / 3;
        positions.push(0, -hh, 0);
        normals.push(0, -1, 0);
        uvs.push(0.5, 0.5);
        for (let i = 0; i <= segs; i++) {
          const theta = (i / segs) * Math.PI * 2;
          const sinT = Math.sin(theta), cosT = Math.cos(theta);
          positions.push(radiusBottom * sinT, -hh, radiusBottom * cosT);
          normals.push(0, -1, 0);
          uvs.push(sinT * 0.5 + 0.5, cosT * 0.5 + 0.5);
        }
        for (let i = 0; i < segs; i++) {
          indices.push(centerIdx, centerIdx + 2 + i, centerIdx + 1 + i);
        }
      }
    }

    return {
      positions: new Float32Array(positions),
      normals: new Float32Array(normals),
      uvs: new Float32Array(uvs),
      indices: new Uint16Array(indices),
    };
  }

  // Hollow rectangular open-topped steel sleeve (built from 4 thin walls)
  function createHollowSquareTube(outerW, height, wall = 0.008) {
    const { M4 } = SSB.Math;
    const innerOff = (outerW - wall) / 2;
    const innerSpan = outerW - wall * 2;
    const parts = [
      transformGeo(createBox(outerW, height, wall), M4.translate(0, 0, innerOff)),
      transformGeo(createBox(outerW, height, wall), M4.translate(0, 0, -innerOff)),
      transformGeo(createBox(wall, height, innerSpan), M4.translate(innerOff, 0, 0)),
      transformGeo(createBox(wall, height, innerSpan), M4.translate(-innerOff, 0, 0)),
    ];
    return mergeBuffers(parts);
  }

  // Hollow cylindrical open-ended pipe (real wall thickness so mouth looks hollow!)
  function createHollowPipe(outerR, innerR, height, segs = 22) {
    const positions = [], normals = [], uvs = [], indices = [];
    const hh = height / 2;

    // Outer wall
    const outer = createCylinder(outerR, outerR, height, segs, true);
    // Inner wall (inverted winding + normals)
    const innerPos = [], innerNorm = [], innerUv = [], innerIdx = [];
    for (let y = 0; y <= 1; y++) {
      const py = y === 0 ? -hh : hh;
      for (let i = 0; i <= segs; i++) {
        const theta = (i / segs) * Math.PI * 2;
        const s = Math.sin(theta), c = Math.cos(theta);
        innerPos.push(innerR * s, py, innerR * c);
        innerNorm.push(-s, 0, -c);
        innerUv.push(i / segs, y);
      }
    }
    const row = segs + 1;
    for (let i = 0; i < segs; i++) {
      innerIdx.push(i, i + row + 1, i + 1, i, i + row, i + row + 1);
    }

    // Two end rings (top & bottom rims)
    const makeRim = (yVal, ny) => {
      const rp = [], rn = [], ru = [], ri = [];
      for (let i = 0; i <= segs; i++) {
        const theta = (i / segs) * Math.PI * 2;
        const s = Math.sin(theta), c = Math.cos(theta);
        rp.push(outerR * s, yVal, outerR * c);
        rn.push(0, ny, 0);
        ru.push(0.5 + s * 0.5, 0.5 + c * 0.5);
        rp.push(innerR * s, yVal, innerR * c);
        rn.push(0, ny, 0);
        ru.push(0.5 + s * 0.25, 0.5 + c * 0.25);
      }
      for (let i = 0; i < segs; i++) {
        const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
        if (ny > 0) ri.push(a, c, d, a, d, b);
        else ri.push(a, d, c, a, b, d);
      }
      return { positions: rp, normals: rn, uvs: ru, indices: ri };
    };

    return mergeBuffers([
      outer,
      { positions: innerPos, normals: innerNorm, uvs: innerUv, indices: innerIdx },
      makeRim(hh, 1),
      makeRim(-hh, -1),
    ]);
  }

  function createTorus(majorR = 0.25, minorR = 0.03, tubSeg = 26, radSeg = 12, arc = Math.PI * 2) {
    const positions = [], normals = [], uvs = [], indices = [];
    for (let j = 0; j <= radSeg; j++) {
      const v = (j / radSeg) * Math.PI * 2;
      const cv = Math.cos(v), sv = Math.sin(v);
      for (let i = 0; i <= tubSeg; i++) {
        const u = (i / tubSeg) * arc;
        const cu = Math.cos(u), su = Math.sin(u);
        const px = (majorR + minorR * cv) * cu;
        const py = minorR * sv;
        const pz = (majorR + minorR * cv) * su;
        positions.push(px, py, pz);
        normals.push(cv * cu, sv, cv * su);
        uvs.push(i / tubSeg * 3, j / radSeg);
      }
    }
    const row = tubSeg + 1;
    for (let j = 0; j < radSeg; j++) {
      for (let i = 0; i < tubSeg; i++) {
        const a = j * row + i;
        const b = (j + 1) * row + i;
        const c = (j + 1) * row + (i + 1);
        const d = j * row + (i + 1);
        indices.push(a, d, b, b, d, c);
      }
    }
    return {
      positions: new Float32Array(positions),
      normals: new Float32Array(normals),
      uvs: new Float32Array(uvs),
      indices: new Uint16Array(indices),
    };
  }

  function createSphere(radius = 0.5, latSegs = 12, lonSegs = 16) {
    const positions = [], normals = [], uvs = [], indices = [];
    for (let lat = 0; lat <= latSegs; lat++) {
      const theta = (lat * Math.PI) / latSegs;
      const sinT = Math.sin(theta), cosT = Math.cos(theta);
      for (let lon = 0; lon <= lonSegs; lon++) {
        const phi = (lon * 2 * Math.PI) / lonSegs;
        const x = Math.cos(phi) * sinT;
        const y = cosT;
        const z = Math.sin(phi) * sinT;
        positions.push(radius * x, radius * y, radius * z);
        normals.push(x, y, z);
        uvs.push(lon / lonSegs, lat / latSegs);
      }
    }
    const row = lonSegs + 1;
    for (let lat = 0; lat < latSegs; lat++) {
      for (let lon = 0; lon < lonSegs; lon++) {
        const first = lat * row + lon;
        const second = first + row;
        indices.push(first, first + 1, second, second, first + 1, second + 1);
      }
    }
    return {
      positions: new Float32Array(positions),
      normals: new Float32Array(normals),
      uvs: new Float32Array(uvs),
      indices: new Uint16Array(indices),
    };
  }

  // Tube along a 3D curve (for draped rope!)
  function createTubeAlongCurve(points, radius = 0.022, radSeg = 10) {
    const { V3 } = SSB.Math;
    const positions = [], normals = [], uvs = [], indices = [];
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const prev = points[Math.max(0, i - 1)];
      const next = points[Math.min(points.length - 1, i + 1)];
      const T = V3.norm(V3.sub(next, prev));
      const ref = Math.abs(T[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      const B = V3.norm(V3.cross(T, ref));
      const N = V3.cross(B, T);
      for (let j = 0; j <= radSeg; j++) {
        const a = (j / radSeg) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        const nx = N[0] * ca + B[0] * sa;
        const ny = N[1] * ca + B[1] * sa;
        const nz = N[2] * ca + B[2] * sa;
        positions.push(p[0] + nx * radius, p[1] + ny * radius, p[2] + nz * radius);
        normals.push(nx, ny, nz);
        uvs.push(i / (points.length - 1) * 4, j / radSeg);
      }
    }
    const row = radSeg + 1;
    for (let i = 0; i < points.length - 1; i++) {
      for (let j = 0; j < radSeg; j++) {
        const a = i * row + j;
        const b = (i + 1) * row + j;
        const c = (i + 1) * row + j + 1;
        const d = i * row + j + 1;
        indices.push(a, b, d, b, c, d);
      }
    }
    return {
      positions: new Float32Array(positions),
      normals: new Float32Array(normals),
      uvs: new Float32Array(uvs),
      indices: new Uint16Array(indices),
    };
  }

  // Smooth 3D stroke tube with rounded end-caps for freehand 3D annotations
  function createStrokeTube(points, radius = 0.018, radSeg = 8) {
    if (!points || points.length === 0) return null;
    const { V3, M4 } = SSB.Math;

    // Single dot click => crisp 3D sphere marker
    if (points.length === 1) {
      return transformGeo(
        createSphere(radius * 1.15, 6, 8),
        M4.translate(points[0][0], points[0][1], points[0][2])
      );
    }

    // Deduplicate near-identical consecutive points so tangents never become NaN
    const clean = [points[0]];
    for (let i = 1; i < points.length; i++) {
      if (V3.dist(points[i], clean[clean.length - 1]) > 0.004) {
        clean.push(points[i]);
      }
    }
    if (clean.length === 1) {
      return transformGeo(
        createSphere(radius * 1.15, 6, 8),
        M4.translate(clean[0][0], clean[0][1], clean[0][2])
      );
    }

    // Parallel-transport frame along curve for twist-free smooth tubes
    const positions = [], normals = [], uvs = [], indices = [];
    let prevT = V3.norm(V3.sub(clean[1], clean[0]));
    const initRef = Math.abs(prevT[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let N = V3.norm(V3.cross(V3.cross(prevT, initRef), prevT));
    let B = V3.norm(V3.cross(prevT, N));

    for (let i = 0; i < clean.length; i++) {
      const p = clean[i];
      const T = i === 0
        ? prevT
        : i === clean.length - 1
        ? V3.norm(V3.sub(clean[i], clean[i - 1]))
        : V3.norm(V3.add(V3.norm(V3.sub(clean[i], clean[i - 1])), V3.norm(V3.sub(clean[i + 1], clean[i]))));

      // Rotate previous frame cleanly toward new tangent
      const dot = V3.dot(prevT, T);
      if (i > 0 && dot < 0.9999) {
        const ref = V3.cross(prevT, T);
        const refLen = V3.len(ref);
        if (refLen > 1e-5) {
          // Project N perpendicular to new T
          const proj = V3.sub(N, V3.scale(T, V3.dot(N, T)));
          const plen = V3.len(proj);
          if (plen > 1e-4) N = V3.scale(proj, 1 / plen);
          B = V3.norm(V3.cross(T, N));
        }
      }
      prevT = T;

      for (let j = 0; j <= radSeg; j++) {
        const a = (j / radSeg) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        const nx = N[0] * ca + B[0] * sa;
        const ny = N[1] * ca + B[1] * sa;
        const nz = N[2] * ca + B[2] * sa;
        positions.push(p[0] + nx * radius, p[1] + ny * radius, p[2] + nz * radius);
        normals.push(nx, ny, nz);
        uvs.push(i / (clean.length - 1), j / radSeg);
      }
    }

    const row = radSeg + 1;
    for (let i = 0; i < clean.length - 1; i++) {
      for (let j = 0; j < radSeg; j++) {
        const a = i * row + j;
        const b = (i + 1) * row + j;
        const c = (i + 1) * row + j + 1;
        const d = i * row + j + 1;
        indices.push(a, b, d, b, c, d);
      }
    }

    // Rounded start & end cap spheres so strokes terminate cleanly
    const capStart = transformGeo(
      createSphere(radius, 5, 8),
      M4.translate(clean[0][0], clean[0][1], clean[0][2])
    );
    const last = clean[clean.length - 1];
    const capEnd = transformGeo(
      createSphere(radius, 5, 8),
      M4.translate(last[0], last[1], last[2])
    );

    return mergeBuffers([
      {
        positions: new Float32Array(positions),
        normals: new Float32Array(normals),
        uvs: new Float32Array(uvs),
        indices: new Uint16Array(indices),
      },
      capStart,
      capEnd,
    ]);
  }

  SSB.Geometry = {
    createBox,
    createPlane,
    createCylinder,
    createHollowSquareTube,
    createHollowPipe,
    createTorus,
    createSphere,
    createTubeAlongCurve,
    createStrokeTube,
    mergeBuffers,
    transformGeo,
  };
})(window.SSB);
