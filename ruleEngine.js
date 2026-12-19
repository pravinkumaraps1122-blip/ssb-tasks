window.SSB = window.SSB || {};

(function (SSB) {
  function expandBox(b, pad = 0.015) {
    return {
      min: [b.min[0] - pad, b.min[1] - pad, b.min[2] - pad],
      max: [b.max[0] + pad, b.max[1] + pad, b.max[2] + pad],
    };
  }

  function pointInBox(p, b, pad = 0.015) {
    return (
      p[0] >= b.min[0] - pad && p[0] <= b.max[0] + pad &&
      p[1] >= b.min[1] - pad && p[1] <= b.max[1] + pad &&
      p[2] >= b.min[2] - pad && p[2] <= b.max[2] + pad
    );
  }

  function getSamplePoints(item) {
    const { M4 } = SSB.Math;
    const cat = SSB.Data.EQUIPMENT_CATALOG.find((e) => e.id === item.type);
    if (!cat) return [item.position];
    const [w, h, d] = cat.dims;
    const m = M4.composeTRS(item.position, item.rotation, [1, 1, 1]);
    const pts = [];

    if (item.type === 'plank' || item.type === 'plank_short') {
      const steps = 17;
      for (let i = 0; i < steps; i++) {
        const sx = -0.48 + (i / (steps - 1)) * 0.96;
        for (const sy of [-0.5, 0.5]) {
          for (const sz of [-0.42, 0.0, 0.42]) {
            pts.push({ p: M4.transformPoint(m, [w * sx, h * sy, d * sz]), sx, bottom: sy < 0 });
          }
        }
      }
    } else if (item.type === 'balli') {
      const steps = 17;
      for (let i = 0; i < steps; i++) {
        const sx = -0.48 + (i / (steps - 1)) * 0.96;
        pts.push({ p: M4.transformPoint(m, [w * sx, 0, 0]), sx, bottom: true });
        pts.push({ p: M4.transformPoint(m, [w * sx, -h * 0.46, 0]), sx, bottom: true });
      }
    } else if (item.type === 'rope') {
      if (item.ropeStyle === 'coil') {
        pts.push({ p: M4.transformPoint(m, [0, 0, 0]), sx: 0, bottom: true });
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          pts.push({ p: M4.transformPoint(m, [Math.cos(a) * 0.20, 0, Math.sin(a) * 0.20]), sx: 0, bottom: true });
          pts.push({ p: M4.transformPoint(m, [Math.cos(a) * 0.08, -0.02, Math.sin(a) * 0.08]), sx: 0, bottom: true });
        }
      } else {
        const steps = 13;
        for (let i = 0; i < steps; i++) {
          const sx = -0.48 + (i / (steps - 1)) * 0.96;
          pts.push({ p: M4.transformPoint(m, [w * sx, 0, 0]), sx, bottom: true });
        }
      }
    } else {
      for (const sx of [-0.45, 0.45]) {
        for (const sz of [-0.45, 0.45]) {
          pts.push({ p: M4.transformPoint(m, [w * sx, -h * 0.5, d * sz]), sx, bottom: true });
        }
      }
      pts.push({ p: M4.transformPoint(m, [0, -h * 0.5, 0]), sx: 0, bottom: true });
    }
    return pts;
  }

  // Computes highest solid obstacle/ground surface directly beneath (x, z) below maxY
  function getSurfaceHeightAt(x, z, zones, maxY = Infinity) {
    let bestY = 0; // ground level
    for (const zbox of zones) {
      if (zbox.type === 'socket' || zbox.kind === 'oob-face') continue;
      if (x >= zbox.min[0] && x <= zbox.max[0] && z >= zbox.min[2] && z <= zbox.max[2]) {
        const top = zbox.max[1];
        if (top <= maxY + 0.08 && top > bestY) {
          bestY = top;
        }
      }
    }
    return bestY;
  }

  function dropItemToSurface(item, zones) {
    const cat = SSB.Data.EQUIPMENT_CATALOG.find((e) => e.id === item.type);
    if (!cat) return item.position[1];
    const samples = getSamplePoints({ ...item, position: [item.position[0], item.position[1], item.position[2]] });
    const currY = item.position[1];
    let minOffsetFromCenter = 0;
    for (const s of samples) {
      minOffsetFromCenter = Math.min(minOffsetFromCenter, s.p[1] - currY);
    }
    const maxBottomY = currY + minOffsetFromCenter;

    let highestSupport = 0;
    for (const s of samples) {
      const surfY = getSurfaceHeightAt(s.p[0], s.p[2], zones, maxBottomY + 0.25);
      if (surfY > highestSupport) highestSupport = surfY;
    }

    const newY = highestSupport - minOffsetFromCenter;
    return Math.max(Math.abs(minOffsetFromCenter), Math.min(3.5, newY));
  }

  function evaluateEquipment(equipmentList, zones) {
    const perItem = {};
    const diagnostics = [];
    let hasViolation = false;
    let hasWarning = false;

    for (const item of equipmentList) {
      const cat = SSB.Data.EQUIPMENT_CATALOG.find((e) => e.id === item.type);
      const label = cat ? cat.name : item.type;
      const samples = getSamplePoints(item);

      const whiteHits = new Set();
      const blueHits = new Set();
      const redHits = new Set();
      const socketHits = new Set();
      const whiteXs = [];
      let touchingGround = false;

      for (const s of samples) {
        const p = s.p;
        if (p[1] <= 0.045) touchingGround = true;
        for (const z of zones) {
          if (pointInBox(p, z, z.pad || 0.025)) {
            if (z.rule === 'red') redHits.add(z.label);
            else if (z.rule === 'blue') blueHits.add(z.label);
            else if (z.rule === 'socket') socketHits.add(z.label);
            else if (z.rule === 'white') {
              whiteHits.add(z.label);
              whiteXs.push(s.sx);
            }
          }
        }
      }

      // Check vertical Balli seated in hollow square socket
      let socketSeated = false;
      if (item.type === 'balli' && socketHits.size > 0) {
        const { M4, V3 } = SSB.Math;
        const m = M4.composeTRS(item.position, item.rotation, [1, 1, 1]);
        const axis = V3.norm(M4.transformDir(m, [1, 0, 0]));
        if (Math.abs(axis[1]) > 0.86) {
          socketSeated = true;
        }
      }

      let status = 'ok';
      const notes = [];

      if (redHits.size > 0) {
        status = 'error';
        hasViolation = true;
        const list = Array.from(redHits).join(', ');
        notes.push(`OOB VIOLATION: Touching ${list}.`);
        diagnostics.push({ level: 'error', itemId: item.id, text: `${label}: Out of Bounds — touching ${list}.` });
      }

      if (blueHits.size > 0) {
        if (status !== 'error') status = 'error';
        hasViolation = true;
        const list = Array.from(blueHits).join(', ');
        notes.push(`BLUE RULE VIOLATION: Material on ${list} (candidates only).`);
        diagnostics.push({ level: 'error', itemId: item.id, text: `${label}: Helping material cannot touch ${list}.` });
      }

      if (socketSeated) {
        notes.push('Balli vertically seated in Front-Right Socket.');
        diagnostics.push({ level: 'ok', itemId: item.id, text: `${label}: Securely seated upright inside the hollow Balli Socket!` });
      }

      const supported = touchingGround || whiteHits.size > 0 || socketSeated;
      if (!supported && status === 'ok') {
        status = 'warn';
        hasWarning = true;
        notes.push('Floating / unsupported in air. Use "Drop to Surface" or lower Y.');
        diagnostics.push({ level: 'warn', itemId: item.id, text: `${label}: Unsupported in air — lower or snap onto a white structure.` });
      } else if (whiteHits.size > 0 && status === 'ok' && !socketSeated) {
        const minX = Math.min(...whiteXs);
        const maxX = Math.max(...whiteXs);
        const span = maxX - minX;
        const list = Array.from(whiteHits).join(', ');
        if (span >= 0.35 && (item.type === 'plank' || item.type === 'plank_short' || item.type === 'balli')) {
          notes.push(`Bridged cleanly across ${list}.`);
          diagnostics.push({ level: 'ok', itemId: item.id, text: `${label}: Properly bridged / supported on ${list}.` });
        } else if ((item.type === 'plank' || item.type === 'plank_short') && whiteHits.size === 1 && !touchingGround && Math.abs(minX) > 0.1 && Math.abs(maxX) > 0.1) {
          status = 'warn';
          hasWarning = true;
          notes.push(`Single-point balance on ${list} — overhang tipping risk.`);
          diagnostics.push({ level: 'warn', itemId: item.id, text: `${label}: Overhang / single-point support on ${list} (add counterweight or second support).` });
        } else {
          notes.push(`Supported on ${list}.`);
          diagnostics.push({ level: 'ok', itemId: item.id, text: `${label}: Legal placement on ${list}.` });
        }
      } else if (touchingGround && whiteHits.size === 0 && status === 'ok') {
        notes.push('Resting on ground surface.');
      }

      perItem[item.id] = { status, notes, socketSeated, whiteHits: Array.from(whiteHits), blueHits: Array.from(blueHits), redHits: Array.from(redHits) };
    }

    let summary = { level: 'neutral', text: 'Place equipment to run GTO rule check' };
    if (equipmentList.length > 0) {
      if (hasViolation) summary = { level: 'error', text: 'RULE VIOLATION DETECTED' };
      else if (hasWarning) summary = { level: 'warn', text: 'STABILITY WARNING' };
      else summary = { level: 'ok', text: 'ALL PLACEMENTS VALID' };
    }

    return { perItem, diagnostics, summary };
  }

  SSB.Rules = {
    getSamplePoints,
    getSurfaceHeightAt,
    dropItemToSurface,
    evaluateEquipment,
  };
})(window.SSB);
