window.SSB = window.SSB || {};

(function (SSB) {
  // Compact declarative 3D part types:
  // box:   ['b', w, h, d, [x,y,z], mat, rot?]
  // cyl:   ['c', r, h, [x,y,z], mat, rot?]
  // torus: ['t', R, r, [x,y,z], mat, rot?, arc?]
  // pipe:  ['p', rOut, rIn, h, [x,y,z], mat, rot?]
  // zone:  [min, max, rule, label]

  function buildFromParts(spec) {
    const { M4 } = SSB.Math;
    const { createBox, createCylinder, createTorus, createHollowPipe } = SSB.Geometry;
    const items = [];
    const ruleZones = [];

    for (const p of spec.parts) {
      const kind = p[0];
      let geo = null;
      let pos, mat, rot;
      if (kind === 'b') {
        geo = createBox(p[1], p[2], p[3]);
        pos = p[4]; mat = p[5]; rot = p[6] || [0, 0, 0];
      } else if (kind === 'c') {
        geo = createCylinder(p[1], p[1], p[2], 16);
        pos = p[3]; mat = p[4]; rot = p[5] || [0, 0, 0];
      } else if (kind === 't') {
        geo = createTorus(p[1], p[2], 20, 10, p[6] !== undefined ? p[6] : Math.PI * 2);
        pos = p[3]; mat = p[4]; rot = p[5] || [0, 0, 0];
      } else if (kind === 'p') {
        geo = createHollowPipe(p[1], p[2], p[3], 16);
        pos = p[4]; mat = p[5]; rot = p[6] || [0, 0, 0];
      }
      if (geo) {
        items.push({
          geo,
          matrix: M4.composeTRS(pos, rot, [1, 1, 1]),
          mat,
          castShadow: true,
          receiveShadow: true,
          tag: 'obstacle',
        });
      }
    }

    for (const z of spec.zones) {
      ruleZones.push({ min: z[0], max: z[1], rule: z[2], label: z[3] });
    }
    return { items, ruleZones };
  }

  const MAT_SVG = {
    whiteSteel: '#eef2f6',
    concreteWhite: '#e6ebf0',
    concreteBlue: '#22a6f2',
    concreteRed: '#dc3545',
    blackSteel: '#1e293b',
    weldGrey: '#94a3b8',
    woodPlank: '#c48d52',
    woodBalli: '#a88150',
    rope: '#d1b578',
    plinthLime: '#cbd5e1',
  };

  function generatePartSVG(spec) {
    const shapes = [];
    // Simple 3/4 isometric projection for crisp blueprint preview
    const proj = (x, y, z) => [
      160 + (x - z * 0.45) * 44,
      154 - y * 58 + z * 18,
    ];

    const sorted = [...spec.parts].sort((a, b) => {
      const pa = a[0] === 'b' ? a[4] : a[0] === 'p' ? a[4] : a[3];
      const pb = b[0] === 'b' ? b[4] : b[0] === 'p' ? b[4] : b[3];
      return (pa[2] - pb[2]) || (pa[1] - pb[1]);
    });

    for (const p of sorted) {
      const kind = p[0];
      const pos = kind === 'b' || kind === 'p' ? p[4] : p[3];
      const mat = kind === 'b' || kind === 'p' ? p[5] : p[4];
      const col = MAT_SVG[mat] || '#eef2f6';
      const [sx, sy] = proj(pos[0], pos[1], pos[2]);

      if (kind === 'b') {
        const w = Math.max(6, p[1] * 42);
        const h = Math.max(5, p[2] * 54);
        shapes.push(`<rect x="${(sx - w / 2).toFixed(1)}" y="${(sy - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${col}" stroke="#0f172a" stroke-opacity="0.35" stroke-width="1"/>`);
      } else if (kind === 'c' || kind === 'p') {
        const rot = (kind === 'b' || kind === 'p' ? p[6] : p[5]) || [0, 0, 0];
        const horiz = Math.abs(rot[2] || 0) > 0.7 || Math.abs(rot[0] || 0) > 0.7;
        const r = Math.max(4, p[1] * 46);
        const len = Math.max(8, (kind === 'c' ? p[2] : p[3]) * 48);
        if (horiz) {
          shapes.push(`<rect x="${(sx - len / 2).toFixed(1)}" y="${(sy - r).toFixed(1)}" width="${len.toFixed(1)}" height="${(r * 2).toFixed(1)}" rx="${r.toFixed(1)}" fill="${col}" stroke="#0f172a" stroke-opacity="0.35" stroke-width="1"/>`);
        } else {
          shapes.push(`<rect x="${(sx - r).toFixed(1)}" y="${(sy - len / 2).toFixed(1)}" width="${(r * 2).toFixed(1)}" height="${len.toFixed(1)}" rx="${(r * 0.5).toFixed(1)}" fill="${col}" stroke="#0f172a" stroke-opacity="0.35" stroke-width="1"/>`);
        }
      } else if (kind === 't') {
        const R = Math.max(8, p[1] * 42);
        const strokeW = Math.max(3, p[2] * 54);
        shapes.push(`<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${R.toFixed(1)}" stroke="${col}" stroke-width="${strokeW.toFixed(1)}" fill="none"/>`);
      }
    }

    const bgTint = spec.groundMode === 'sand' ? '#8b795c' : '#5c723f';
    return `<svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="160" cy="158" rx="136" ry="34" fill="${bgTint}" fill-opacity="0.28"/>
      ${shapes.join('')}
    </svg>`;
  }

  // Raw compact definitions for SSB-016 .. SSB-085 (all remaining distinct structures from PDF 1 & PDF 2)
  const RAW_SPECS = [
    // --- PDF 1 ---
    ['SSB-016', 'Two-Tone Slabs & Plank Bench', 'PGT', 'PDF 1 • Page 1', 'sand',
      'Cross from the front blue concrete slab over the two-tone blue/white step and elevated white plank bench.',
      ['Blue slab surfaces are CANDIDATES ONLY.', 'Elevated white plank bench is legal for planks and ballis.'],
      [
        ['b', 0.9, 0.14, 0.7, [0.9, 0.07, 1.25], 'concreteBlue'],
        ['b', 0.65, 0.14, 1.35, [-1.2, 0.07, 0.35], 'concreteBlue'],
        ['b', 0.65, 0.145, 0.65, [-1.2, 0.072, -0.05], 'concreteWhite'],
        ['b', 0.35, 0.08, 1.45, [-0.5, 0.48, 0.1], 'concreteWhite'],
        ['c', 0.045, 0.48, [-0.5, 0.24, 0.5], 'whiteSteel'],
        ['c', 0.045, 0.48, [-0.5, 0.24, -0.3], 'whiteSteel'],
        ['b', 0.55, 0.42, 0.55, [0.55, 0.21, -0.65], 'concreteBlue'],
      ],
      [[[-0.7, 0.42, -0.65], [-0.3, 0.54, 0.85], 'white', 'White Bench'], [[0.45, 0, 0.85], [1.35, 0.18, 1.6], 'blue', 'Front Blue Pad']]
    ],
    ['SSB-017', 'Three-Pipe Tripod & Crossbar', 'HGT', 'PDF 1 • Page 2', 'sand',
      'Use the horizontal white pipe crossbar and twin open-top vertical pipes embedded in concrete footings.',
      ['All white upper pipe sections are legal for material.', 'Use open-top vertical pipes as balli sockets or rope anchors.'],
      [
        ['c', 0.06, 0.68, [-0.65, 0.34, 0], 'whiteSteel'],
        ['c', 0.06, 0.68, [ 0.65, 0.34, 0], 'whiteSteel'],
        ['c', 0.062, 0.24, [-0.65, 0.12, 0], 'blackSteel'],
        ['c', 0.062, 0.24, [ 0.65, 0.12, 0], 'blackSteel'],
        ['c', 0.06, 1.65, [0, 0.68, 0], 'whiteSteel', [0, 0, Math.PI / 2]],
        ['p', 0.055, 0.04, 0.62, [0, 0.31, -0.45], 'whiteSteel'],
        ['p', 0.055, 0.04, 0.56, [0, 0.28,  0.45], 'whiteSteel'],
      ],
      [[[-0.85, 0.60, -0.08], [0.85, 0.76, 0.08], 'white', 'White Crossbar']]
    ],
    ['SSB-018', 'Triple Vertical Black-Base Posts', 'HGT', 'PDF 1 • Page 4', 'sand',
      'Three staggered vertical white pipes with black bases forming a triangular post cluster.',
      ['Upper white pipe shafts are legal for lashing rope or resting ballis.', 'Avoid touching the ground inside the pit.'],
      [
        ['c', 0.055, 1.05, [-0.55, 0.525, -0.35], 'whiteSteel'],
        ['c', 0.057, 0.42, [-0.55, 0.21, -0.35], 'blackSteel'],
        ['c', 0.055, 1.05, [ 0.55, 0.525, -0.35], 'whiteSteel'],
        ['c', 0.057, 0.42, [ 0.55, 0.21, -0.35], 'blackSteel'],
        ['c', 0.055, 0.85, [ 0.0,  0.425,  0.45], 'whiteSteel'],
        ['c', 0.057, 0.34, [ 0.0,  0.17,  0.45], 'blackSteel'],
      ],
      [[[-0.62, 0.42, -0.42], [0.62, 1.06, 0.52], 'white', 'White Upper Posts']]
    ],
    ['SSB-019', 'Twin White Frames & Sunken Tyre', 'PGT', 'PDF 1 • Page 5', 'grass',
      'Bridge from the front 3-legged white frame across the sunken blue/white tyre ring to the rear white gantry.',
      ['Sunken tyre rim is WHITE on outer lip and BLUE inside.', 'Both front and rear white frames are legal for equipment.'],
      [
        ['b', 1.15, 0.07, 0.28, [0, 0.82, 0.85], 'whiteSteel'],
        ['c', 0.038, 0.82, [-0.48, 0.41, 0.85], 'whiteSteel'],
        ['c', 0.038, 0.82, [ 0.48, 0.41, 0.85], 'whiteSteel'],
        ['t', 0.42, 0.09, [0, 0.06, -0.15], 'concreteBlue', [Math.PI / 2, 0, 0]],
        ['t', 0.46, 0.07, [0, 0.04, -0.15], 'concreteWhite', [Math.PI / 2, 0, 0]],
        ['b', 1.35, 0.08, 0.26, [0, 0.96, -0.95], 'whiteSteel'],
        ['c', 0.042, 0.96, [-0.58, 0.48, -0.95], 'whiteSteel'],
        ['c', 0.042, 0.96, [ 0.58, 0.48, -0.95], 'whiteSteel'],
      ],
      [[[-0.6, 0.76, 0.68], [0.6, 0.88, 1.02], 'white', 'Front White Frame'], [[-0.46, 0.0, -0.60], [0.46, 0.16, 0.30], 'blue', 'Blue Tyre Ring'], [[-0.7, 0.90, -1.1], [0.7, 1.02, -0.8], 'white', 'Rear White Frame']]
    ],
    ['SSB-020', 'Twin Parallel Benches & Sloped Ramp', 'PGT', 'PDF 1 • Page 6', 'sand',
      'Negotiate the sloped front bench, central staggered crossbar, and parallel elevated white benches.',
      ['White bench tops and crossbars are legal.', 'Use a plank to bridge between the sloped ramp and central bar.'],
      [
        ['b', 0.32, 0.07, 1.15, [-1.25, 0.34, 0.95], 'concreteWhite', [-0.28, 0, 0]],
        ['c', 0.04, 0.34, [-1.25, 0.17, 1.25], 'blackSteel'],
        ['c', 0.045, 0.95, [0, 0.68, 0.2], 'whiteSteel', [0, 0, Math.PI / 2]],
        ['c', 0.045, 0.68, [-0.42, 0.34, 0.2], 'whiteSteel'],
        ['c', 0.045, 0.68, [ 0.42, 0.34, 0.2], 'whiteSteel'],
        ['b', 1.25, 0.08, 0.26, [0.1, 0.88, -0.85], 'concreteWhite'],
        ['b', 1.25, 0.08, 0.26, [0.1, 0.62, -0.55], 'concreteWhite'],
        ['c', 0.04, 0.88, [-0.45, 0.44, -0.85], 'whiteSteel'],
        ['c', 0.04, 0.88, [ 0.65, 0.44, -0.85], 'whiteSteel'],
      ],
      [[[-1.45, 0.18, 0.35], [-1.05, 0.55, 1.55], 'white', 'Sloped Bench'], [[-0.55, 0.82, -1.0], [0.75, 0.94, -0.7], 'white', 'Upper Rear Bench']]
    ],
    ['SSB-021', 'Multi-Level Staggered White Benches', 'PGT', 'PDF 1 • Page 8', 'grass',
      'Three staggered horizontal white benches with black-painted lower legs across a wide grass pit.',
      ['All white bench tops are legal for candidates and equipment.', 'Lower black leg collars indicate ground clearance boundary.'],
      [
        ['b', 1.45, 0.08, 0.28, [-0.85, 0.62, 0.85], 'concreteWhite'],
        ['c', 0.04, 0.62, [-1.45, 0.31, 0.85], 'blackSteel'],
        ['c', 0.04, 0.62, [-0.25, 0.31, 0.85], 'blackSteel'],
        ['b', 1.45, 0.08, 0.28, [0.25, 0.86, -0.35], 'concreteWhite'],
        ['c', 0.04, 0.86, [-0.35, 0.43, -0.35], 'blackSteel'],
        ['c', 0.04, 0.86, [ 0.85, 0.43, -0.35], 'blackSteel'],
        ['b', 0.95, 0.08, 0.24, [1.35, 0.55, 0.25], 'concreteWhite'],
        ['c', 0.038, 0.55, [0.95, 0.275, 0.25], 'blackSteel'],
        ['c', 0.038, 0.55, [1.75, 0.275, 0.25], 'blackSteel'],
      ],
      [[[-1.6, 0.56, 0.68], [-0.1, 0.68, 1.02], 'white', 'Front Bench'], [[-0.5, 0.80, -0.5], [1.0, 0.92, -0.2], 'white', 'Rear High Bench']]
    ],
    ['SSB-022', 'Circular Ring with Central Blue Pad & T-Posts', 'Command Task', 'PDF 1 • Page 9', 'sand',
      'Reach the central blue concrete pad inside the circular ring using perimeter T-posts and white hurdle gates.',
      ['Central square pad is BLUE (candidates only).', 'Blue-painted arc on the front ring curb is CANDIDATES ONLY.', 'Perimeter white T-posts and low hurdle are legal for material.'],
      [
        ['t', 2.4, 0.05, [0, 0.03, 0], 'concreteWhite'],
        ['t', 2.4, 0.055, [0, 0.032, 0], 'concreteBlue', [0, 0, 0], 1.2],
        ['b', 0.85, 0.16, 0.75, [0, 0.08, 0], 'concreteBlue'],
        ['b', 0.42, 0.22, 0.42, [0, 0.18, 0], 'concreteWhite'],
        ['c', 0.045, 0.68, [1.65, 0.34, 0.95], 'whiteSteel'],
        ['b', 0.55, 0.06, 0.12, [1.65, 0.68, 0.95], 'whiteSteel'],
        ['b', 0.85, 0.06, 0.08, [-2.15, 0.52, -0.25], 'whiteSteel', [0, 1.2, 0]],
        ['c', 0.04, 0.52, [-2.3, 0.26, -0.55], 'whiteSteel'],
      ],
      [[[-0.45, 0.0, -0.4], [0.45, 0.22, 0.4], 'blue', 'Central Blue Pad'], [[1.35, 0.62, 0.85], [1.95, 0.74, 1.05], 'white', 'Perimeter T-Post']]
    ],
    ['SSB-023', 'Stepping Pedestals & Angled Circular Drum', 'PGT', 'PDF 1 • Page 12', 'grass',
      'Cross via four staggered concrete stepping pedestals and the central tilted circular white drum.',
      ['White pedestal tops and angled drum are legal for planks.', 'Black lower posts indicate pit height.'],
      [
        ['b', 0.42, 0.10, 0.42, [-1.45, 0.52, 0.55], 'concreteWhite'],
        ['c', 0.04, 0.52, [-1.45, 0.26, 0.55], 'blackSteel'],
        ['b', 0.46, 0.10, 0.46, [-1.05, 0.78, 0.15], 'concreteWhite'],
        ['c', 0.045, 0.78, [-1.05, 0.39, 0.15], 'blackSteel'],
        ['b', 0.42, 0.14, 0.42, [-0.55, 0.07, 0.85], 'concreteWhite'],
        ['c', 0.42, 0.42, [0.15, 0.24, -0.15], 'concreteWhite', [0.22, 0, 0]],
        ['b', 0.38, 0.14, 0.38, [1.35, 0.07, -0.55], 'concreteWhite'],
      ],
      [[[-1.68, 0.46, 0.34], [-1.22, 0.58, 0.76], 'white', 'Pedestal 1'], [[-0.28, 0.0, -0.58], [0.58, 0.50, 0.28], 'white', 'Tilted Drum']]
    ],
    ['SSB-024', 'Twin-Post Crossbar, Red Table & Triple Pipes', 'PGT', 'PDF 1 • Page 13', 'sand',
      'Combine the front white goalpost with dual open pipes, mid-course red-top table, and distant white bench.',
      ['Red top edge on the mid-course table is Out of Bounds.', 'Front white crossbar and twin vertical pipes are legal.'],
      [
        ['c', 0.05, 0.78, [-0.55, 0.39, 1.15], 'whiteSteel'],
        ['c', 0.05, 0.78, [ 0.55, 0.39, 1.15], 'whiteSteel'],
        ['c', 0.052, 0.34, [-0.55, 0.17, 1.15], 'blackSteel'],
        ['c', 0.052, 0.34, [ 0.55, 0.17, 1.15], 'blackSteel'],
        ['c', 0.048, 1.25, [0, 0.78, 1.15], 'whiteSteel', [0, 0, Math.PI / 2]],
        ['p', 0.048, 0.036, 0.58, [-0.15, 0.29, 1.35], 'whiteSteel'],
        ['p', 0.048, 0.036, 0.68, [ 0.15, 0.34, 0.95], 'whiteSteel'],
        ['b', 1.25, 0.07, 0.28, [0, 0.88, -0.55], 'concreteRed'],
        ['c', 0.04, 0.88, [-0.52, 0.44, -0.55], 'whiteSteel'],
        ['c', 0.04, 0.88, [ 0.52, 0.44, -0.55], 'whiteSteel'],
      ],
      [[[-0.65, 0.72, 1.05], [0.65, 0.85, 1.25], 'white', 'Front Crossbar'], [[-0.65, 0.82, -0.72], [0.65, 0.95, -0.38], 'red', 'Red-Top Table']]
    ],
    ['SSB-025', 'Circular Ring with Rope-Lashed Table', 'Command Task', 'PDF 1 • Page 14', 'sand',
      'Command circle with a central blue-marked bench, front triple T-posts, and side white gate.',
      ['Blue center strip on the main table is CANDIDATES ONLY.', 'Three front white T-posts and side gate are legal for material.'],
      [
        ['t', 2.4, 0.05, [0, 0.03, 0], 'concreteWhite'],
        ['b', 1.35, 0.08, 0.32, [0, 0.82, -0.1], 'concreteWhite'],
        ['b', 0.45, 0.085, 0.33, [0, 0.825, -0.1], 'concreteBlue'],
        ['c', 0.042, 0.82, [-0.58, 0.41, -0.1], 'whiteSteel'],
        ['c', 0.042, 0.82, [ 0.58, 0.41, -0.1], 'whiteSteel'],
        ['c', 0.04, 0.58, [-1.45, 0.29, 1.15], 'whiteSteel'],
        ['c', 0.04, 0.68, [-1.05, 0.34, 0.85], 'whiteSteel'],
        ['c', 0.04, 0.62, [-0.65, 0.31, 0.95], 'whiteSteel'],
        ['b', 0.75, 0.06, 0.06, [1.65, 0.64, 0.35], 'whiteSteel', [0, 1.2, 0]],
      ],
      [[[-0.25, 0.78, -0.28], [0.25, 0.90, 0.08], 'blue', 'Blue Table Center'], [[-0.68, 0.78, -0.28], [-0.25, 0.88, 0.08], 'white', 'White Table Left']]
    ],
    ['SSB-026', 'Red-End Bench & Crossed Dual Frame', 'PGT', 'PDF 1 • Page 17', 'grass',
      'Cross from the red-tipped bench to the perpendicular crossed dual-post frame on the right.',
      ['Red end cap on the left bench is Out of Bounds.', 'Blue side edge is CANDIDATES ONLY; white center and crossed frame are legal.'],
      [
        ['b', 1.35, 0.08, 0.32, [-1.05, 0.82, 0.35], 'concreteWhite'],
        ['b', 0.32, 0.085, 0.33, [-1.56, 0.825, 0.35], 'concreteRed'],
        ['b', 0.95, 0.09, 0.06, [-0.95, 0.82, 0.50], 'concreteBlue'],
        ['c', 0.042, 0.82, [-1.55, 0.41, 0.35], 'whiteSteel'],
        ['c', 0.042, 0.82, [-0.55, 0.41, 0.35], 'whiteSteel'],
        ['b', 1.25, 0.06, 0.06, [1.05, 0.88, 0.15], 'whiteSteel'],
        ['b', 0.06, 0.06, 1.15, [0.95, 0.88, 0.15], 'whiteSteel'],
        ['c', 0.04, 0.88, [0.48, 0.44, 0.15], 'whiteSteel'],
        ['c', 0.04, 0.88, [1.62, 0.44, 0.15], 'whiteSteel'],
      ],
      [[[-1.75, 0.78, 0.15], [-1.38, 0.90, 0.55], 'red', 'Red Bench Tip'], [[0.45, 0.82, -0.4], [1.65, 0.94, 0.7], 'white', 'Crossed White Frame']]
    ],
    ['SSB-027', 'Parallel Red-Center Hurdles & Blue Blocks', 'HGT', 'PDF 1 • Page 18', 'grass',
      'Two parallel white pipe hurdles with red center bands, flanked by low blue concrete blocks.',
      ['Red center bands on both hurdle bars are Out of Bounds.', 'Blue concrete blocks are CANDIDATES ONLY.', 'White outer corners of both hurdles are legal for material.'],
      [
        ['b', 0.55, 0.22, 0.48, [-1.05, 0.11, 0.85], 'concreteBlue'],
        ['b', 0.55, 0.22, 0.48, [-1.05, 0.11, -0.15], 'concreteBlue'],
        ['c', 0.042, 0.85, [-0.45, 0.425, 0.65], 'whiteSteel'],
        ['c', 0.042, 0.85, [-0.45, 0.425, -0.65], 'whiteSteel'],
        ['c', 0.042, 1.35, [-0.45, 0.85, 0], 'whiteSteel', [Math.PI / 2, 0, 0]],
        ['c', 0.045, 0.55, [-0.45, 0.85, 0], 'concreteRed', [Math.PI / 2, 0, 0]],
        ['c', 0.042, 0.85, [0.45, 0.425, 0.65], 'whiteSteel'],
        ['c', 0.042, 0.85, [0.45, 0.425, -0.65], 'whiteSteel'],
        ['c', 0.042, 1.35, [0.45, 0.85, 0], 'whiteSteel', [Math.PI / 2, 0, 0]],
        ['c', 0.045, 0.55, [0.45, 0.85, 0], 'concreteRed', [Math.PI / 2, 0, 0]],
      ],
      [[[-0.52, 0.78, -0.28], [-0.38, 0.92, 0.28], 'red', 'Red Center Hurdle 1'], [[0.38, 0.78, -0.28], [0.52, 0.92, 0.28], 'red', 'Red Center Hurdle 2'], [[-1.35, 0, 0.58], [-0.75, 0.24, 1.12], 'blue', 'Front Blue Block']]
    ],
    ['SSB-028', 'White Table with Blue Slot & Low Arch', 'PGT', 'PDF 1 • Page 19', 'grass',
      'Wide white plank table featuring a recessed blue central slot, paired with a low white front arch.',
      ['Blue recessed slot on the table top is CANDIDATES ONLY.', 'Outer white table deck and low front arch are legal.'],
      [
        ['b', 1.65, 0.08, 0.55, [0, 0.88, -0.15], 'concreteWhite'],
        ['b', 0.75, 0.09, 0.22, [0, 0.885, -0.15], 'concreteBlue'],
        ['b', 0.06, 0.88, 0.06, [-0.75, 0.44, 0.08], 'whiteSteel'],
        ['b', 0.06, 0.88, 0.06, [ 0.75, 0.44, 0.08], 'whiteSteel'],
        ['b', 0.06, 0.88, 0.06, [-0.75, 0.44, -0.38], 'whiteSteel'],
        ['b', 0.06, 0.88, 0.06, [ 0.75, 0.44, -0.38], 'whiteSteel'],
        ['b', 0.65, 0.06, 0.06, [0, 0.42, 0.95], 'whiteSteel'],
        ['c', 0.032, 0.42, [-0.28, 0.21, 0.95], 'whiteSteel'],
        ['c', 0.032, 0.42, [ 0.28, 0.21, 0.95], 'whiteSteel'],
      ],
      [[[-0.38, 0.84, -0.28], [0.38, 0.95, -0.02], 'blue', 'Blue Table Slot'], [[-0.85, 0.82, -0.45], [-0.4, 0.94, 0.15], 'white', 'White Table Wing']]
    ],
    ['SSB-029', 'Sunken Tyre Pit & Angled Blue-Border Frame', 'PGT', 'PDF 1 • Page 20', 'sand',
      'Start from the raised blue square pad over a sunken tyre ring toward the angled white frame inside blue border curbs.',
      ['Raised blue pad and blue border curbs are CANDIDATES ONLY.', 'Angled white frame and low T-hooks are legal for material.'],
      [
        ['b', 0.85, 0.22, 0.85, [-1.15, 0.11, 1.15], 'concreteBlue'],
        ['t', 0.36, 0.08, [-0.45, 0.04, 0.95], 'blackSteel', [Math.PI / 2, 0, 0]],
        ['b', 1.35, 0.10, 0.32, [0.95, 0.05, 0.85], 'concreteBlue'],
        ['b', 0.32, 0.10, 1.35, [0.25, 0.05, 0.15], 'concreteBlue'],
        ['b', 1.15, 0.06, 0.06, [0.95, 0.88, -0.35], 'whiteSteel'],
        ['c', 0.038, 0.88, [0.42, 0.44, -0.35], 'whiteSteel'],
        ['c', 0.038, 0.88, [1.48, 0.44, -0.35], 'whiteSteel'],
      ],
      [[[-1.6, 0, 0.7], [-0.7, 0.24, 1.6], 'blue', 'Front Blue Pad'], [[0.38, 0.82, -0.42], [1.55, 0.94, -0.28], 'white', 'Elevated White Frame']]
    ],
    ['SSB-030', 'Twin Open-Top Pipes & Concrete Cubes', 'Command Task', 'PDF 1 • Page 21', 'grass',
      'Two vertical open-top white pipes with side flange fins flanked by white and blue concrete cubes.',
      ['Blue concrete cube is CANDIDATES ONLY.', 'White cubes and open-top pipe sockets are legal for ballis and planks.'],
      [
        ['b', 0.52, 0.24, 0.52, [-0.65, 0.12, -0.85], 'concreteBlue'],
        ['b', 0.54, 0.26, 0.54, [ 0.75, 0.13, -0.65], 'concreteWhite'],
        ['b', 0.54, 0.26, 0.54, [ 0.35, 0.13,  0.85], 'concreteWhite'],
        ['p', 0.055, 0.042, 1.05, [-0.75, 0.525, 0.15], 'whiteSteel'],
        ['p', 0.055, 0.042, 1.05, [ 0.65, 0.525, 0.15], 'whiteSteel'],
      ],
      [[[-0.92, 0, -1.12], [-0.38, 0.26, -0.58], 'blue', 'Rear Blue Cube'], [[0.08, 0, 0.58], [0.62, 0.28, 1.12], 'white', 'Front White Cube']]
    ],
    ['SSB-031', 'Red/White Goalpost & Circular Ring', 'Command Task', 'PDF 1 • Page 22', 'sand',
      'Tall red-and-white striped goalpost gate on the perimeter of a circular Command Task ring with central blue pad.',
      ['Red lower post sections are Out of Bounds.', 'White top bar of the goalpost and side frames are legal.'],
      [
        ['t', 2.4, 0.05, [0, 0.03, 0], 'concreteWhite'],
        ['c', 0.05, 1.15, [-0.65, 0.575, 1.85], 'concreteRed'],
        ['c', 0.05, 1.15, [ 0.65, 0.575, 1.85], 'concreteRed'],
        ['c', 0.05, 1.42, [0, 1.15, 1.85], 'whiteSteel', [0, 0, Math.PI / 2]],
        ['b', 0.55, 0.18, 0.55, [0, 0.09, 0], 'concreteBlue'],
        ['b', 0.95, 0.06, 0.06, [0, 0.55, 0.95], 'whiteSteel'],
      ],
      [[[-0.72, 1.08, 1.78], [0.72, 1.22, 1.92], 'white', 'Goalpost Top Bar'], [[-0.3, 0, -0.3], [0.3, 0.2, 0.3], 'blue', 'Center Blue Pad']]
    ],
    ['SSB-032', 'L-Shaped White Bench & Double Hurdle', 'PGT', 'PDF 1 • Page 23', 'grass',
      'Front L-shaped white wooden/steel bench leading to a red-and-white double hurdle gate.',
      ['L-shaped white bench is legal for both candidates and planks.', 'Red-painted half of the rear hurdle is Out of Bounds.'],
      [
        ['b', 1.45, 0.08, 0.28, [-0.45, 0.64, 0.75], 'concreteWhite', [0, 0.35, 0]],
        ['b', 1.45, 0.08, 0.28, [ 0.65, 0.64, 0.75], 'concreteWhite', [0, -0.35, 0]],
        ['c', 0.04, 0.64, [-1.05, 0.32, 0.52], 'whiteSteel'],
        ['c', 0.04, 0.64, [ 0.10, 0.32, 0.98], 'whiteSteel'],
        ['c', 0.04, 0.64, [ 1.25, 0.32, 0.52], 'whiteSteel'],
        ['b', 0.65, 0.06, 0.06, [-0.32, 0.85, -0.85], 'concreteRed'],
        ['b', 0.65, 0.06, 0.06, [ 0.33, 0.85, -0.85], 'whiteSteel'],
        ['c', 0.038, 0.85, [-0.65, 0.425, -0.85], 'concreteRed'],
        ['c', 0.038, 0.85, [ 0.65, 0.425, -0.85], 'whiteSteel'],
      ],
      [[[-1.1, 0.58, 0.4], [1.3, 0.72, 1.05], 'white', 'L-Shaped White Bench'], [[-0.68, 0.78, -0.92], [0.0, 0.92, -0.78], 'red', 'Red Hurdle Half']]
    ],
    ['SSB-033', 'Tri-Color Circular Pie Pad & L-Slab', 'PGT', 'PDF 1 • Page 24', 'sand',
      'Low concrete course featuring a Red-White-Blue pie-sliced circular pad, an L-shaped slab, and a wide blue-striped block.',
      ['Red wedge of the circular pad is Out of Bounds.', 'Blue zones are CANDIDATES ONLY.', 'White wedges and white slab zones are legal for material.'],
      [
        ['c', 0.52, 0.16, [0, 0.08, -0.15], 'concreteWhite'],
        ['c', 0.52, 0.165, [0, 0.082, -0.15], 'concreteBlue'],
        ['b', 0.42, 0.17, 0.42, [-0.15, 0.085, -0.30], 'concreteRed'],
        ['b', 1.25, 0.14, 0.65, [-1.25, 0.07, 1.15], 'concreteWhite'],
        ['b', 1.25, 0.145, 0.22, [-1.25, 0.072, 0.92], 'concreteBlue'],
        ['b', 0.95, 0.28, 0.95, [1.25, 0.14, 0.85], 'concreteWhite'],
        ['b', 0.96, 0.285, 0.35, [1.25, 0.142, 0.85], 'concreteBlue'],
        ['b', 0.85, 0.14, 0.42, [-1.35, 0.07, -0.55], 'concreteWhite'],
      ],
      [[[-0.38, 0, -0.52], [0.08, 0.19, -0.08], 'red', 'Red Pie Wedge'], [[0.75, 0, 0.65], [1.75, 0.30, 1.05], 'blue', 'Blue Block Strip'], [[-1.85, 0, 0.9], [-0.65, 0.16, 1.45], 'white', 'Front White Slab']]
    ],
    ['SSB-034', 'Circular Ring with Blue Crossbar & Hooks', 'Command Task', 'PDF 1 • Page 25', 'sand',
      'Command ring featuring a blue horizontal crossbar coupled to a white pipe sleeve and a second standalone T-hook.',
      ['Horizontal blue bar on the left is CANDIDATES ONLY.', 'White pipe sleeves and central blue/white block are key anchors.'],
      [
        ['t', 2.45, 0.05, [0, 0.03, 0], 'concreteWhite'],
        ['b', 0.72, 0.16, 0.72, [0, 0.08, 0], 'concreteBlue'],
        ['b', 0.38, 0.28, 0.38, [0, 0.14, 0], 'concreteWhite'],
        ['c', 0.05, 0.95, [-1.75, 0.475, 0.85], 'concreteBlue', [0, 0.5, Math.PI / 2]],
        ['c', 0.045, 0.55, [-2.1, 0.275, 1.05], 'whiteSteel'],
        ['p', 0.07, 0.052, 0.45, [-1.42, 0.45, 0.65], 'whiteSteel', [Math.PI / 2, 0, 0]],
        ['p', 0.06, 0.045, 0.42, [-0.85, 0.42, 1.35], 'whiteSteel', [Math.PI / 2, 0, 0]],
        ['c', 0.04, 0.42, [-0.85, 0.21, 1.35], 'whiteSteel'],
      ],
      [[[-2.15, 0.4, 0.55], [-1.35, 0.55, 1.15], 'blue', 'Blue Crossbar'], [[-1.0, 0.35, 1.15], [-0.7, 0.50, 1.55], 'white', 'White Pipe Hook']]
    ],
    ['SSB-035', 'Black-Apex A-Frame & Blue/White Pad', 'HGT', 'PDF 1 • Page 29', 'grass',
      'Compact triangular A-frame with black upper legs behind a two-tone blue-and-white ground slab.',
      ['Front blue half of the slab is CANDIDATES ONLY.', 'White lower A-frame pipe and rear white pad are legal.'],
      [
        ['b', 0.75, 0.14, 0.75, [0, 0.07, 1.05], 'concreteWhite'],
        ['b', 0.76, 0.145, 0.38, [0, 0.072, 1.24], 'concreteBlue'],
        ['c', 0.04, 1.25, [-0.32, 0.54, 0], 'blackSteel', [0, 0, -0.45]],
        ['c', 0.04, 1.25, [ 0.32, 0.54, 0], 'blackSteel', [0, 0,  0.45]],
        ['c', 0.042, 1.15, [0, 0.08, 0], 'whiteSteel', [0, 0, Math.PI / 2]],
        ['b', 0.65, 0.14, 0.55, [0, 0.07, -1.05], 'concreteWhite'],
      ],
      [[[-0.38, 0, 1.05], [0.38, 0.16, 1.44], 'blue', 'Front Blue Pad Half'], [[-0.6, 0.04, -0.06], [0.6, 0.14, 0.06], 'white', 'A-Frame Base Bar']]
    ],
    ['SSB-036', 'Tall Box Frame & Red-Base Hook Post', 'PGT', 'PDF 1 • Page 31', 'sand',
      'Tall white rectangular steel cage frame paired with a tall red-base vertical post carrying an open top pipe.',
      ['Red lower half of the vertical post is Out of Bounds.', 'Tall white box frame and flanking white/blue pads are key crossing points.'],
      [
        ['b', 0.88, 0.06, 0.06, [0, 1.32,  0.55], 'whiteSteel'],
        ['b', 0.88, 0.06, 0.06, [0, 1.32, -0.55], 'whiteSteel'],
        ['b', 0.06, 0.06, 1.16, [-0.44, 1.32, 0], 'whiteSteel'],
        ['b', 0.06, 0.06, 1.16, [ 0.44, 1.32, 0], 'whiteSteel'],
        ['b', 0.06, 1.32, 0.06, [-0.44, 0.66,  0.55], 'whiteSteel'],
        ['b', 0.06, 1.32, 0.06, [ 0.44, 0.66,  0.55], 'whiteSteel'],
        ['b', 0.06, 1.32, 0.06, [-0.44, 0.66, -0.55], 'whiteSteel'],
        ['b', 0.06, 1.32, 0.06, [ 0.44, 0.66, -0.55], 'whiteSteel'],
        ['c', 0.055, 1.15, [-1.45, 0.575, 0.45], 'whiteSteel'],
        ['c', 0.057, 0.55, [-1.45, 0.275, 0.45], 'concreteRed'],
        ['p', 0.05, 0.036, 0.35, [-1.45, 1.12, 0.45], 'whiteSteel', [Math.PI / 2, 0, 0]],
        ['b', 0.55, 0.14, 0.55, [0.95, 0.07, 0.25], 'concreteBlue'],
      ],
      [[[-0.48, 1.26, -0.60], [0.48, 1.38, 0.60], 'white', 'Tall White Box Frame'], [[-1.55, 0, 0.35], [-1.35, 0.56, 0.55], 'red', 'Red Post Base']]
    ],
    ['SSB-037', 'Triple Hurdle Lanes & Angled A-Frame', 'PGT', 'PDF 1 • Page 33', 'grass',
      'Multi-lane PGT ground section with twin white hurdles, central vertical frame, and rear white A-frame.',
      ['White hurdle bars and central frame are legal for material.', 'Blue stepping blocks are CANDIDATES ONLY.'],
      [
        ['b', 1.15, 0.06, 0.06, [-1.35, 0.78, 0.65], 'whiteSteel'],
        ['c', 0.038, 0.78, [-1.88, 0.39, 0.65], 'whiteSteel'],
        ['c', 0.038, 0.78, [-0.82, 0.39, 0.65], 'whiteSteel'],
        ['b', 0.85, 0.06, 0.06, [0.25, 0.88, 0.45], 'whiteSteel'],
        ['c', 0.038, 0.88, [-0.15, 0.44, 0.45], 'whiteSteel'],
        ['c', 0.038, 0.88, [ 0.65, 0.44, 0.45], 'whiteSteel'],
        ['b', 1.15, 0.07, 0.28, [1.55, 0.76, 0.35], 'concreteWhite'],
        ['c', 0.04, 0.76, [1.05, 0.38, 0.35], 'whiteSteel'],
        ['c', 0.04, 0.76, [2.05, 0.38, 0.35], 'whiteSteel'],
        ['b', 0.45, 0.14, 0.45, [-0.95, 0.07, -0.35], 'concreteBlue'],
      ],
      [[[-1.9, 0.72, 0.58], [-0.8, 0.84, 0.72], 'white', 'Left Hurdle'], [[1.0, 0.70, 0.18], [2.1, 0.82, 0.52], 'white', 'Right White Table']]
    ],
    ['SSB-038', 'Tiered L-Bench & Tall Hook Frame', 'PGT', 'PDF 1 • Page 35', 'sand',
      'Two-level L-shaped white wooden bench paired with a black-and-white A-frame and tall L-post.',
      ['Upper and lower white bench decks are legal for material.', 'Black-painted leg segments mark clearance height.'],
      [
        ['b', 1.45, 0.08, 0.28, [0.85, 0.78, 0.35], 'concreteWhite', [0, 0.3, 0]],
        ['b', 1.15, 0.08, 0.28, [1.15, 0.48, 0.85], 'concreteWhite', [0, -1.2, 0]],
        ['c', 0.04, 0.78, [0.25, 0.39, 0.18], 'blackSteel'],
        ['c', 0.04, 0.48, [1.45, 0.24, 1.25], 'blackSteel'],
        ['c', 0.04, 1.15, [-1.45, 0.52, -0.25], 'blackSteel', [0, 0, -0.45]],
        ['c', 0.04, 1.15, [-0.85, 0.52, -0.25], 'blackSteel', [0, 0,  0.45]],
        ['c', 0.045, 1.35, [-1.15, 0.675, -0.85], 'whiteSteel'],
      ],
      [[[0.15, 0.72, 0.1], [1.55, 0.84, 0.6], 'white', 'Upper White Bench'], [[0.85, 0.42, 0.35], [1.55, 0.54, 1.35], 'white', 'Lower White Bench']]
    ],
    ['SSB-039', 'Black & White Cross Post & Low H-Bar', 'Command Task', 'PDF 1 • Page 39', 'sand',
      'Tall black-and-white striped cross post leading to a low H-shaped pipe hurdle and tall L-arm.',
      ['Upper white cross arms and low H-bar are legal for lashing and planks.', 'Black segments mark structural grip boundaries.'],
      [
        ['c', 0.05, 1.35, [-1.25, 0.675, 0.75], 'whiteSteel'],
        ['c', 0.052, 0.55, [-1.25, 0.62, 0.75], 'blackSteel'],
        ['c', 0.042, 0.95, [-1.25, 1.05, 0.75], 'blackSteel', [0, 0, Math.PI / 2]],
        ['c', 0.042, 0.68, [0, 0.34, 0.15], 'whiteSteel', [0, 0, Math.PI / 2]],
        ['c', 0.04, 0.65, [-0.34, 0.325, 0.15], 'blackSteel'],
        ['c', 0.04, 0.65, [ 0.34, 0.325, 0.15], 'blackSteel'],
        ['c', 0.045, 1.25, [1.45, 0.625, -0.35], 'whiteSteel'],
        ['b', 0.45, 0.06, 0.06, [1.22, 1.22, -0.35], 'whiteSteel'],
      ],
      [[[-1.75, 0.98, 0.68], [-0.75, 1.12, 0.82], 'white', 'Cross Post Arm'], [[-0.38, 0.28, 0.08], [0.38, 0.40, 0.22], 'white', 'Low H-Bar']]
    ],
    ['SSB-040', 'Square Pedestal & Dual Red-Edge Benches', 'PGT', 'PDF 1 • Page 40', 'sand',
      'Front square-top white pedestal leading to two parallel benches with red-painted outer edges.',
      ['Red outer edges on the benches are Out of Bounds.', 'Front white square pedestal and inner white bench strips are legal.'],
      [
        ['b', 0.36, 0.06, 0.36, [-1.25, 0.86, 0.95], 'concreteWhite'],
        ['c', 0.045, 0.86, [-1.25, 0.43, 0.95], 'whiteSteel'],
        ['b', 1.35, 0.07, 0.26, [-0.15, 0.82, 0.15], 'concreteWhite'],
        ['b', 1.35, 0.075, 0.06, [-0.15, 0.822, 0.26], 'concreteRed'],
        ['c', 0.04, 0.82, [-0.72, 0.41, 0.15], 'blackSteel'],
        ['c', 0.04, 0.82, [ 0.42, 0.41, 0.15], 'blackSteel'],
        ['b', 1.35, 0.07, 0.26, [1.35, 0.82, 0.25], 'concreteWhite'],
        ['c', 0.04, 0.82, [0.85, 0.41, 0.25], 'blackSteel'],
        ['c', 0.04, 0.82, [1.85, 0.41, 0.25], 'blackSteel'],
      ],
      [[[-1.45, 0.80, 0.75], [-1.05, 0.92, 1.15], 'white', 'Front Square Pedestal'], [[-0.85, 0.78, 0.22], [0.55, 0.88, 0.32], 'red', 'Red Bench Edge']]
    ],
    ['SSB-041', 'Perforated Drum (Red Arc) & X-Post', 'HGT', 'PDF 1 • Page 41', 'grass',
      'Large white cylindrical drum with circular side holes and a red top arc, paired with an X-crossed white post.',
      ['Red arc at the rear top of the drum is Out of Bounds.', 'White drum top and X-crossed post are legal for equipment.'],
      [
        ['c', 0.52, 0.54, [0, 0.27, 0.65], 'concreteWhite'],
        ['c', 0.53, 0.06, [0, 0.54, 0.45], 'concreteRed'],
        ['c', 0.14, 0.05, [-0.22, 0.25, 1.15], 'blackSteel', [Math.PI / 2, 0, 0]],
        ['c', 0.14, 0.05, [ 0.22, 0.25, 1.15], 'blackSteel', [Math.PI / 2, 0, 0]],
        ['c', 0.04, 0.95, [-0.15, 0.45, -1.15], 'whiteSteel', [0, 0, -0.45]],
        ['c', 0.04, 0.95, [ 0.15, 0.45, -1.15], 'whiteSteel', [0, 0,  0.45]],
        ['b', 0.42, 0.18, 0.42, [-0.15, 0.09, -0.95], 'concreteWhite'],
      ],
      [[[-0.55, 0.50, 0.30], [0.55, 0.60, 0.60], 'red', 'Drum Red Top Arc'], [[-0.52, 0.50, 0.60], [0.52, 0.58, 1.18], 'white', 'White Drum Top']]
    ],
    ['SSB-042', 'Four-Pad Stepping Grid & Red Bench', 'PGT', 'PDF 1 • Page 42', 'sand',
      'Four low concrete stepping benches/pads arranged in a diamond grid leading to a long red-edged right bench.',
      ['Blue stepping pad on the far left is CANDIDATES ONLY.', 'Low white front bench and central pads are legal for planks.'],
      [
        ['b', 0.95, 0.08, 0.38, [-0.85, 0.26, 0.95], 'concreteWhite'],
        ['c', 0.045, 0.26, [-1.22, 0.13, 0.95], 'blackSteel'],
        ['c', 0.045, 0.26, [-0.48, 0.13, 0.95], 'blackSteel'],
        ['b', 0.45, 0.12, 0.45, [-1.85, 0.06, 0.25], 'concreteBlue'],
        ['b', 0.45, 0.12, 0.45, [ 0.0,  0.06, 0.15], 'concreteWhite'],
        ['b', 0.68, 0.07, 0.28, [0.0, 0.62, -0.75], 'concreteWhite'],
        ['c', 0.038, 0.62, [-0.25, 0.31, -0.75], 'blackSteel'],
        ['c', 0.038, 0.62, [ 0.25, 0.31, -0.75], 'blackSteel'],
        ['b', 1.45, 0.08, 0.28, [1.55, 0.82, 0.15], 'concreteWhite'],
        ['b', 1.45, 0.085, 0.06, [1.55, 0.825, 0.28], 'concreteRed'],
      ],
      [[[-1.35, 0.22, 0.72], [-0.35, 0.32, 1.18], 'white', 'Front White Bench'], [[0.85, 0.78, 0.22], [2.25, 0.88, 0.34], 'red', 'Right Bench Red Edge']]
    ],
    ['SSB-043', 'Oval Ring with Striped Goalpost & Pads', 'Command Task', 'PDF 1 • Page 43', 'sand',
      'Oval Command Task ring featuring a tall black-and-white striped goalpost gate and two white stepping pads.',
      ['White stepping pads and goalpost top rail are legal.', 'Use a balli or plank to bridge from the perimeter pads to the goalpost.'],
      [
        ['t', 2.2, 0.05, [0, 0.03, 0], 'concreteWhite'],
        ['b', 0.42, 0.10, 0.42, [-1.15, 0.05, 0.35], 'concreteWhite'],
        ['b', 0.42, 0.10, 0.42, [-0.25, 0.05, 0.15], 'concreteWhite'],
        ['c', 0.05, 1.25, [1.15, 0.625, 0.45], 'whiteSteel'],
        ['c', 0.05, 1.25, [1.15, 0.625, -0.45], 'whiteSteel'],
        ['c', 0.052, 0.35, [1.15, 0.625, 0.45], 'blackSteel'],
        ['c', 0.052, 0.35, [1.15, 0.625, -0.45], 'blackSteel'],
        ['b', 0.12, 0.08, 1.15, [1.15, 1.25, 0], 'concreteWhite'],
      ],
      [[[1.05, 1.18, -0.58], [1.25, 1.32, 0.58], 'white', 'Goalpost Top Beam'], [[-1.38, 0, 0.12], [-0.92, 0.12, 0.58], 'white', 'Left White Pad']]
    ],
    ['SSB-044', 'A-Frame Fulcrum Pipe & Balli Lock', 'Command Task', 'PDF 1 • Page 47', 'sand',
      'Angled white A-frame bracket holding a horizontal pipe above a low vertical fulcrum post.',
      ['Use the horizontal pipe inside the A-frame as a top stop to cantilever a plank over the low vertical post.', 'Keep the load clear of the ground.'],
      [
        ['b', 0.05, 0.72, 0.05, [0.15, 0.34, 0.42], 'whiteSteel', [0.35, 0, 0]],
        ['b', 0.05, 0.72, 0.05, [0.15, 0.34, -0.42], 'whiteSteel', [-0.35, 0, 0]],
        ['b', 0.06, 0.06, 0.48, [0.15, 0.66, 0], 'whiteSteel'],
        ['c', 0.045, 1.55, [0.15, 0.60, 0], 'whiteSteel', [Math.PI / 2, 0, 0]],
        ['c', 0.05, 0.38, [-0.45, 0.19, 0], 'whiteSteel'],
        ['b', 0.38, 0.24, 0.38, [1.05, 0.12, -0.25], 'concreteWhite'],
      ],
      [[[-0.55, 0.15, -0.1], [-0.35, 0.42, 0.1], 'white', 'Fulcrum Post'], [[0.08, 0.54, -0.78], [0.22, 0.68, 0.78], 'white', 'A-Frame Cross Pipe']]
    ],
    ['SSB-045', 'Circular Ring with Blue Cross Post', 'Command Task', 'PDF 1 • Page 49', 'sand',
      'Command circle featuring a tall blue vertical cross post, two red bricks in the pit, and a rear white A-frame.',
      ['Blue vertical shaft of the cross post is CANDIDATES ONLY.', 'Red bricks on the ground are Out of Bounds.', 'White horizontal cross-arms are legal for material.'],
      [
        ['t', 2.4, 0.05, [0, 0.03, 0], 'concreteWhite'],
        ['c', 0.05, 1.25, [0.45, 0.625, 1.75], 'concreteBlue'],
        ['c', 0.04, 0.75, [0.45, 0.92, 1.75], 'whiteSteel', [0, 0, Math.PI / 2]],
        ['b', 0.35, 0.12, 0.18, [0.18, 0.06, 0.85], 'concreteRed'],
        ['b', 0.35, 0.12, 0.18, [0.58, 0.06, 0.85], 'concreteRed'],
        ['b', 0.65, 0.16, 0.55, [0, 0.08, -0.25], 'concreteWhite'],
        ['b', 0.55, 0.12, 0.35, [-0.65, 0.06, -0.45], 'concreteBlue'],
      ],
      [[[0.38, 0.0, 1.68], [0.52, 0.88, 1.82], 'blue', 'Blue Cross Post Shaft'], [[0.08, 0.86, 1.68], [0.82, 0.98, 1.82], 'white', 'White Cross Arms'], [[0, 0, 0.72], [0.75, 0.15, 0.98], 'red', 'Red Bricks']]
    ],
    ['SSB-046', 'Twin Vertical Posts with Top & Bottom L-Hooks', 'Command Task', 'PDF 1 • Page 51', 'grass',
      'Two tall white vertical posts with upper and lower L-hook brackets, flanking a central blue/white block.',
      ['Central blue-topped block is CANDIDATES ONLY.', 'Both white vertical posts and their upper/lower L-hooks are legal.'],
      [
        ['c', 0.05, 1.35, [-0.62, 0.675, 0], 'whiteSteel'],
        ['c', 0.05, 1.35, [ 0.62, 0.675, 0], 'whiteSteel'],
        ['b', 0.28, 0.05, 0.05, [-0.74, 1.32, 0], 'whiteSteel'],
        ['b', 0.28, 0.05, 0.05, [ 0.74, 1.32, 0], 'whiteSteel'],
        ['b', 0.24, 0.05, 0.05, [-0.50, 0.32, 0], 'whiteSteel'],
        ['b', 0.24, 0.05, 0.05, [ 0.50, 0.32, 0], 'whiteSteel'],
        ['b', 0.45, 0.22, 0.45, [0, 0.11, -0.35], 'concreteWhite'],
        ['b', 0.46, 0.06, 0.46, [0, 0.20, -0.35], 'concreteBlue'],
      ],
      [[[-0.88, 1.26, -0.06], [-0.56, 1.38, 0.06], 'white', 'Left Top Hook'], [[0.56, 1.26, -0.06], [0.88, 1.38, 0.06], 'white', 'Right Top Hook'], [[-0.24, 0.16, -0.58], [0.24, 0.25, -0.12], 'blue', 'Center Blue Top']]
    ],
    ['SSB-047', 'Blue/White Twin Gantry & Hanging Tyre', 'PGT', 'PDF 1 • Page 54', 'sand',
      'Dual tall gantries (left blue-topped, right red-banded with suspended tyre) linked by stepped blue concrete blocks.',
      ['Blue gantry tops and stepped blue pads are CANDIDATES ONLY.', 'Red bands on the right gantry are Out of Bounds.'],
      [
        ['c', 0.055, 2.05, [-1.45, 1.025, 0.45], 'whiteSteel'],
        ['c', 0.055, 2.05, [-1.45, 1.025, -0.35], 'whiteSteel'],
        ['c', 0.058, 0.45, [-1.45, 1.75, 0.45], 'concreteBlue'],
        ['b', 0.10, 0.10, 0.92, [-1.45, 2.05, 0.05], 'whiteSteel'],
        ['b', 0.85, 0.42, 0.65, [-2.05, 0.21, 0.65], 'concreteBlue'],
        ['c', 0.055, 2.05, [1.45, 1.025, 0.45], 'whiteSteel'],
        ['c', 0.055, 2.05, [1.45, 1.025, -0.35], 'whiteSteel'],
        ['c', 0.058, 0.25, [1.45, 1.75, 0.45], 'concreteRed'],
        ['b', 0.10, 0.10, 0.92, [1.45, 2.05, 0.05], 'whiteSteel'],
        ['t', 0.30, 0.09, [1.45, 1.18, 0.05], 'blackSteel', [0, Math.PI / 2, 0]],
      ],
      [[[-1.52, 1.5, 0.38], [-1.38, 2.0, 0.52], 'blue', 'Blue Gantry Upright'], [[1.38, 1.6, 0.38], [1.52, 1.9, 0.52], 'red', 'Red Gantry Band']]
    ],
    ['SSB-048', 'Red-Center Hurdle, Blue Block & A-Frame', 'PGT', 'PDF 1 • Page 55', 'grass',
      'Cross the low front U-brackets, red-centered white hurdle, blue stepping block, and rear white A-frame.',
      ['Red center sleeve on the hurdle is Out of Bounds.', 'Blue stepping block behind the hurdle is CANDIDATES ONLY.'],
      [
        ['c', 0.035, 0.45, [-0.28, 0.225, 1.45], 'whiteSteel'],
        ['c', 0.035, 0.45, [ 0.28, 0.225, 1.45], 'whiteSteel'],
        ['c', 0.045, 0.72, [-0.58, 0.36, 0.35], 'whiteSteel'],
        ['c', 0.045, 0.72, [ 0.58, 0.36, 0.35], 'whiteSteel'],
        ['c', 0.045, 1.24, [0, 0.72, 0.35], 'whiteSteel', [0, 0, Math.PI / 2]],
        ['c', 0.048, 0.48, [0, 0.72, 0.35], 'concreteRed', [0, 0, Math.PI / 2]],
        ['b', 0.48, 0.18, 0.48, [0, 0.09, -0.25], 'concreteBlue'],
        ['c', 0.04, 1.15, [-0.32, 0.52, -1.25], 'whiteSteel', [0, 0, -0.45]],
        ['c', 0.04, 1.15, [ 0.32, 0.52, -1.25], 'whiteSteel', [0, 0,  0.45]],
      ],
      [[[-0.25, 0.65, 0.28], [0.25, 0.79, 0.42], 'red', 'Hurdle Red Center'], [[-0.25, 0, -0.50], [0.25, 0.20, 0.0], 'blue', 'Blue Center Block']]
    ],
    ['SSB-049', 'Center Red-Stripe Elevated Bench', 'HGT', 'PDF 1 • Page 58', 'sand',
      'Narrow elevated white bench featuring a continuous central red stripe running along its entire top length.',
      ['The central Red stripe along the bench top is Out of Bounds.', 'White outer deck strips along either side are legal if width permits.'],
      [
        ['b', 0.42, 0.08, 1.65, [0, 0.86, 0], 'concreteWhite'],
        ['b', 0.10, 0.085, 1.66, [0, 0.865, 0], 'concreteRed'],
        ['c', 0.045, 0.86, [0, 0.43,  0.62], 'whiteSteel'],
        ['c', 0.045, 0.86, [0, 0.43, -0.62], 'whiteSteel'],
        ['c', 0.047, 0.32, [0, 0.16,  0.62], 'blackSteel'],
        ['c', 0.047, 0.32, [0, 0.16, -0.62], 'blackSteel'],
      ],
      [[[-0.06, 0.82, -0.84], [0.06, 0.92, 0.84], 'red', 'Center Red Stripe'], [[-0.22, 0.82, -0.82], [-0.08, 0.91, 0.82], 'white', 'White Bench Edge']]
    ],
    ['SSB-050', 'Blue Drum with Crossed Pole & Plank', 'Command Task', 'PDF 1 • Page 59', 'sand',
      'Large cylindrical blue drum supporting a crossed horizontal pipe and plank leverage arrangement.',
      ['Blue drum top is CANDIDATES ONLY unless covered by GTO brief.', 'Use the horizontal pipe to lock or lever a plank across to the rear blue block.'],
      [
        ['c', 0.48, 0.56, [0, 0.28, 0.65], 'concreteBlue'],
        ['c', 0.042, 1.15, [0, 0.60, 0.65], 'weldGrey', [Math.PI / 2, 0, 0]],
        ['b', 1.45, 0.045, 0.22, [0.55, 0.58, 0.65], 'woodPlank'],
        ['b', 0.45, 0.22, 0.45, [0, 0.11, -1.15], 'concreteBlue'],
        ['c', 0.045, 0.85, [0.45, 0.425, -1.35], 'whiteSteel'],
      ],
      [[[-0.48, 0, 0.17], [0.48, 0.58, 1.13], 'blue', 'Blue Drum'], [[-0.25, 0, -1.4], [0.25, 0.24, -0.9], 'blue', 'Rear Blue Block']]
    ],
    ['SSB-051', 'A-Frame Gate, L-Slab & Tall Tyre Gantry', 'PGT', 'PDF 1 • Page 62', 'sand',
      'Left tall A-frame gate paired with a central blue L-slab, stepped block, and rear hanging tyre gantry.',
      ['Left tall white A-frame gate is legal for material.', 'Blue L-slab and stepped blue pad are CANDIDATES ONLY.'],
      [
        ['c', 0.042, 1.35, [-1.45, 0.65, 0.35], 'whiteSteel', [0, 0, -0.25]],
        ['c', 0.042, 1.35, [-0.95, 0.65, 0.35], 'whiteSteel', [0, 0,  0.25]],
        ['b', 0.65, 0.06, 0.06, [-1.20, 1.28, 0.35], 'whiteSteel'],
        ['b', 0.95, 0.14, 0.55, [-0.15, 0.07, 0.65], 'concreteBlue'],
        ['b', 0.55, 0.14, 0.75, [ 0.15, 0.07, 0.25], 'concreteBlue'],
        ['b', 0.55, 0.55, 0.95, [1.45, 0.275, 0.25], 'concreteWhite'],
        ['b', 0.56, 0.08, 0.96, [1.45, 0.52, 0.25], 'concreteBlue'],
      ],
      [[[-1.55, 1.22, 0.28], [-0.85, 1.34, 0.42], 'white', 'A-Frame Top Bar'], [[-0.65, 0, -0.15], [0.45, 0.16, 0.95], 'blue', 'Blue L-Slab']]
    ],
    ['SSB-052', 'Blue-White-Blue Long Curb & Center Bar', 'PGT', 'PDF 1 • Page 64', 'grass',
      'Long horizontal starting curb painted Blue-White-Blue with a perpendicular central white balance bar.',
      ['Blue outer curb wings are CANDIDATES ONLY.', 'Central white curb section and perpendicular white bar are legal.'],
      [
        ['b', 0.95, 0.14, 0.22, [-0.95, 0.07, 0.95], 'concreteBlue'],
        ['b', 0.95, 0.14, 0.22, [ 0.0,  0.07, 0.95], 'concreteWhite'],
        ['b', 0.95, 0.14, 0.22, [ 0.95, 0.07, 0.95], 'concreteBlue'],
        ['b', 0.22, 0.16, 1.15, [0, 0.08, -0.35], 'concreteWhite'],
        ['b', 0.48, 0.14, 0.42, [-1.45, 0.07, 0.15], 'concreteBlue'],
        ['b', 0.48, 0.14, 0.42, [ 1.45, 0.07, 0.15], 'concreteBlue'],
      ],
      [[[-1.45, 0, 0.82], [-0.48, 0.16, 1.08], 'blue', 'Left Blue Curb'], [[-0.48, 0, 0.82], [0.48, 0.16, 1.08], 'white', 'Center White Curb'], [[-0.14, 0, -0.95], [0.14, 0.18, 0.25], 'white', 'Center White Bar']]
    ],
    ['SSB-053', 'Circular Ring with Twin-Arm Post & Blue Blocks', 'Command Task', 'PDF 1 • Page 66', 'sand',
      'Command circle with a central blue-topped mound, twin horizontal-arm post on the right, and rear vertical hook.',
      ['Central blue pad and rectangular blue block are CANDIDATES ONLY.', 'Right twin-arm white post is legal for cantilevering planks.'],
      [
        ['t', 2.4, 0.05, [0, 0.03, 0], 'concreteWhite'],
        ['b', 0.55, 0.16, 0.55, [0, 0.08, 0], 'concreteBlue'],
        ['b', 0.35, 0.14, 0.25, [-0.55, 0.07, 0.25], 'concreteBlue'],
        ['c', 0.05, 0.95, [1.55, 0.475, 0.15], 'whiteSteel'],
        ['c', 0.04, 0.48, [1.32, 0.72, 0.15], 'whiteSteel', [0, 0, Math.PI / 2]],
        ['c', 0.04, 0.48, [1.55, 0.56, 0.38], 'whiteSteel', [Math.PI / 2, 0, 0]],
        ['c', 0.045, 0.72, [-0.25, 0.36, -1.65], 'whiteSteel'],
      ],
      [[[-0.3, 0, -0.3], [0.3, 0.18, 0.3], 'blue', 'Central Blue Pad'], [[1.05, 0.50, 0.08], [1.62, 0.78, 0.62], 'white', 'Twin-Arm White Post']]
    ],
    ['SSB-054', 'Blue Dome Igloo, X-Post & Red-Base Hook', 'PGT', 'PDF 1 • Page 69', 'sand',
      'Distinctive blue-topped cylindrical igloo shelter paired with a red-banded X-post and red-base L-hook.',
      ['Blue dome top on the igloo is CANDIDATES ONLY.', 'Red post bases are Out of Bounds.', 'White igloo side walls and upper L-hook are legal.'],
      [
        ['c', 0.46, 0.48, [1.25, 0.24, 0.25], 'concreteWhite'],
        ['c', 0.47, 0.14, [1.25, 0.48, 0.25], 'concreteBlue'],
        ['b', 0.48, 0.34, 0.25, [1.25, 0.17, 0.62], 'blackSteel'],
        ['c', 0.045, 0.92, [-0.45, 0.46, -0.25], 'whiteSteel'],
        ['c', 0.047, 0.24, [-0.45, 0.62, -0.25], 'concreteRed'],
        ['c', 0.04, 0.95, [-0.15, 0.45, -0.45], 'whiteSteel', [0, 0, -0.45]],
        ['c', 0.04, 0.95, [ 0.15, 0.45, -0.45], 'whiteSteel', [0, 0,  0.45]],
        ['c', 0.048, 0.95, [-1.45, 0.475, 0.85], 'concreteRed'],
        ['b', 0.35, 0.06, 0.06, [-1.30, 0.95, 0.85], 'whiteSteel'],
        ['b', 0.55, 0.28, 0.48, [-0.95, 0.14, 0.25], 'concreteBlue'],
      ],
      [[[0.75, 0.42, -0.25], [1.75, 0.58, 0.75], 'blue', 'Igloo Blue Dome'], [[-1.55, 0, 0.75], [-1.35, 0.75, 0.95], 'red', 'Red L-Hook Base'], [[-1.50, 0.90, 0.78], [-1.10, 1.00, 0.92], 'white', 'White L-Hook Arm']]
    ],
    ['SSB-055', 'Black & White L-Post & Low Hurdle', 'HGT', 'PDF 1 • Page 72', 'sand',
      'Tall black-and-white striped inverted-L post overlooking a low white hurdle and black-apex A-frame.',
      ['White segments on the L-post and low hurdle are legal for lashing and planks.'],
      [
        ['c', 0.05, 1.45, [1.25, 0.725, 0.55], 'whiteSteel'],
        ['c', 0.052, 0.55, [1.25, 0.55, 0.55], 'blackSteel'],
        ['b', 0.85, 0.08, 0.08, [0.85, 1.42, 0.55], 'whiteSteel'],
        ['b', 0.42, 0.085, 0.085, [0.85, 1.42, 0.55], 'blackSteel'],
        ['b', 0.85, 0.06, 0.06, [-0.85, 0.48, 0.35], 'whiteSteel'],
        ['c', 0.04, 0.65, [-1.25, 0.325, 0.35], 'blackSteel'],
        ['c', 0.04, 0.65, [-0.45, 0.325, 0.35], 'blackSteel'],
      ],
      [[[0.42, 1.36, 0.48], [1.30, 1.48, 0.62], 'white', 'Tall L-Post Arm'], [[-1.28, 0.44, 0.28], [-0.42, 0.54, 0.42], 'white', 'Low Hurdle Bar']]
    ],
    ['SSB-056', 'Brick-Border Circle & Central White Drum', 'Command Task', 'PDF 1 • Page 76', 'sand',
      'Circular brick-lined Command Task ring with a central white cylindrical drum flanked by three white stones.',
      ['Central white drum and three perimeter white stones are legal for material.', 'Outer gate frames on the ring perimeter provide anchor points.'],
      [
        ['t', 2.45, 0.06, [0, 0.03, 0], 'concreteWhite'],
        ['c', 0.42, 0.42, [0, 0.21, 0], 'concreteWhite'],
        ['b', 0.32, 0.14, 0.26, [-0.62, 0.07, 0.15], 'concreteWhite'],
        ['b', 0.32, 0.14, 0.26, [ 0.62, 0.07, 0.15], 'concreteWhite'],
        ['b', 0.85, 0.06, 0.06, [-1.75, 0.68, 0.55], 'whiteSteel'],
        ['c', 0.04, 0.68, [-2.12, 0.34, 0.55], 'whiteSteel'],
        ['c', 0.04, 0.68, [-1.38, 0.34, 0.55], 'whiteSteel'],
        ['c', 0.045, 0.88, [1.85, 0.44, 0.25], 'whiteSteel'],
      ],
      [[[-0.45, 0, -0.45], [0.45, 0.44, 0.45], 'white', 'Central White Drum'], [[-2.18, 0.62, 0.48], [-1.32, 0.74, 0.62], 'white', 'Perimeter Gate']]
    ],
    ['SSB-057', 'Three-Stone Triangle & Flanking Benches', 'HGT', 'PDF 1 • Page 77', 'grass',
      'Triangular arrangement of one front white stone and two rear blue-edged stepping stones between two side benches.',
      ['Rear blue-edged stones are CANDIDATES ONLY.', 'Front white stone and flanking white benches are legal for planks.'],
      [
        ['b', 0.52, 0.14, 0.52, [0, 0.07, 1.05], 'concreteWhite'],
        ['b', 0.46, 0.14, 0.46, [-0.45, 0.07, -0.85], 'concreteWhite'],
        ['b', 0.46, 0.145, 0.20, [-0.45, 0.072, -0.98], 'concreteBlue'],
        ['b', 0.46, 0.14, 0.46, [ 1.15, 0.07, -0.65], 'concreteWhite'],
        ['b', 0.46, 0.145, 0.20, [ 1.15, 0.072, -0.78], 'concreteBlue'],
        ['b', 0.95, 0.08, 0.32, [-1.85, 0.55, 0.45], 'concreteWhite'],
        ['b', 0.95, 0.08, 0.32, [ 1.85, 0.55, 0.45], 'concreteWhite'],
      ],
      [[[-0.28, 0, 0.78], [0.28, 0.16, 1.32], 'white', 'Front White Stone'], [[-0.7, 0, -1.1], [-0.2, 0.16, -0.85], 'blue', 'Rear Blue Stone Edge']]
    ],
    ['SSB-058', 'White Hurdle Gate & Twin Open Pipes', 'HGT', 'PDF 1 • Page 78', 'grass',
      'Wide white horizontal pipe hurdle directly in front of two tall open-top vertical pipes.',
      ['Use the open-top vertical pipes to seat ballis vertically or brace planks over the front hurdle.'],
      [
        ['c', 0.045, 0.78, [-0.68, 0.39, 0.55], 'whiteSteel'],
        ['c', 0.045, 0.78, [ 0.68, 0.39, 0.55], 'whiteSteel'],
        ['c', 0.045, 1.42, [0, 0.78, 0.55], 'whiteSteel', [0, 0, Math.PI / 2]],
        ['p', 0.07, 0.052, 0.85, [-0.42, 0.425, -0.25], 'whiteSteel'],
        ['p', 0.07, 0.052, 0.85, [ 0.42, 0.425, -0.25], 'whiteSteel'],
      ],
      [[[-0.72, 0.72, 0.48], [0.72, 0.84, 0.62], 'white', 'Front Hurdle Bar'], [[-0.50, 0.75, -0.33], [-0.34, 0.90, -0.17], 'white', 'Left Open Pipe'], [[0.34, 0.75, -0.33], [0.50, 0.90, -0.17], 'white', 'Right Open Pipe']]
    ],
    ['SSB-059', 'Blue-Rim Circle & Double-Hook Pipe', 'Command Task', 'PDF 1 • Page 81', 'sand',
      'Circular Command Task arena with a blue-painted front boundary curb, central blue/white tiered pad, and right double-hook pipe.',
      ['Blue-painted front curb and central blue pad are CANDIDATES ONLY.', 'Left T-post and right double-hook pipe are legal anchors.'],
      [
        ['t', 2.45, 0.05, [0, 0.03, 0], 'concreteWhite'],
        ['t', 2.45, 0.055, [0, 0.032, 0], 'concreteBlue', [0, 0, 0], 1.8],
        ['b', 0.82, 0.14, 0.68, [0, 0.07, 0], 'concreteBlue'],
        ['b', 0.36, 0.24, 0.36, [0, 0.12, 0], 'concreteWhite'],
        ['c', 0.045, 0.68, [-1.45, 0.34, 1.35], 'whiteSteel'],
        ['b', 0.48, 0.06, 0.08, [-1.45, 0.68, 1.35], 'concreteBlue'],
        ['c', 0.048, 0.72, [1.65, 0.36, -0.65], 'whiteSteel'],
        ['c', 0.045, 0.65, [1.95, 0.62, -0.65], 'concreteBlue', [0, 0, Math.PI / 2]],
      ],
      [[[-0.42, 0, -0.36], [0.42, 0.16, 0.36], 'blue', 'Central Blue Pad'], [[-0.2, 0.12, -0.2], [0.2, 0.26, 0.2], 'white', 'Central White Cap']]
    ],
    ['SSB-060', 'Red-Tip A-Frame & Striped Cross Post Ring', 'Command Task', 'PDF 1 • Page 82', 'sand',
      'Command circle entered over a red-tipped A-frame with ground rope anchor, leading to a central blue/white slab.',
      ['Red apex cap on the front A-frame is Out of Bounds.', 'Blue side of the central slab and blue cross-post shaft are CANDIDATES ONLY.'],
      [
        ['t', 2.4, 0.05, [0, 0.03, 0], 'concreteWhite'],
        ['c', 0.042, 1.05, [-0.26, 0.46, 1.95], 'whiteSteel', [0, 0, -0.45]],
        ['c', 0.042, 1.05, [ 0.26, 0.46, 1.95], 'whiteSteel', [0, 0,  0.45]],
        ['c', 0.05, 0.22, [0, 0.85, 1.95], 'concreteRed'],
        ['b', 0.75, 0.16, 0.55, [0, 0.08, -0.15], 'concreteWhite'],
        ['b', 0.36, 0.165, 0.56, [0.20, 0.082, -0.15], 'concreteBlue'],
        ['c', 0.042, 1.15, [-1.65, 0.575, -0.45], 'concreteBlue'],
        ['b', 0.65, 0.05, 0.05, [-1.65, 0.92, -0.45], 'whiteSteel'],
      ],
      [[[-0.14, 0.72, 1.82], [0.14, 0.98, 2.08], 'red', 'Red A-Frame Apex'], [[0.02, 0, -0.44], [0.40, 0.18, 0.14], 'blue', 'Blue Slab Half'], [[-0.4, 0, -0.44], [0.02, 0.18, 0.14], 'white', 'White Slab Half']]
    ],
    ['SSB-061', 'Twin-Drum Command Ring & Red Gate', 'Command Task', 'PDF 1 • Page 85', 'sand',
      'Command circle containing two low circular blue/white drums in the center and a red-and-white perimeter gate.',
      ['Blue halves of the twin central drums are CANDIDATES ONLY.', 'Red legs on the left gate are Out of Bounds.', 'White drum halves and top gate rails are legal.'],
      [
        ['t', 2.45, 0.05, [0, 0.03, 0], 'concreteWhite'],
        ['c', 0.36, 0.24, [0, 0.12, 0.75], 'concreteWhite'],
        ['c', 0.365, 0.12, [0, 0.18, 0.75], 'concreteBlue'],
        ['c', 0.32, 0.24, [0, 0.12, -0.55], 'concreteWhite'],
        ['c', 0.045, 0.95, [-1.85, 0.475, -0.45], 'concreteRed'],
        ['c', 0.045, 0.95, [-1.25, 0.475, -0.95], 'concreteRed'],
        ['b', 0.85, 0.07, 0.07, [-1.55, 0.95, -0.70], 'whiteSteel', [0, -0.65, 0]],
        ['b', 0.75, 0.06, 0.06, [1.45, 0.85, -0.65], 'whiteSteel'],
      ],
      [[[-0.38, 0.12, 0.38], [0.38, 0.26, 1.12], 'blue', 'Front Drum Blue Top'], [[-1.92, 0, -1.02], [-1.18, 0.90, -0.38], 'red', 'Red Gate Uprights']]
    ],
    ['SSB-062', 'Red & White Dual T-Posts & Blue Pads', 'PGT', 'PDF 1 • Page 86', 'sand',
      'Staggered white and red vertical T-posts flanked by two rectangular blue concrete pads.',
      ['Red vertical T-post shaft is Out of Bounds.', 'Blue rectangular ground pads are CANDIDATES ONLY.', 'White T-post and white top plates are legal for planks.'],
      [
        ['b', 0.65, 0.14, 0.95, [0.45, 0.07, 0.35], 'concreteBlue'],
        ['b', 0.65, 0.14, 0.95, [1.55, 0.07, 0.35], 'concreteBlue'],
        ['c', 0.045, 0.62, [0.95, 0.31, 0.65], 'whiteSteel'],
        ['b', 0.45, 0.05, 0.18, [0.95, 0.62, 0.65], 'whiteSteel'],
        ['c', 0.045, 0.95, [0.95, 0.475, -0.15], 'concreteRed'],
        ['b', 0.45, 0.05, 0.18, [0.95, 0.95, -0.15], 'whiteSteel'],
        ['b', 1.15, 0.07, 0.28, [-1.55, 0.45, 0.45], 'concreteWhite'],
      ],
      [[[0.88, 0, -0.22], [1.02, 0.92, -0.08], 'red', 'Red T-Post Shaft'], [[0.10, 0, -0.15], [0.80, 0.16, 0.85], 'blue', 'Left Blue Pad'], [[0.70, 0.58, 0.55], [1.20, 0.68, 0.75], 'white', 'Front White T-Top']]
    ],
    ['SSB-063', 'Vertical White Panel (Blue Top) & L-Brackets', 'PGT', 'PDF 1 • Page 87', 'sand',
      'Front vertical white wall panel capped with a blue top pipe, paired with twin rear L-brackets inside a blue-bordered pit.',
      ['Blue top pipe on the vertical panel is CANDIDATES ONLY.', 'Blue ground slabs and blue pit curb are CANDIDATES ONLY.', 'White L-brackets and white panel body are legal.'],
      [
        ['b', 0.85, 0.85, 0.07, [0, 0.425, 0.65], 'concreteWhite'],
        ['c', 0.045, 0.88, [0, 0.86, 0.65], 'concreteBlue', [0, 0, Math.PI / 2]],
        ['b', 0.75, 0.14, 0.65, [0.65, 0.07, 0.15], 'concreteBlue'],
        ['b', 0.55, 0.12, 0.55, [-0.65, 0.06, 0.45], 'concreteWhite'],
        ['c', 0.04, 0.85, [-0.65, 0.425, -0.85], 'whiteSteel'],
        ['b', 0.42, 0.05, 0.05, [-0.45, 0.82, -0.85], 'whiteSteel'],
        ['c', 0.04, 0.85, [-0.25, 0.425, -1.15], 'whiteSteel'],
      ],
      [[[-0.45, 0.80, 0.58], [0.45, 0.92, 0.72], 'blue', 'Blue Panel Top Pipe'], [[0.25, 0, -0.2], [1.05, 0.16, 0.5], 'blue', 'Blue Ground Pad'], [[-0.68, 0.76, -0.92], [-0.22, 0.88, -0.78], 'white', 'Rear White L-Bracket']]
    ],
    ['SSB-064', 'Quad Hook Posts Command Circle', 'Command Task', 'PDF 1 • Page 89', 'sand',
      'Command circle featuring four white vertical posts with side hooks on the left, a blue-topped central mound, and twin rear T-pipes.',
      ['Central blue mound top is CANDIDATES ONLY.', 'Four left white hook posts and twin rear T-pipes are legal anchor points.'],
      [
        ['t', 2.45, 0.05, [0, 0.03, 0], 'concreteWhite'],
        ['b', 0.65, 0.16, 0.55, [0, 0.08, 0], 'concreteWhite'],
        ['b', 0.45, 0.06, 0.35, [0.10, 0.17, 0], 'concreteBlue'],
        ['c', 0.042, 0.92, [-1.75, 0.46, 0.85], 'whiteSteel'],
        ['c', 0.042, 0.92, [-1.35, 0.46, 0.55], 'whiteSteel'],
        ['c', 0.042, 0.92, [-1.55, 0.46, -0.15], 'whiteSteel'],
        ['c', 0.042, 0.92, [-1.25, 0.46, -0.55], 'whiteSteel'],
        ['c', 0.045, 0.72, [0.75, 0.36, -1.75], 'whiteSteel'],
        ['c', 0.045, 0.72, [1.15, 0.36, -1.65], 'whiteSteel'],
      ],
      [[[-0.15, 0.14, -0.2], [0.35, 0.22, 0.2], 'blue', 'Center Blue Cap'], [[-1.82, 0.45, -0.62], [-1.18, 0.94, 0.92], 'white', 'Quad Hook Posts']]
    ],

    // --- PDF 2 ---
    ['SSB-065', 'First Obstacle — 3-Lane Gap Schematic', 'PGT', 'PDF 2 • Page 1', 'sand',
      'Three parallel lanes: Left red-marked block & blue-pad post, Center blue-deck under crossbar, Right dual white blocks.',
      ['Red strip on the left inclined block is Out of Bounds.', 'Blue pads are CANDIDATES ONLY.', 'Center overhead crossbar and right white blocks are legal.'],
      [
        ['b', 0.55, 0.14, 0.85, [-1.55, 0.14, 0.75], 'concreteWhite', [-0.2, 0, 0]],
        ['b', 0.56, 0.145, 0.18, [-1.55, 0.145, 0.75], 'concreteRed', [-0.2, 0, 0]],
        ['b', 0.55, 0.14, 0.55, [-1.55, 0.07, -0.65], 'concreteBlue'],
        ['c', 0.06, 0.65, [-1.25, 0.325, -0.65], 'whiteSteel'],
        ['b', 1.25, 0.08, 0.32, [0, 0.42, 0.85], 'concreteWhite'],
        ['b', 0.38, 0.085, 0.33, [0, 0.425, 0.85], 'concreteBlue'],
        ['b', 0.65, 0.12, 0.75, [0, 0.06, -0.35], 'concreteBlue'],
        ['c', 0.05, 0.65, [-0.55, 0.325, -0.35], 'whiteSteel'],
        ['c', 0.05, 0.65, [ 0.55, 0.325, -0.35], 'whiteSteel'],
        ['c', 0.05, 1.35, [0, 0.65, -0.35], 'whiteSteel', [0, 0, Math.PI / 2]],
        ['b', 0.55, 0.18, 0.55, [1.55, 0.09, 0.45], 'concreteWhite'],
        ['b', 0.55, 0.18, 0.55, [1.55, 0.09, -0.75], 'concreteWhite'],
      ],
      [[[-1.85, 0.05, 0.62], [-1.25, 0.24, 0.88], 'red', 'Left Red Stripe'], [[-0.68, 0.60, -0.42], [0.68, 0.72, -0.28], 'white', 'Center Crossbar'], [[1.25, 0, 0.15], [1.85, 0.20, 0.75], 'white', 'Right White Block']]
    ],
    ['SSB-066', 'Twin Slanted Hook Posts & Cross-Post', 'Command Task', 'PDF 2 • Page 2 (Top-Left)', 'sand',
      'Two outward-slanted white posts with red apex tips and horizontal hook cleats flanking a concrete block.',
      ['Red tips at the top of the slanted posts are Out of Bounds.', 'White hook cleats and rear cross-post are legal anchors.'],
      [
        ['b', 0.55, 0.22, 0.48, [0, 0.11, 0.35], 'concreteWhite'],
        ['b', 0.08, 1.05, 0.08, [-0.52, 0.52, 0.35], 'whiteSteel', [0, 0, 0.22]],
        ['b', 0.08, 1.05, 0.08, [ 0.52, 0.52, 0.35], 'whiteSteel', [0, 0, -0.22]],
        ['b', 0.09, 0.12, 0.09, [-0.63, 1.02, 0.35], 'concreteRed', [0, 0, 0.22]],
        ['b', 0.09, 0.12, 0.09, [ 0.63, 1.02, 0.35], 'concreteRed', [0, 0, -0.22]],
        ['c', 0.045, 1.25, [0, 0.625, -0.65], 'whiteSteel'],
        ['b', 0.75, 0.06, 0.06, [0, 0.95, -0.65], 'whiteSteel'],
      ],
      [[[-0.72, 0.94, 0.28], [-0.54, 1.12, 0.42], 'red', 'Left Red Tip'], [[0.54, 0.94, 0.28], [0.72, 1.12, 0.42], 'red', 'Right Red Tip'], [[-0.4, 0.90, -0.72], [0.4, 1.00, -0.58], 'white', 'Rear Cross-Post']]
    ],
    ['SSB-067', 'Tall Pipe & Low T-Pipe Socket', 'Command Task', 'PDF 2 • Page 2 (Top-Mid)', 'sand',
      'Tall hollow cylindrical pipe next to a concrete footing and a shorter open-top T-pipe.',
      ['Both open-top vertical pipes accept a balli pole or rope lashing.'],
      [
        ['b', 0.55, 0.18, 0.55, [0.35, 0.09, -0.15], 'concreteWhite'],
        ['p', 0.065, 0.048, 1.15, [0.05, 0.575, 0.05], 'whiteSteel'],
        ['p', 0.055, 0.040, 0.48, [-0.65, 0.24, 0.45], 'whiteSteel'],
        ['c', 0.02, 0.38, [-0.65, 0.36, 0.45], 'weldGrey', [0, 0, Math.PI / 2]],
      ],
      [[[-0.04, 0.95, -0.04], [0.14, 1.18, 0.14], 'white', 'Tall Pipe Top'], [[-0.75, 0.20, 0.35], [-0.55, 0.50, 0.55], 'white', 'Low T-Pipe']]
    ],
    ['SSB-068', 'Slatted Plank Bench & Vertical Pipe', 'HGT', 'PDF 2 • Page 2 (Top-Right)', 'sand',
      'Elevated white plank bench flanked by two vertical open-top cylindrical sockets.',
      ['White bench top and both vertical pipes are legal for material.'],
      [
        ['b', 1.35, 0.08, 0.36, [0, 0.72, 0], 'concreteWhite'],
        ['b', 0.05, 0.72, 0.05, [-0.52, 0.36, 0.12], 'whiteSteel'],
        ['b', 0.05, 0.72, 0.05, [ 0.52, 0.36, -0.12], 'whiteSteel'],
        ['p', 0.065, 0.05, 0.68, [0.35, 0.34, 0.42], 'whiteSteel'],
        ['p', 0.065, 0.05, 0.85, [-0.35, 0.425, -0.38], 'whiteSteel'],
      ],
      [[[-0.70, 0.66, -0.20], [0.70, 0.78, 0.20], 'white', 'Slatted White Bench']]
    ],
    ['SSB-069', 'V-Fork Posts & Concrete Wall', 'HGT', 'PDF 2 • Page 2 (Bottom-Left)', 'grass',
      'Two diverging V-fork steel channels in front of a low concrete curb and vertical T-post.',
      ['V-fork steel channels can cradle a horizontal balli or plank edge.'],
      [
        ['b', 1.45, 0.22, 0.35, [0, 0.11, -0.35], 'concreteWhite'],
        ['b', 0.06, 0.78, 0.06, [-0.45, 0.39, 0.45], 'whiteSteel', [0, 0, -0.35]],
        ['b', 0.06, 0.78, 0.06, [-0.15, 0.39, 0.45], 'whiteSteel', [0, 0,  0.35]],
        ['b', 0.08, 0.82, 0.08, [0.25, 0.41, -0.35], 'whiteSteel'],
        ['b', 0.55, 0.07, 0.08, [0.25, 0.28, -0.35], 'whiteSteel'],
      ],
      [[[-0.65, 0.05, 0.35], [0.05, 0.78, 0.55], 'white', 'V-Fork Channels']]
    ],
    ['SSB-070', 'Red/Green Striped Pipe & Block', 'Command Task', 'PDF 2 • Page 3 (Top-Left)', 'sand',
      'Horizontal red-white-green banded cylindrical pipe next to a white concrete block with red top border.',
      ['Red bands on the pipe and block are Out of Bounds.', 'White pipe center and white concrete base are legal.'],
      [
        ['b', 0.62, 0.24, 0.62, [0, 0.12, -0.45], 'concreteWhite'],
        ['b', 0.64, 0.05, 0.64, [0, 0.24, -0.45], 'concreteRed'],
        ['c', 0.06, 0.55, [0, 0.48, -0.45], 'whiteSteel'],
        ['c', 0.11, 0.35, [0, 0.28, 0.45], 'concreteRed', [0.85, 0, 0]],
        ['c', 0.11, 0.25, [0, 0.42, 0.30], 'whiteSteel', [0.85, 0, 0]],
      ],
      [[[-0.34, 0.20, -0.78], [0.34, 0.28, -0.12], 'red', 'Red Block Rim'], [[-0.08, 0.24, -0.53], [0.08, 0.76, -0.37], 'white', 'White Top Pipe']]
    ],
    ['SSB-071', 'Long Slab with Twin End Posts', 'PGT', 'PDF 2 • Page 3 (Top-Mid)', 'sand',
      'Long low concrete slab with two vertical end pipes and a third pipe with side bracket.',
      ['Concrete slab and vertical end pipes are legal for planks and ballis.'],
      [
        ['b', 0.52, 0.14, 1.55, [-0.35, 0.07, 0], 'concreteWhite'],
        ['c', 0.04, 0.65, [-0.55, 0.325,  0.65], 'whiteSteel'],
        ['c', 0.04, 0.65, [-0.15, 0.325, -0.65], 'whiteSteel'],
        ['c', 0.048, 0.85, [0.55, 0.425, 0.15], 'whiteSteel'],
        ['b', 0.22, 0.06, 0.06, [0.42, 0.35, 0.15], 'whiteSteel'],
      ],
      [[[-0.65, 0, -0.8], [-0.05, 0.16, 0.8], 'white', 'Long White Slab']]
    ],
    ['SSB-072', 'Four-Legged Frame with Rope Loop', 'Command Task', 'PDF 2 • Page 3 (Top-Right)', 'sand',
      'Four-legged white rectangular steel table frame with a central rope loop tied around its top deck.',
      ['Top frame deck and legs are WHITE and legal for material.'],
      [
        ['b', 1.15, 0.08, 0.48, [0, 0.88, 0], 'concreteWhite'],
        ['b', 0.05, 0.88, 0.05, [-0.52, 0.44,  0.18], 'whiteSteel'],
        ['b', 0.05, 0.88, 0.05, [ 0.52, 0.44,  0.18], 'whiteSteel'],
        ['b', 0.05, 0.88, 0.05, [-0.52, 0.44, -0.18], 'whiteSteel'],
        ['b', 0.05, 0.88, 0.05, [ 0.52, 0.44, -0.18], 'whiteSteel'],
        ['t', 0.22, 0.024, [0, 0.72, 0.22], 'rope'],
      ],
      [[[-0.60, 0.82, -0.26], [0.60, 0.94, 0.26], 'white', 'White Table Frame']]
    ],
    ['SSB-073', 'Concrete Block with Twin U-Loops', 'Command Task', 'PDF 2 • Page 3 (Bottom-Mid)', 'sand',
      'Concrete block fitted with two arched steel U-loops on top, flanked by two angled white pipes.',
      ['Steel U-loops on the block act as ideal balli or plank retainers.'],
      [
        ['b', 0.68, 0.22, 0.68, [0, 0.11, 0], 'concreteWhite'],
        ['t', 0.18, 0.016, [-0.24, 0.22, 0], 'weldGrey', [0, Math.PI / 2, 0], Math.PI],
        ['t', 0.18, 0.016, [ 0.24, 0.22, 0], 'weldGrey', [0, Math.PI / 2, 0], Math.PI],
        ['c', 0.048, 0.72, [-0.45, 0.36, 0.45], 'whiteSteel', [0.2, 0, 0]],
        ['c', 0.048, 0.72, [ 0.35, 0.36, -0.45], 'whiteSteel', [-0.2, 0, 0]],
      ],
      [[[-0.36, 0, -0.36], [0.36, 0.38, 0.36], 'white', 'U-Loop Concrete Block']]
    ],
    ['SSB-074', 'X-Crossed White Steel Frame', 'Command Task', 'PDF 2 • Page 3 (Bottom-Right)', 'sand',
      'Two intersecting white inverted-U steel frames forming an X-shaped overhead bridge structure.',
      ['Both intersecting white frames are legal for plank bridging and cantilevering.'],
      [
        ['b', 1.35, 0.06, 0.06, [0, 0.88, 0], 'whiteSteel', [0, 0.65, 0]],
        ['b', 1.35, 0.06, 0.06, [0, 0.88, 0], 'whiteSteel', [0, -0.65, 0]],
        ['b', 0.06, 0.88, 0.06, [-0.52, 0.44,  0.40], 'whiteSteel'],
        ['b', 0.06, 0.88, 0.06, [ 0.52, 0.44, -0.40], 'whiteSteel'],
        ['b', 0.06, 0.88, 0.06, [-0.52, 0.44, -0.40], 'whiteSteel'],
        ['b', 0.06, 0.88, 0.06, [ 0.52, 0.44,  0.40], 'whiteSteel'],
      ],
      [[[-0.65, 0.82, -0.50], [0.65, 0.94, 0.50], 'white', 'X-Crossed White Frame']]
    ],
    ['SSB-075', 'Fixed Drums D1/D2, Beam B1 & HR1', 'PGT', 'PDF 2 • Page 5', 'sand',
      'Schematic obstacle with fixed cylindrical drums D1 and D2, beam B1, hanging ring HR1, and concrete blocks C1/C2/C3.',
      ['Use plank and balli to bridge from Start Line across drums D1/D2 or beam B1 toward blocks C1/C2/C3.'],
      [
        ['b', 1.05, 0.07, 0.07, [-1.45, 0.68, 0.65], 'whiteSteel'],
        ['c', 0.04, 0.68, [-1.95, 0.34, 0.65], 'whiteSteel'],
        ['c', 0.04, 0.68, [-0.95, 0.34, 0.65], 'whiteSteel'],
        ['c', 0.36, 0.55, [0, 0.275, 0.25], 'concreteWhite'],
        ['c', 0.36, 0.55, [1.35, 0.275, 0.25], 'concreteWhite'],
        ['b', 0.48, 0.16, 0.48, [-1.25, 0.08, -1.15], 'concreteWhite'],
        ['b', 0.48, 0.16, 0.48, [ 0.0,  0.08, -1.15], 'concreteBlue'],
        ['b', 0.48, 0.16, 0.48, [ 1.35, 0.08, -1.15], 'concreteWhite'],
        ['t', 0.16, 0.02, [-0.65, 1.05, -0.55], 'weldGrey'],
      ],
      [[[-0.38, 0, -0.13], [0.38, 0.58, 0.63], 'white', 'Drum D1'], [[0.97, 0, -0.13], [1.73, 0.58, 0.63], 'white', 'Drum D2'], [[-0.25, 0, -1.4], [0.25, 0.18, -0.9], 'blue', 'Block C2']]
    ],
    ['SSB-076', 'Twin Beams B1/B2, Drum & Dual Rings', 'PGT', 'PDF 2 • Page 6', 'sand',
      'Schematic PGT with two beams B1 and B2, central drum, hanging rings HR1/HR2, and blocks C1/C2.',
      ['Bridge across Drum and Beam B1/B2 while using hanging rings for rope support.'],
      [
        ['b', 1.05, 0.07, 0.07, [-1.45, 0.68, 0.45], 'whiteSteel', [0, 0.4, 0]],
        ['c', 0.34, 0.52, [-0.35, 0.26, 0.55], 'concreteWhite'],
        ['b', 1.05, 0.07, 0.07, [0.55, 0.72, 0.15], 'whiteSteel'],
        ['c', 0.34, 0.52, [1.55, 0.26, 0.25], 'concreteWhite'],
        ['b', 0.48, 0.16, 0.48, [0.45, 0.08, -1.15], 'concreteBlue'],
        ['b', 0.48, 0.16, 0.48, [1.55, 0.08, -1.15], 'concreteWhite'],
        ['t', 0.16, 0.02, [-0.05, 1.05, -0.65], 'weldGrey'],
      ],
      [[[-0.7, 0, 0.2], [0.0, 0.55, 0.9], 'white', 'Drum D1'], [[0.2, 0, -1.4], [0.7, 0.18, -0.9], 'blue', 'Block C2']]
    ],
    ['SSB-077', 'Y-Fork, Hanging Tyre & Drum Schematic', 'PGT', 'PDF 2 • Page 7', 'sand',
      'Schematic course featuring Y-fork Y1, hanging tyre HT, hanging ring HR1, drum D1, and blocks C1/C3.',
      ['Seat a balli inside Y-fork Y1 or pass a plank through Hanging Tyre HT.'],
      [
        ['c', 0.045, 0.55, [-1.25, 0.275, 0.45], 'whiteSteel'],
        ['c', 0.04, 0.45, [-1.40, 0.68, 0.45], 'whiteSteel', [0, 0, -0.45]],
        ['c', 0.04, 0.45, [-1.10, 0.68, 0.45], 'whiteSteel', [0, 0,  0.45]],
        ['t', 0.26, 0.07, [-0.25, 0.98, -0.65], 'blackSteel'],
        ['c', 0.34, 0.52, [-0.15, 0.26, 0.55], 'concreteWhite'],
        ['b', 0.48, 0.16, 0.48, [0.95, 0.08, 0.75], 'concreteBlue'],
        ['b', 0.48, 0.16, 0.48, [1.45, 0.08, -0.95], 'concreteWhite'],
      ],
      [[[-1.55, 0.5, 0.35], [-0.95, 0.9, 0.55], 'white', 'Y-Fork Y1'], [[0.70, 0, 0.50], [1.20, 0.18, 1.00], 'blue', 'Block C1']]
    ],
    ['SSB-078', 'Ladder, Pole P, Beam B1 & Drum D', 'HGT', 'PDF 2 • Page 8', 'sand',
      'Schematic HGT with a fixed 4ft front ladder, Pole P, overhead beam B1, drum D, and blocks C1/C2.',
      ['Climb or rest a plank on Ladder and Pole P to reach Beam B1 or Drum D.'],
      [
        ['b', 0.05, 0.85, 0.05, [-0.18, 0.425, 1.15], 'whiteSteel'],
        ['b', 0.05, 0.85, 0.05, [ 0.18, 0.425, 1.15], 'whiteSteel'],
        ['b', 0.36, 0.04, 0.04, [0, 0.25, 1.15], 'whiteSteel'],
        ['b', 0.36, 0.04, 0.04, [0, 0.52, 1.15], 'whiteSteel'],
        ['b', 0.36, 0.04, 0.04, [0, 0.78, 1.15], 'whiteSteel'],
        ['c', 0.05, 1.05, [0.18, 0.525, 0.85], 'whiteSteel'],
        ['b', 1.15, 0.07, 0.07, [-0.35, 0.88, -0.65], 'whiteSteel'],
        ['c', 0.34, 0.52, [1.45, 0.26, 0.25], 'concreteWhite'],
        ['b', 0.48, 0.16, 0.48, [-1.35, 0.08, 0.65], 'concreteBlue'],
        ['b', 0.48, 0.16, 0.48, [ 1.45, 0.08, -0.95], 'concreteWhite'],
      ],
      [[[-0.25, 0.70, 1.05], [0.25, 0.90, 1.25], 'white', 'Ladder Top'], [[-0.95, 0.82, -0.72], [0.25, 0.94, -0.58], 'white', 'Beam B1']]
    ],
    ['SSB-079', 'Twin Beams B1/B2, Y-Fork & Tyre HT', 'PGT', 'PDF 2 • Page 9', 'sand',
      'Schematic obstacle with Y-fork, hanging tyre HT, drum D, and twin flanking beams B1/B2.',
      ['Combine Y-fork, Beam B1/B2, and Hanging Tyre HT to move the load across.'],
      [
        ['c', 0.045, 0.52, [-0.95, 0.26, 0.95], 'whiteSteel'],
        ['c', 0.04, 0.42, [-1.10, 0.64, 0.95], 'whiteSteel', [0, 0, -0.45]],
        ['c', 0.04, 0.42, [-0.80, 0.64, 0.95], 'whiteSteel', [0, 0,  0.45]],
        ['b', 1.05, 0.07, 0.07, [-1.25, 0.72, -0.15], 'whiteSteel'],
        ['b', 1.05, 0.07, 0.07, [ 1.25, 0.72, -0.15], 'whiteSteel'],
        ['c', 0.36, 0.54, [-1.35, 0.27, -1.15], 'concreteWhite'],
        ['t', 0.28, 0.07, [0, 0.98, -0.85], 'blackSteel'],
        ['b', 0.48, 0.16, 0.48, [1.25, 0.08, 0.95], 'concreteBlue'],
      ],
      [[[-1.78, 0.66, -0.22], [-0.72, 0.78, -0.08], 'white', 'Beam B1'], [[0.72, 0.66, -0.22], [1.78, 0.78, -0.08], 'white', 'Beam B2'], [[1.0, 0, 0.7], [1.5, 0.18, 1.2], 'blue', 'Block CB']]
    ],
    ['SSB-080', 'Blue-Base Socket Pole & Anchor Peg', 'Command Task', 'PDF 2 • Page 52', 'sand',
      'White cylindrical balli socket mounted over a blue concrete slab with an adjacent ground anchor peg.',
      ['Blue slab is CANDIDATES ONLY.', 'Insert a balli inside the white vertical socket sleeve and secure with rope to the anchor peg.'],
      [
        ['b', 0.85, 0.14, 0.75, [0, 0.07, 0], 'concreteBlue'],
        ['p', 0.065, 0.048, 0.95, [-0.15, 0.475, 0.15], 'whiteSteel'],
        ['c', 0.035, 0.42, [-0.75, 0.21, 0.65], 'woodBalli'],
        ['b', 0.42, 0.14, 0.42, [-0.95, 0.07, -0.65], 'concreteBlue'],
      ],
      [[[-0.45, 0, -0.4], [0.45, 0.16, 0.4], 'blue', 'Blue Base Slab'], [[-0.24, 0.75, 0.06], [-0.06, 0.98, 0.24], 'white', 'White Socket Sleeve']]
    ],
    ['SSB-081', 'Twin-Post Fulcrum & Iron Ring Anchor', 'Command Task', 'PDF 2 • Page 58', 'sand',
      'Two slender white vertical fulcrum posts paired with a ground concrete block carrying a vertical steel ring.',
      ['Pass a plank over the twin white posts and lock the rear end under/through the iron ring anchor.'],
      [
        ['c', 0.04, 0.78, [-0.15, 0.39, 0.12], 'whiteSteel'],
        ['c', 0.04, 0.78, [ 0.15, 0.39, -0.12], 'whiteSteel'],
        ['b', 0.58, 0.14, 0.58, [0.95, 0.07, 0], 'concreteWhite'],
        ['t', 0.34, 0.024, [0.95, 0.44, 0], 'weldGrey'],
      ],
      [[[-0.22, 0.72, -0.18], [0.22, 0.82, 0.18], 'white', 'Twin Fulcrum Posts'], [[0.65, 0.10, -0.30], [1.25, 0.78, 0.30], 'white', 'Iron Ring Anchor']]
    ],
    ['SSB-082', 'Fulcrum Post with Iron Ring & Balli Lock', 'Command Task', 'PDF 2 • Page 69', 'sand',
      'Single white fulcrum post carrying an angled iron ring used to lock a horizontal balli below a plank.',
      ['Thread a balli through the steel ring to lock a plank cantilevering off the white post.'],
      [
        ['c', 0.055, 0.88, [0, 0.44, 0], 'whiteSteel'],
        ['t', 0.34, 0.022, [-0.18, 0.68, 0], 'weldGrey', [0, 0.35, 0]],
        ['b', 0.48, 0.14, 0.48, [-0.85, 0.07, 0.55], 'concreteBlue'],
        ['b', 0.42, 0.14, 0.42, [0.95, 0.07, -0.65], 'concreteWhite'],
      ],
      [[[-0.1, 0.82, -0.1], [0.1, 0.92, 0.1], 'white', 'Fulcrum Post Top'], [[-1.1, 0, 0.3], [-0.6, 0.16, 0.8], 'blue', 'Left Blue Pad']]
    ],
    ['SSB-083', 'CT-2 White Drum & Crossbar', 'Command Task', 'PDF 2 • Page 74', 'sand',
      'Command Task CT-2: White cylindrical drum with blue rim accent, supporting a crossed pipe and plank.',
      ['Blue rim strip on the drum is CANDIDATES ONLY.', 'Use the white drum center and steel ring to anchor your balli/plank.'],
      [
        ['c', 0.44, 0.52, [0, 0.26, 0.25], 'concreteWhite'],
        ['c', 0.445, 0.05, [-0.08, 0.50, 0.25], 'concreteBlue'],
        ['c', 0.042, 0.95, [-0.18, 0.56, 0.25], 'weldGrey', [Math.PI / 2, 0, 0]],
        ['b', 0.46, 0.22, 0.46, [0, 0.11, -1.25], 'concreteBlue'],
        ['c', 0.045, 0.85, [0.45, 0.425, -1.45], 'whiteSteel'],
      ],
      [[[-0.46, 0.46, -0.2], [-0.18, 0.54, 0.7], 'blue', 'Blue Drum Rim'], [[-0.18, 0.46, -0.2], [0.46, 0.54, 0.7], 'white', 'White Drum Top']]
    ],
    ['SSB-084', 'Twin-Post Frame & Rope-Loop Balli', 'Command Task', 'PDF 2 • Page 75', 'sand',
      'Twin white vertical posts with an adjacent white gantry frame and blue ground pad.',
      ['Blue ground pad is CANDIDATES ONLY.', 'Use rope loop or top frame rail to suspend/lock a balli across the twin posts.'],
      [
        ['c', 0.048, 1.05, [-0.35, 0.525, 0.25], 'whiteSteel'],
        ['c', 0.048, 1.05, [ 0.35, 0.525, 0.25], 'whiteSteel'],
        ['b', 0.45, 0.14, 0.45, [0, 0.07, 0.25], 'concreteBlue'],
        ['b', 0.95, 0.06, 0.06, [-0.65, 1.15, -0.65], 'whiteSteel'],
        ['c', 0.04, 1.15, [-1.10, 0.575, -0.65], 'whiteSteel'],
        ['c', 0.04, 1.15, [-0.20, 0.575, -0.65], 'whiteSteel'],
      ],
      [[[-0.25, 0, 0], [0.25, 0.16, 0.5], 'blue', 'Blue Pad'], [[-1.15, 1.10, -0.72], [-0.15, 1.22, -0.58], 'white', 'Rear White Frame']]
    ],
    ['SSB-085', 'CT-17 Twin Posts with Blue Side Arms', 'Command Task', 'PDF 2 • Page 76', 'sand',
      'Command Task CT-17: Twin tall white posts with horizontal side bars, facing a rear elevated table with blue side arms.',
      ['Blue horizontal side arms on the rear table are CANDIDATES ONLY.', 'Front white post cross-bars are legal for planks and ballis.'],
      [
        ['c', 0.045, 1.25, [-0.35, 0.625, 0.75], 'whiteSteel'],
        ['c', 0.045, 1.25, [ 0.35, 0.625, 0.75], 'whiteSteel'],
        ['c', 0.04, 0.78, [0, 0.95, 0.75], 'whiteSteel', [0, 0, Math.PI / 2]],
        ['c', 0.04, 0.78, [0, 0.52, 0.75], 'whiteSteel', [0, 0, Math.PI / 2]],
        ['b', 0.65, 0.08, 0.48, [0, 1.15, -0.85], 'concreteWhite'],
        ['c', 0.04, 1.15, [-0.25, 0.575, -0.85], 'whiteSteel'],
        ['c', 0.04, 1.15, [ 0.25, 0.575, -0.85], 'whiteSteel'],
        ['c', 0.04, 0.52, [0.48, 0.85, -0.85], 'concreteBlue', [0, 0, Math.PI / 2]],
      ],
      [[[-0.4, 0.90, 0.68], [0.4, 1.00, 0.82], 'white', 'Front Upper Bar'], [[0.22, 0.80, -0.92], [0.75, 0.90, -0.78], 'blue', 'Blue Side Arm']]
    ],
  ];

  const PDF_CATALOG = RAW_SPECS.map((r) => {
    const spec = {
      id: r[0],
      modelRef: r[0].toLowerCase(),
      name: r[1],
      shortName: r[1].length > 24 ? r[1].slice(0, 22) + '…' : r[1],
      taskType: r[2],
      pdfSource: r[3],
      recentlyAdded: true,
      groundMode: r[4],
      instructions: r[5],
      rules: r[6],
      parts: r[7],
      zones: r[8],
      defaultCamera: { yaw: 0.62, pitch: 0.48, dist: 4.8, target: [0, 0.55, 0] },
      cameraPresets: [
        { id: 'hero', label: '3/4 View', yaw: 0.62, pitch: 0.48, dist: 4.8, target: [0, 0.55, 0] },
        { id: 'front', label: 'Front', yaw: 0.0, pitch: 0.26, dist: 4.6, target: [0, 0.55, 0] },
        { id: 'side', label: 'Right Side', yaw: 1.56, pitch: 0.28, dist: 4.6, target: [0, 0.55, 0] },
        { id: 'top', label: 'Top Plan', yaw: 0.0, pitch: 1.44, dist: 5.2, target: [0, 0.2, 0] },
      ],
      suggestedSolution: [],
    };
    return spec;
  });

  const PDF_BY_REF = {};
  for (const s of PDF_CATALOG) PDF_BY_REF[s.modelRef] = s;

  SSB.PDF = {
    PDF_CATALOG,
    PDF_BY_REF,
    buildFromParts,
    generatePartSVG,
  };
})(window.SSB);
