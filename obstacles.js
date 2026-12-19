window.SSB = window.SSB || {};

(function (SSB) {
  function buildTwinBracketFrame(offset = [0, 0, 0], addContextExtras = true) {
    const { M4 } = SSB.Math;
    const { createBox, createCylinder, createHollowSquareTube, createHollowPipe } = SSB.Geometry;
    const ox = offset[0], oy = offset[1], oz = offset[2];
    const items = [];
    const ruleZones = [];

    const addBox = (geoKey, pos, mat, opts = {}) => {
      items.push({
        geo: geoKey,
        matrix: M4.composeTRS([ox + pos[0], oy + pos[1], oz + pos[2]], opts.rot || [0, 0, 0], opts.scale || [1, 1, 1]),
        mat,
        castShadow: opts.castShadow !== false,
        receiveShadow: opts.receiveShadow !== false,
        tag: opts.tag || 'obstacle',
      });
    };

    const tube = 0.068;
    const frameW = 0.78;
    const frameL = 1.50;
    const topY = 0.92;
    const halfW = frameW / 2 - tube / 2;   // 0.356
    const halfL = frameL / 2 - tube / 2;   // 0.716
    const legH = topY - tube;              // 0.852
    const legCY = legH / 2;

    // Small rough concrete footing pad under front-right leg (visible in Photo #1)
    addBox(createBox(0.32, 0.04, 0.32), [halfW + 0.04, 0.015, halfL - 0.02], 'concreteGrey');

    // 4 Vertical Square-Tube Legs
    const legCoords = [
      [-halfW, legCY,  halfL], // front-left
      [ halfW, legCY,  halfL], // front-right
      [-halfW, legCY, -halfL], // back-left
      [ halfW, legCY, -halfL], // back-right
    ];
    for (const lp of legCoords) {
      addBox(createBox(tube, legH, tube, 1, 3), lp, 'whiteSteel');
    }

    // 4 Horizontal Top Rails (hollow open rectangular frame)
    const railCY = topY - tube / 2;
    // Left & Right rails
    addBox(createBox(tube, tube, frameL, 1, 4), [-halfW, railCY, 0], 'whiteSteel');
    addBox(createBox(tube, tube, frameL, 1, 4), [ halfW, railCY, 0], 'whiteSteel');
    // Front & Back rails
    addBox(createBox(frameW - tube * 2, tube, tube, 2, 1), [0, railCY,  halfL], 'whiteSteel');
    addBox(createBox(frameW - tube * 2, tube, tube, 2, 1), [0, railCY, -halfL], 'whiteSteel');

    // Subtle welded joint collars at the 4 top corners
    const weldMat = 'weldGrey';
    for (const [cx, cz] of [[-halfW, halfL], [halfW, halfL], [-halfW, -halfL], [halfW, -halfL]]) {
      addBox(createBox(tube + 0.006, 0.018, tube + 0.006), [cx, topY - tube - 0.002, cz], weldMat);
    }

    // Dark Drilled Bolt Holes matching Screenshot #1
    const holeGeo = createCylinder(0.012, 0.012, 0.012, 12);
    // Top face holes
    addBox(holeGeo, [0.0, topY + 0.001, halfL], 'darkHole', { castShadow: false });          // front rail center
    addBox(holeGeo, [0.02, topY + 0.001, -halfL], 'darkHole', { castShadow: false });        // back rail center
    addBox(holeGeo, [-halfW, topY + 0.001, 0.14], 'darkHole', { castShadow: false });        // left rail mid-front
    addBox(holeGeo, [-halfW, topY + 0.001, -0.34], 'darkHole', { castShadow: false });       // left rail mid-back
    addBox(holeGeo, [halfW, topY + 0.001, 0.22], 'darkHole', { castShadow: false });         // right rail
    addBox(holeGeo, [halfW, topY + 0.001, -0.18], 'darkHole', { castShadow: false });        // right rail
    // Leg side bolt holes
    addBox(holeGeo, [-halfW, 0.34, halfL + tube / 2 + 0.001], 'darkHole', { rot: [Math.PI / 2, 0, 0], castShadow: false });
    addBox(holeGeo, [-halfW + tube / 2 + 0.001, 0.56, -halfL], 'darkHole', { rot: [0, 0, Math.PI / 2], castShadow: false });

    // TWO RIGHT-SIDE INVERTED-L CANTILEVER BRACKETS (exact signature of Photo #1!)
    const bTube = 0.068;
    const bArmLen = 0.45;
    const bTopY = 1.28;
    const bX = halfW + bTube; // welded flush to outer side of right rail
    const bracketZs = [halfL - 0.01, -0.44];

    for (let i = 0; i < bracketZs.length; i++) {
      const bz = bracketZs[i];
      const baseBottom = i === 0 ? 0.16 : railCY - 0.08;
      const vertH = bTopY - baseBottom;
      // Vertical riser
      addBox(createBox(bTube, vertH, bTube, 1, 3), [bX, baseBottom + vertH / 2, bz], 'whiteSteel');
      // Welded gusset bead to main rail
      addBox(createBox(0.018, 0.085, bTube + 0.004), [halfW + bTube / 2, railCY, bz], weldMat);
      // Horizontal outward arm (+X)
      const armCX = bX + bTube / 2 + bArmLen / 2;
      addBox(createBox(bArmLen, bTube, bTube, 2, 1), [armCX, bTopY - bTube / 2, bz], 'whiteSteel');
      // Hollow dark end cap inside the open tip
      addBox(createBox(0.008, bTube - 0.016, bTube - 0.016), [bX + bTube / 2 + bArmLen + 0.001, bTopY - bTube / 2, bz], 'darkHole', { castShadow: false });
    }

    // FRONT-RIGHT OPEN-TOPPED HOLLOW SQUARE BALLI SOCKET SLEEVE (signature detail in Photo #1!)
    const sockW = 0.094;
    const sockH = 0.36;
    const sockX = halfW + bTube + 0.044;
    const sockZ = halfL + 0.001;
    addBox(createHollowSquareTube(sockW, sockH, 0.011), [sockX, sockH / 2, sockZ], 'whiteSteel');
    // Dark hollow floor inside the open socket so depth pops immediately
    addBox(createBox(sockW - 0.022, 0.012, sockW - 0.022), [sockX, 0.012, sockZ], 'darkHole', { castShadow: false });

    // Authentic background context seen in Screenshot #1: blue concrete slab & rear white T-post
    if (addContextExtras) {
      addBox(createBox(0.95, 0.06, 0.88, 2, 2), [0.68, 0.03, -0.78], 'concreteBlue');
      // Distant white T-post behind the slab
      addBox(createCylinder(0.048, 0.048, 1.05, 16), [0.85, 0.525, -1.78], 'whiteSteel');
      addBox(createHollowPipe(0.04, 0.029, 0.62, 16), [0.85, 1.05, -1.78], 'whiteSteel', { rot: [Math.PI / 2, 0, 0] });
    }

    // Rule Zones (world-space AABBs offset by ox, oy, oz)
    const zPush = (min, max, rule, label, extra = {}) => {
      ruleZones.push({
        min: [ox + min[0], oy + min[1], oz + min[2]],
        max: [ox + max[0], oy + max[1], oz + max[2]],
        rule,
        label,
        ...extra,
      });
    };

    // White top frame rails
    zPush([-halfW - 0.04, topY - 0.08, -halfL - 0.04], [-halfW + 0.04, topY + 0.02, halfL + 0.04], 'white', 'Frame Left Rail');
    zPush([ halfW - 0.04, topY - 0.08, -halfL - 0.04], [ halfW + 0.04, topY + 0.02, halfL + 0.04], 'white', 'Frame Right Rail');
    zPush([-halfW, topY - 0.08,  halfL - 0.04], [ halfW, topY + 0.02,  halfL + 0.04], 'white', 'Frame Front Rail');
    zPush([-halfW, topY - 0.08, -halfL - 0.04], [ halfW, topY + 0.02, -halfL + 0.04], 'white', 'Frame Rear Rail');

    // White L-Bracket horizontal arms
    for (let i = 0; i < bracketZs.length; i++) {
      const bz = bracketZs[i];
      zPush([bX - 0.04, bTopY - bTube - 0.02, bz - 0.045], [bX + bTube / 2 + bArmLen + 0.02, bTopY + 0.02, bz + 0.045], 'white', i === 0 ? 'Front L-Bracket' : 'Rear L-Bracket');
    }

    // Front-Right Balli Socket zone
    zPush([sockX - 0.075, 0.0, sockZ - 0.075], [sockX + 0.075, sockH + 0.08, sockZ + 0.075], 'socket', 'Front-Right Balli Socket', { pad: 0.04, type: 'socket' });

    // Rear blue concrete pad (when included)
    if (addContextExtras) {
      zPush([0.20, 0.0, -1.22], [1.16, 0.08, -0.34], 'blue', 'Rear Blue Concrete Pad');
    }

    return { items, ruleZones };
  }

  function buildTPostRedBlock(offset = [0, 0, 0]) {
    const { M4 } = SSB.Math;
    const { createBox, createCylinder, createHollowPipe, createSphere } = SSB.Geometry;
    const ox = offset[0], oy = offset[1], oz = offset[2];
    const items = [];
    const ruleZones = [];

    const add = (geo, pos, mat, opts = {}) => {
      items.push({
        geo,
        matrix: M4.composeTRS([ox + pos[0], oy + pos[1], oz + pos[2]], opts.rot || [0, 0, 0], opts.scale || [1, 1, 1]),
        mat,
        castShadow: opts.castShadow !== false,
        receiveShadow: opts.receiveShadow !== false,
        tag: opts.tag || 'obstacle',
      });
    };

    const slabW = 1.72;
    const slabH = 0.22;
    const plinthH = 0.13;

    // 1. Rough whitewashed lime concrete foundation plinth embedded in grass
    add(createBox(slabW + 0.18, plinthH, 2.94, 3, 1), [0, plinthH / 2, 0], 'plinthLime');

    // 2. Three-Zone Painted Top Concrete Slab (exact layout from Screenshot #2!)
    // Front Cyan-Blue Zone (+Z): z from +0.58 to +1.40 (len = 0.82)
    add(createBox(slabW, 0.11, 0.82, 2, 1), [0, plinthH + 0.055, 0.99], 'concreteBlue');
    // Middle Main White Zone: z from -0.82 to +0.58 (len = 1.40)
    add(createBox(slabW, 0.11, 1.40, 2, 2), [0, plinthH + 0.055, -0.12], 'concreteWhite');
    // Rear Cyan-Blue Strip (-Z): z from -1.40 to -0.82 (len = 0.58)
    add(createBox(slabW, 0.11, 0.58, 2, 1), [0, plinthH + 0.055, -1.11], 'concreteBlue');

    const slabTop = plinthH + 0.11; // 0.24

    // Black embedded L-shaped metal anchor bar on Front Blue Zone (clearly visible in Photo #2!)
    add(createBox(0.32, 0.032, 0.032), [-0.08, slabTop + 0.015, 1.05], 'blackSteel', { rot: [0, 0.42, 0] });
    add(createBox(0.032, 0.032, 0.22), [0.06, slabTop + 0.015, 0.96], 'blackSteel', { rot: [0, 0.42, 0] });

    // 3. White & Red Out-of-Bounds Raised Concrete Block (Rear-Right side!)
    const blkW = 0.62, blkH = 0.54, blkD = 0.62;
    const blkX = 0.48, blkZ = -0.82;
    const blkCY = slabTop + blkH / 2;
    // Main white block body
    add(createBox(blkW, blkH, blkD, 1, 1), [blkX, blkCY, blkZ], 'concreteWhite');
    // Bright DANGER RED outer right (+X) face panel!
    add(createBox(0.018, blkH - 0.01, blkD - 0.01, 1, 1), [blkX + blkW / 2 + 0.005, blkCY, blkZ], 'concreteRed');

    // 4. Tall Thick White Vertical Steel Pipe Post (rising right beside the Red Block!)
    const postX = 0.06, postZ = -0.45;
    const postR = 0.072;
    const postH = 1.66;
    add(createCylinder(postR, postR, postH, 24), [postX, slabTop + postH / 2, postZ], 'whiteSteel');
    // Circular weld collar flange at base
    add(createCylinder(postR + 0.036, postR + 0.044, 0.045, 20), [postX, slabTop + 0.022, postZ], 'concreteWhite');
    // Small dark bolt/pin hole on front shaft (visible in Photo #2)
    add(createCylinder(0.018, 0.018, 0.02, 12), [postX, slabTop + 0.42, postZ + postR - 0.002], 'darkHole', { rot: [Math.PI / 2, 0, 0], castShadow: false });

    // 5. Blue Horizontal Cross-Bar (T-Bar) near the top of the White Post!
    const tBarY = slabTop + 1.38;
    const tBarLen = 0.96;
    const tBarR = 0.048;
    // Horizontal along X axis (perpendicular to slab length)
    add(createHollowPipe(tBarR, tBarR - 0.012, tBarLen, 22), [postX, tBarY, postZ], 'concreteBlue', { rot: [0, 0, Math.PI / 2] });
    // Dark inner shadow discs inside hollow ends of Blue T-bar
    add(createCylinder(tBarR - 0.012, tBarR - 0.012, 0.02, 16), [postX + tBarLen / 2 - 0.03, tBarY, postZ], 'darkHole', { rot: [0, 0, Math.PI / 2], castShadow: false });
    add(createCylinder(tBarR - 0.012, tBarR - 0.012, 0.02, 16), [postX - tBarLen / 2 + 0.03, tBarY, postZ], 'darkHole', { rot: [0, 0, Math.PI / 2], castShadow: false });

    // 6. Low White Inverted-L Pipe Arm (Cantilever Hook on Front-Left of White Zone!)
    const armBaseX = -0.48, armZ = 0.28;
    const armR = 0.046;
    const armVertH = 0.48;
    const armHorizLen = 0.62;
    // Vertical riser pipe
    add(createCylinder(armR, armR, armVertH, 20), [armBaseX, slabTop + armVertH / 2, armZ], 'whiteSteel');
    // Rounded 90° elbow corner sphere
    add(createSphere(armR, 12, 16), [armBaseX, slabTop + armVertH, armZ], 'whiteSteel');
    // Horizontal hollow pipe projecting inward (+X)
    add(createHollowPipe(armR, armR - 0.012, armHorizLen, 20), [armBaseX + armHorizLen / 2, slabTop + armVertH, armZ], 'whiteSteel', { rot: [0, 0, Math.PI / 2] });
    // Dark interior inside open hollow mouth facing right (+X)
    add(createCylinder(armR - 0.013, armR - 0.013, 0.04, 16), [armBaseX + armHorizLen - 0.05, slabTop + armVertH, armZ], 'darkHole', { rot: [0, 0, Math.PI / 2], castShadow: false });

    // Rule Zones
    const zPush = (min, max, rule, label, extra = {}) => {
      ruleZones.push({
        min: [ox + min[0], oy + min[1], oz + min[2]],
        max: [ox + max[0], oy + max[1], oz + max[2]],
        rule,
        label,
        ...extra,
      });
    };

    // Front Blue Pad (Candidates Only!)
    zPush([-slabW / 2, plinthH, 0.59], [slabW / 2, slabTop + 0.04, 1.40], 'blue', 'Front Blue Pad');
    // Rear Blue Strip (Candidates Only!)
    zPush([-slabW / 2, plinthH, -1.40], [0.17, slabTop + 0.04, -0.82], 'blue', 'Rear Blue Strip');
    zPush([0.17, plinthH, -1.40], [slabW / 2, slabTop + 0.04, -1.14], 'blue', 'Rear Blue Corner');
    // Blue Top Horizontal T-Bar (Candidates Only!)
    zPush([postX - tBarLen / 2 - 0.01, tBarY - tBarR - 0.01, postZ - tBarR - 0.01], [postX + tBarLen / 2 + 0.01, tBarY + tBarR + 0.02, postZ + tBarR + 0.01], 'blue', 'Blue Top T-Bar');
    // RED Danger Face on Outer Right of Rear Block (Strict OOB!)
    zPush([blkX + blkW / 2 - 0.01, slabTop, blkZ - blkD / 2], [blkX + blkW / 2 + 0.05, slabTop + blkH, blkZ + blkD / 2], 'red', 'Red OOB Block Face', { kind: 'oob-face', pad: 0.03 });

    // White Legal Zones (Candidates & Helping Material!)
    zPush([-slabW / 2, plinthH, -0.82], [slabW / 2, slabTop + 0.015, 0.58], 'white', 'White Central Slab');
    // White top & side of raised block (minus red face)
    zPush([blkX - blkW / 2, slabTop, blkZ - blkD / 2], [blkX + blkW / 2 - 0.03, slabTop + blkH + 0.01, blkZ + blkD / 2], 'white', 'White Block Top');
    // Tall white vertical pipe shaft (below blue bar)
    zPush([postX - postR - 0.02, slabTop, postZ - postR - 0.02], [postX + postR + 0.02, tBarY - tBarR - 0.02, postZ + postR + 0.02], 'white', 'White Vertical Post');
    // Low white inverted-L pipe arm
    zPush([armBaseX - armR, slabTop + armVertH - armR, armZ - armR - 0.01], [armBaseX + armHorizLen + 0.02, slabTop + armVertH + armR + 0.015, armZ + armR + 0.01], 'white', 'White Low L-Arm');

    return { items, ruleZones };
  }

  function buildEnvironment(obstacleId) {
    const { M4 } = SSB.Math;
    const { createBox, createPlane, createCylinder, createSphere } = SSB.Geometry;
    const items = [];
    const add = (geo, pos, mat, opts = {}) => {
      items.push({
        geo,
        matrix: M4.composeTRS(pos, opts.rot || [0, 0, 0], opts.scale || [1, 1, 1]),
        mat,
        castShadow: opts.castShadow !== false,
        receiveShadow: opts.receiveShadow !== false,
        tag: 'env',
      });
    };

    const meta = SSB.Data && SSB.Data.getStructure ? SSB.Data.getStructure(obstacleId) : null;
    const isSand = meta ? meta.groundMode === 'sand' : obstacleId === 'twin-bracket-frame';

    // Expansive ground plane
    add(createPlane(60, 60, 16, 16), [0, -0.002, 0], isSand ? 'sand' : 'grass', { castShadow: false });

    // For Combined Course: add a sandy training pit pad under Obstacle #1 on the left!
    if (obstacleId === 'combined-ground') {
      add(createPlane(3.6, 3.4, 2, 2), [-2.2, 0.004, 0], 'sand', { castShadow: false });
      // White chalk separator line
      add(createBox(0.06, 0.008, 12), [0.05, 0.005, 0], 'chalkWhite', { castShadow: false });
    }

    // Crisp white lime/chalk GTO start & boundary lines on the grass
    if (!isSand) {
      add(createBox(6.8, 0.008, 0.075), [0, 0.004, 2.35], 'chalkWhite', { castShadow: false });
      add(createBox(6.8, 0.008, 0.075), [0, 0.004, -2.55], 'chalkWhite', { castShadow: false });
      add(createBox(0.075, 0.008, 5.0), [-3.4, 0.004, -0.1], 'chalkWhite', { castShadow: false });
      add(createBox(0.075, 0.008, 5.0), [3.4, 0.004, -0.1], 'chalkWhite', { castShadow: false });
    }

    // Distant authentic background obstacle silhouette (matching Screenshot #2 background!)
    if (obstacleId === 't-post-red-block' || obstacleId === 'combined-ground') {
      add(createBox(1.2, 0.14, 1.8), [-5.6, 0.07, -5.8], 'concreteBlue');
      add(createCylinder(0.07, 0.07, 1.5, 14), [-5.5, 0.85, -5.9], 'whiteSteel');
      add(createCylinder(0.05, 0.05, 1.1, 14), [-5.2, 0.65, -5.4], 'whiteSteel');
    }

    // Distant painted military academy perimeter walls (like Photo #2 backdrop!)
    const wallZ = -10.8;
    const wallY = 1.05;
    add(createBox(4.8, 2.1, 0.25), [-4.8, wallY, wallZ], 'bannerOlive');
    add(createBox(4.8, 2.1, 0.25), [ 0.0, wallY, wallZ], 'bannerYellow');
    add(createBox(4.8, 2.1, 0.25), [ 4.8, wallY, wallZ], 'bannerWhite');
    // Flanking wall wings
    add(createBox(6.0, 1.8, 0.22), [-10.2, 0.9, wallZ + 0.05], 'plinthLime');
    add(createBox(6.0, 1.8, 0.22), [ 10.2, 0.9, wallZ + 0.05], 'plinthLime');

    // Perimeter trees behind the wall for depth & authentic outdoor feel
    const treePositions = [
      [-12.5, -13.2, 1.3], [-9.2, -13.8, 1.05], [-6.2, -14.2, 1.4],
      [-2.4, -14.5, 1.15], [ 2.8, -14.2, 1.25], [ 7.1, -13.6, 1.35],
      [11.4, -13.2, 1.1],  [14.2, -9.2, 1.2],   [-13.8, -7.8, 1.15],
    ];
    for (const [tx, tz, sc] of treePositions) {
      add(createCylinder(0.16 * sc, 0.22 * sc, 2.8 * sc, 10), [tx, 1.4 * sc, tz], 'treeTrunk');
      add(createSphere(1.55 * sc, 10, 12), [tx, 3.2 * sc, tz], 'treeLeaf');
      add(createSphere(1.1 * sc, 10, 12), [tx + 0.7 * sc, 2.8 * sc, tz + 0.4 * sc], 'treeLeafDark');
      add(createSphere(1.0 * sc, 10, 12), [tx - 0.65 * sc, 2.9 * sc, tz - 0.35 * sc], 'treeLeafDark');
    }

    return items;
  }

  function makeBuilder() {
    const { M4 } = SSB.Math;
    const items = [];
    const ruleZones = [];
    const add = (geo, pos, mat, opts = {}) => {
      items.push({
        geo,
        matrix: M4.composeTRS(pos, opts.rot || [0, 0, 0], opts.scale || [1, 1, 1]),
        mat,
        castShadow: opts.castShadow !== false,
        receiveShadow: opts.receiveShadow !== false,
        tag: opts.tag || 'obstacle',
      });
    };
    const zone = (min, max, rule, label, extra = {}) => {
      ruleZones.push({ min, max, rule, label, ...extra });
    };
    return { items, ruleZones, add, zone };
  }

  function buildPdfStructure(id) {
    const { createBox, createCylinder, createTorus, createHollowPipe } = SSB.Geometry;
    const b = makeBuilder();
    const { add, zone } = b;

    if (id === 'ssb-004') {
      // PDF 1 Page 3: Hanging Ring Gantry & Low Gate
      add(createCylinder(0.045, 0.045, 1.85, 16), [-1.1, 0.925, -0.15], 'whiteSteel');
      add(createCylinder(0.045, 0.045, 1.85, 16), [ 1.1, 0.925, -0.15], 'whiteSteel');
      add(createCylinder(0.045, 0.045, 2.7, 16), [-0.9, 1.84, -0.15], 'whiteSteel', { rot: [0, 0, Math.PI / 2] });
      add(createCylinder(0.046, 0.046, 0.85, 16), [0.0, 1.84, -0.15], 'concreteBlue', { rot: [0, 0, Math.PI / 2] });
      // Twin hanging chains + rings
      for (const rx of [-0.42, 0.42]) {
        add(createCylinder(0.012, 0.012, 0.72, 10), [rx, 1.46, -0.15], 'weldGrey');
        add(createTorus(0.15, 0.02, 22, 10), [rx, 0.96, -0.15], 'whiteSteel', { rot: [Math.PI / 2, 0, 0] });
      }
      // Low central white square gate
      add(createBox(0.05, 0.82, 0.05), [-0.42, 0.41, 0.35], 'whiteSteel');
      add(createBox(0.05, 0.82, 0.05), [ 0.42, 0.41, 0.35], 'whiteSteel');
      add(createBox(0.90, 0.05, 0.05), [0.0, 0.82, 0.35], 'whiteSteel');
      // Flanking stones (Left white, Right blue)
      add(createBox(0.45, 0.22, 0.38), [-1.65, 0.11, 0.75], 'concreteWhite');
      add(createBox(0.45, 0.22, 0.38), [ 1.65, 0.11, 0.75], 'concreteBlue');
      zone([-0.45, 1.78, -0.22], [0.45, 1.90, -0.08], 'blue', 'Blue Gantry Center');
      zone([1.42, 0.0, 0.55], [1.88, 0.24, 0.95], 'blue', 'Right Blue Stone');
      zone([-0.45, 0.78, 0.30], [0.45, 0.86, 0.40], 'white', 'Low White Gate');
      zone([-1.88, 0.0, 0.55], [-1.42, 0.24, 0.95], 'white', 'Left White Stone');
    } else if (id === 'ssb-005') {
      // PDF 1 Page 7: Tri-Color Rotating Drum Bridge
      add(createCylinder(0.04, 0.04, 1.12, 16), [-0.88, 0.56, 0], 'whiteSteel');
      add(createCylinder(0.04, 0.04, 1.12, 16), [ 0.88, 0.56, 0], 'whiteSteel');
      add(createCylinder(0.042, 0.042, 1.96, 16), [0, 1.05, 0], 'concreteBlue', { rot: [0, 0, Math.PI / 2] });
      // 3-band drum (Red | White | Blue)
      add(createCylinder(0.36, 0.36, 0.40, 24), [-0.40, 1.05, 0], 'concreteRed', { rot: [0, 0, Math.PI / 2] });
      add(createCylinder(0.36, 0.36, 0.42, 24), [ 0.01, 1.05, 0], 'concreteWhite', { rot: [0, 0, Math.PI / 2] });
      add(createCylinder(0.36, 0.36, 0.40, 24), [ 0.42, 1.05, 0], 'concreteBlue', { rot: [0, 0, Math.PI / 2] });
      // Ground pads
      add(createBox(0.75, 0.14, 0.65), [-1.45, 0.07, 0.45], 'concreteBlue');
      add(createBox(0.75, 0.14, 0.65), [ 1.45, 0.07, 0.45], 'concreteWhite');
      add(createBox(0.65, 0.16, 0.55), [0, 0.08, 1.35], 'concreteBlue');
      zone([-0.62, 0.68, -0.36], [-0.20, 1.42, 0.36], 'red', 'Red Drum Section', { kind: 'oob-face' });
      zone([0.22, 0.68, -0.36], [0.62, 1.42, 0.36], 'blue', 'Blue Drum Section');
      zone([-0.98, 0.99, -0.06], [0.98, 1.11, 0.06], 'blue', 'Blue Axle Bar');
      zone([-0.20, 0.68, -0.36], [0.22, 1.42, 0.36], 'white', 'White Drum Center');
    } else if (id === 'ssb-006') {
      // PDF 1 Page 10: Hanging Tyre Gantry & Stepped Wall
      add(createCylinder(0.055, 0.055, 2.2, 16), [-0.75, 1.1, -0.4], 'whiteSteel');
      add(createCylinder(0.055, 0.055, 2.2, 16), [ 0.75, 1.1, -0.4], 'whiteSteel');
      add(createCylinder(0.05, 0.05, 0.45, 16), [-0.75, 1.65, -0.4], 'concreteBlue');
      add(createCylinder(0.05, 0.05, 0.45, 16), [ 0.75, 1.65, -0.4], 'concreteRed');
      add(createBox(1.66, 0.10, 0.10), [0, 2.2, -0.4], 'whiteSteel');
      add(createCylinder(0.014, 0.014, 0.75, 10), [0, 1.80, -0.4], 'blackSteel');
      add(createTorus(0.30, 0.09, 24, 12), [0, 1.24, -0.4], 'blackSteel', { rot: [Math.PI / 2, 0, 0] });
      // Stepped blue/white blocks
      add(createBox(0.85, 0.24, 0.65), [-1.6, 0.12, 0.6], 'concreteBlue');
      add(createBox(0.55, 0.44, 0.55), [-1.75, 0.22, 0.05], 'concreteWhite');
      add(createBox(0.95, 0.20, 0.75), [1.35, 0.10, 0.65], 'concreteBlue');
      add(createBox(0.65, 0.55, 0.55), [1.65, 0.275, -0.15], 'concreteWhite');
      zone([-0.82, 1.42, -0.47], [-0.68, 1.88, -0.33], 'blue', 'Blue Gantry Band');
      zone([0.68, 1.42, -0.47], [0.82, 1.88, -0.33], 'red', 'Red Gantry Band');
      zone([-0.83, 2.14, -0.46], [0.83, 2.26, -0.34], 'white', 'White Top Gantry Beam');
    } else if (id === 'ssb-007') {
      // PDF 1 Page 11: A-Frame Triangle & Base Block
      add(createCylinder(0.042, 0.042, 1.65, 16), [-0.42, 0.72, 0], 'whiteSteel', { rot: [0, 0, -0.48] });
      add(createCylinder(0.042, 0.042, 1.65, 16), [ 0.42, 0.72, 0], 'whiteSteel', { rot: [0, 0,  0.48] });
      add(createCylinder(0.044, 0.044, 0.72, 16), [-0.42, 0.72, 0], 'blackSteel', { rot: [0, 0, -0.48] });
      add(createCylinder(0.044, 0.044, 0.72, 16), [ 0.42, 0.72, 0], 'blackSteel', { rot: [0, 0,  0.48] });
      add(createCylinder(0.042, 0.042, 1.48, 16), [0, 0.08, 0], 'whiteSteel', { rot: [0, 0, Math.PI / 2] });
      add(createBox(0.68, 0.22, 0.56), [0, 0.11, -0.42], 'concreteWhite');
      zone([-0.75, 0.05, -0.06], [0.75, 0.14, 0.06], 'white', 'A-Frame Base Pipe');
      zone([-0.34, 0.0, -0.70], [0.34, 0.23, -0.14], 'white', 'Base Concrete Block');
    } else if (id === 'ssb-008') {
      // PDF 1 Page 15: Circular Target Table & Tyre Arches
      add(createCylinder(0.08, 0.08, 0.92, 18), [0, 0.46, 0], 'whiteSteel');
      add(createCylinder(0.88, 0.88, 0.06, 28), [0, 0.94, 0], 'concreteWhite');
      add(createCylinder(0.56, 0.56, 0.065, 24), [0, 0.945, 0], 'concreteBlue');
      add(createCylinder(0.20, 0.20, 0.07, 18), [0, 0.95, 0], 'concreteRed');
      // Half-buried white tyres flanking
      add(createTorus(0.32, 0.09, 20, 10, Math.PI), [-1.45, 0.02, 0.35], 'concreteWhite', { rot: [0, 0.4, 0] });
      add(createTorus(0.32, 0.09, 20, 10, Math.PI), [ 1.45, 0.02, 0.35], 'concreteWhite', { rot: [0, -0.4, 0] });
      add(createBox(0.65, 0.22, 0.55), [-1.55, 0.11, -0.55], 'concreteBlue');
      add(createBox(0.65, 0.22, 0.55), [ 1.55, 0.11, -0.55], 'concreteWhite');
      zone([-0.20, 0.92, -0.20], [0.20, 1.00, 0.20], 'red', 'Red Center Bullseye');
      zone([-0.56, 0.92, -0.56], [0.56, 0.99, 0.56], 'blue', 'Blue Table Ring');
      zone([-0.88, 0.90, -0.88], [0.88, 0.97, 0.88], 'white', 'White Outer Table Rim');
    } else if (id === 'ssb-009') {
      // PDF 1 Page 28: Tripod Pyramid Command Ring
      add(createTorus(2.45, 0.045, 40, 8), [0, 0.03, 0], 'concreteWhite');
      add(createBox(1.05, 0.14, 0.95), [0, 0.07, 0], 'concreteBlue');
      // 3 angled tripod legs meeting at apex (0, 1.75, 0)
      add(createCylinder(0.042, 0.042, 1.76, 16), [-0.26, 0.94, 0.22], 'whiteSteel', { rot: [-0.14, 0, -0.18] });
      add(createCylinder(0.042, 0.042, 1.76, 16), [ 0.26, 0.94, 0.22], 'whiteSteel', { rot: [-0.14, 0,  0.18] });
      add(createCylinder(0.042, 0.042, 1.76, 16), [ 0.0,  0.94, -0.28], 'concreteBlue', { rot: [0.18, 0, 0] });
      add(createCylinder(0.046, 0.046, 0.55, 16), [-0.36, 0.36, 0.30], 'concreteRed', { rot: [-0.14, 0, -0.18] });
      // Perimeter L-pipe & T-pipe hooks
      add(createCylinder(0.042, 0.042, 0.72, 16), [-1.65, 0.36, 0.8], 'whiteSteel');
      add(createHollowPipe(0.042, 0.03, 0.48, 16), [-1.42, 0.70, 0.8], 'whiteSteel', { rot: [0, 0, Math.PI / 2] });
      add(createCylinder(0.042, 0.042, 0.72, 16), [1.65, 0.36, 0.8], 'whiteSteel');
      add(createHollowPipe(0.042, 0.03, 0.55, 16), [1.65, 0.70, 0.8], 'whiteSteel', { rot: [Math.PI / 2, 0, 0] });
      zone([-0.55, 0.0, -0.50], [0.55, 0.16, 0.50], 'blue', 'Central Blue Triangle Pad');
      zone([-1.72, 0.64, 0.74], [-1.18, 0.76, 0.86], 'white', 'Perimeter L-Pipe Hook');
      zone([1.58, 0.64, 0.52], [1.72, 0.76, 1.08], 'white', 'Perimeter T-Pipe Hook');
    } else if (id === 'ssb-010') {
      // PDF 1 Page 80: Seesaw Ladder Beam & Twin Posts
      add(createCylinder(0.06, 0.06, 1.25, 16), [-0.18, 0.625, 0.25], 'whiteSteel');
      add(createCylinder(0.06, 0.06, 1.25, 16), [ 0.18, 0.625, -0.25], 'whiteSteel');
      // Inclined white ladder frame between posts
      add(createBox(1.85, 0.055, 0.055), [0, 0.82, -0.16], 'whiteSteel', { rot: [0, 0, 0.28] });
      add(createBox(1.85, 0.055, 0.055), [0, 0.82,  0.16], 'whiteSteel', { rot: [0, 0, 0.28] });
      add(createBox(0.055, 0.055, 0.38), [-0.82, 0.58, 0], 'whiteSteel', { rot: [0, 0, 0.28] });
      add(createBox(0.055, 0.055, 0.38), [ 0.82, 1.06, 0], 'whiteSteel', { rot: [0, 0, 0.28] });
      // Blue concrete slabs
      add(createBox(0.95, 0.16, 0.55), [1.35, 0.08, 0.55], 'concreteBlue');
      add(createBox(0.75, 0.16, 0.55), [-1.25, 0.08, 0.25], 'concreteBlue');
      zone([-0.92, 0.54, -0.22], [0.92, 1.15, 0.22], 'white', 'Inclined Ladder Frame');
      zone([0.85, 0.0, 0.25], [1.85, 0.18, 0.85], 'blue', 'Right Blue Slab');
      zone([-1.65, 0.0, -0.05], [-0.85, 0.18, 0.55], 'blue', 'Left Blue Slab');
    } else if (id === 'ssb-011') {
      // PDF 1 Page 46: Dual-Rail Black & White Hurdle
      for (const sx of [-0.85, 0.85]) {
        add(createCylinder(0.048, 0.048, 1.55, 16), [sx, 0.775, 0], 'whiteSteel');
        add(createCylinder(0.050, 0.050, 0.55, 16), [sx, 0.72, 0], 'blackSteel');
      }
      for (const ry of [0.46, 1.18]) {
        add(createCylinder(0.044, 0.044, 2.2, 16), [0, ry, 0], 'whiteSteel', { rot: [0, 0, Math.PI / 2] });
        add(createCylinder(0.046, 0.046, 1.15, 16), [0, ry, 0], 'blackSteel', { rot: [0, 0, Math.PI / 2] });
      }
      zone([-1.1, 1.12, -0.06], [1.1, 1.24, 0.06], 'white', 'Upper Horizontal Rail');
      zone([-1.1, 0.40, -0.06], [1.1, 0.52, 0.06], 'white', 'Lower Horizontal Rail');
    } else if (id === 'ssb-012') {
      // PDF 2 Page 10: First Obstacle — L-Beam & Drum
      // Left lane: Red slab & Blue slab
      add(createBox(0.55, 0.18, 0.85), [-1.65, 0.09, 0.65], 'concreteWhite');
      add(createBox(0.55, 0.19, 0.32), [-1.65, 0.095, 0.65], 'concreteRed');
      add(createBox(0.55, 0.18, 0.85), [-1.25, 0.09, -0.65], 'concreteWhite');
      add(createBox(0.55, 0.19, 0.32), [-1.25, 0.095, -0.65], 'concreteBlue');
      // Center lane: V-shaped white beam + elevated blue-banded bench
      add(createBox(0.92, 0.08, 0.16), [-0.35, 0.46, 0.88], 'concreteWhite', { rot: [0, 0.42, 0] });
      add(createBox(0.92, 0.08, 0.16), [ 0.35, 0.46, 0.88], 'concreteWhite', { rot: [0, -0.42, 0] });
      add(createCylinder(0.04, 0.04, 0.46, 12), [0, 0.23, 1.05], 'whiteSteel');
      add(createBox(0.24, 0.08, 1.15), [0.1, 0.62, -0.25], 'concreteWhite');
      add(createBox(0.25, 0.085, 0.32), [0.1, 0.625, -0.25], 'concreteBlue');
      add(createCylinder(0.04, 0.04, 0.62, 12), [0.1, 0.31, -0.65], 'whiteSteel');
      // Right lane: Circular white drum + rear blue/white block
      add(createCylinder(0.45, 0.45, 0.34, 24), [1.55, 0.17, 0.55], 'concreteWhite');
      add(createBox(0.65, 0.24, 0.55), [1.75, 0.12, -0.85], 'concreteWhite');
      add(createBox(0.32, 0.245, 0.55), [1.58, 0.122, -0.85], 'concreteBlue');
      zone([-1.95, 0.0, 0.45], [-1.35, 0.22, 0.85], 'red', 'Red Slab Zone');
      zone([-0.05, 0.58, -0.42], [0.25, 0.69, -0.08], 'blue', 'Blue Bench Strip');
      zone([1.10, 0.0, 0.10], [2.00, 0.36, 1.00], 'white', 'Circular White Drum');
      zone([-0.75, 0.40, 0.60], [0.75, 0.52, 1.15], 'white', 'Center V-Beam');
    } else if (id === 'ssb-013') {
      // PDF 2 Page 11: Second Obstacle — Ring, Red Post & Ramp
      // Front white bench
      add(createBox(1.45, 0.08, 0.28), [0, 0.46, 1.35], 'concreteWhite');
      add(createCylinder(0.04, 0.04, 0.46, 12), [-0.55, 0.23, 1.35], 'whiteSteel');
      add(createCylinder(0.04, 0.04, 0.46, 12), [ 0.55, 0.23, 1.35], 'whiteSteel');
      // Center circular ring + Red post + Rear crossbar
      add(createCylinder(0.48, 0.48, 0.26, 24), [0, 0.13, 0.15], 'concreteWhite');
      add(createCylinder(0.32, 0.32, 0.27, 20), [0, 0.135, 0.15], 'concreteBlue');
      add(createCylinder(0.055, 0.055, 0.68, 16), [0.18, 0.34, -0.68], 'concreteRed');
      add(createBox(1.45, 0.09, 0.24), [0.18, 0.92, -1.05], 'concreteWhite');
      add(createCylinder(0.045, 0.045, 0.92, 14), [-0.35, 0.46, -1.05], 'whiteSteel');
      add(createCylinder(0.045, 0.045, 0.92, 14), [ 0.72, 0.46, -1.05], 'whiteSteel');
      // Left A-frame & Blue pad
      add(createCylinder(0.038, 0.038, 0.95, 12), [-1.65, 0.44, 0.45], 'whiteSteel', { rot: [0, 0, -0.35] });
      add(createCylinder(0.038, 0.038, 0.95, 12), [-1.25, 0.44, 0.45], 'whiteSteel', { rot: [0, 0,  0.35] });
      add(createBox(0.55, 0.12, 0.55), [-1.55, 0.06, 1.15], 'concreteWhite');
      // Right inclined ramp
      add(createBox(0.28, 0.08, 1.45), [1.65, 0.52, -0.25], 'concreteWhite', { rot: [0.42, 0, 0] });
      add(createBox(0.55, 0.16, 0.45), [1.65, 0.08, 0.65], 'concreteBlue');
      zone([0.10, 0.0, -0.76], [0.26, 0.72, -0.60], 'red', 'Central Red Vertical Post');
      zone([1.35, 0.0, 0.40], [1.95, 0.18, 0.90], 'blue', 'Right Blue Pad');
      zone([-0.75, 0.40, 1.18], [0.75, 0.52, 1.52], 'white', 'Front White Bench');
      zone([-0.55, 0.86, -1.20], [0.92, 0.99, -0.90], 'white', 'Rear White Crossbar');
    } else if (id === 'ssb-014') {
      // PDF 2 Page 4: Third Obstacle — Red & Blue Towers
      // Front white platform + 2 cylindrical stools
      add(createBox(0.75, 0.14, 0.48), [0, 0.07, 1.45], 'concreteWhite');
      add(createCylinder(0.09, 0.09, 0.36, 16), [-0.62, 0.18, 1.45], 'whiteSteel');
      add(createCylinder(0.09, 0.09, 0.36, 16), [ 0.62, 0.18, 1.45], 'whiteSteel');
      // Central Red Tower (Left) & Blue Tower (Right) with white hooks
      add(createCylinder(0.08, 0.08, 1.55, 18), [-0.36, 0.775, -0.25], 'concreteRed');
      add(createCylinder(0.08, 0.08, 1.55, 18), [ 0.36, 0.775, -0.25], 'concreteBlue');
      add(createHollowPipe(0.04, 0.028, 0.32, 14), [-0.16, 0.85, -0.25], 'whiteSteel', { rot: [0, 0, Math.PI / 2] });
      add(createHollowPipe(0.04, 0.028, 0.32, 14), [ 0.16, 0.85, -0.25], 'whiteSteel', { rot: [0, 0, Math.PI / 2] });
      add(createBox(0.46, 0.14, 0.42), [-0.88, 0.07, -0.15], 'concreteBlue');
      add(createBox(0.46, 0.14, 0.42), [ 0.88, 0.07, -0.15], 'concreteBlue');
      // Left tilted white frame
      add(createBox(1.15, 0.06, 0.28), [-1.65, 0.78, -0.65], 'whiteSteel', { rot: [0.3, 0.45, -0.35] });
      // Rear right white block
      add(createBox(0.65, 0.22, 0.48), [1.65, 0.11, -1.15], 'concreteWhite');
      zone([-0.46, 0.0, -0.35], [-0.26, 1.58, -0.15], 'red', 'Tall Red Tower (OOB)');
      zone([0.26, 0.0, -0.35], [0.46, 1.58, -0.15], 'blue', 'Tall Blue Tower');
      zone([-0.38, 0.0, 1.20], [0.38, 0.16, 1.70], 'white', 'Front White Platform');
    } else {
      // ssb-015: PDF 2 Page 73 — CT-6 Twin Channel Posts & Blocks
      for (const px of [-0.72, 0.72]) {
        add(createCylinder(0.055, 0.055, 1.25, 18), [px, 0.625, 0], 'whiteSteel');
        add(createCylinder(0.057, 0.057, 0.22, 18), [px, 1.14, 0], 'concreteBlue');
        const dir = px < 0 ? 1 : -1;
        add(createBox(0.28, 0.06, 0.14), [px + dir * 0.16, 0.68, 0], 'whiteSteel');
      }
      add(createBox(0.54, 0.36, 0.50), [-0.05, 0.18, 0.55], 'concreteWhite');
      add(createBox(0.54, 0.52, 0.52), [ 0.05, 0.26, -0.75], 'concreteWhite');
      add(createBox(0.55, 0.10, 0.53), [ 0.05, 0.48, -0.75], 'concreteBlue');
      zone([-0.62, 0.62, -0.10], [-0.36, 0.74, 0.10], 'white', 'Left U-Channel Bracket');
      zone([ 0.36, 0.62, -0.10], [ 0.62, 0.74, 0.10], 'white', 'Right U-Channel Bracket');
      zone([-0.32, 0.0, 0.30], [0.22, 0.38, 0.80], 'white', 'Front White Block');
      zone([-0.24, 0.42, -1.02], [0.34, 0.55, -0.48], 'blue', 'Rear Blue Block Top');
    }

    return { items: b.items, ruleZones: b.ruleZones };
  }

  function buildScene(obstacleId) {
    const meta = SSB.Data && SSB.Data.getStructure ? SSB.Data.getStructure(obstacleId) : null;
    const ref = meta ? meta.modelRef : obstacleId;
    const envItems = buildEnvironment(ref);
    let obsItems = [];
    let ruleZones = [];

    if (ref === 'twin-bracket-frame') {
      const res = buildTwinBracketFrame([0, 0, 0], true);
      obsItems = res.items;
      ruleZones = res.ruleZones;
    } else if (ref === 't-post-red-block') {
      const res = buildTPostRedBlock([0, 0, 0]);
      obsItems = res.items;
      ruleZones = res.ruleZones;
    } else if (ref === 'combined-ground') {
      const left = buildTwinBracketFrame([-2.2, 0, 0], false);
      const right = buildTPostRedBlock([1.6, 0, 0]);
      obsItems = [...left.items, ...right.items];
      ruleZones = [...left.ruleZones, ...right.ruleZones];
    } else if (SSB.PDF && SSB.PDF.PDF_BY_REF && SSB.PDF.PDF_BY_REF[ref]) {
      const res = SSB.PDF.buildFromParts(SSB.PDF.PDF_BY_REF[ref]);
      obsItems = res.items;
      ruleZones = res.ruleZones;
    } else {
      const res = buildPdfStructure(ref);
      obsItems = res.items;
      ruleZones = res.ruleZones;
    }

    return {
      envItems,
      obsItems,
      ruleZones,
    };
  }

  SSB.Obstacles = {
    buildTwinBracketFrame,
    buildTPostRedBlock,
    buildPdfStructure,
    buildEnvironment,
    buildScene,
  };
})(window.SSB);
