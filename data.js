window.SSB = window.SSB || {};

(function (SSB) {
  const GTO_RULES = [
    {
      color: '#f1f5f9',
      name: 'White Zone',
      desc: 'Permitted for BOTH candidates & helping material (Plank, Balli, Rope).',
      tag: 'SAFE',
    },
    {
      color: '#22a6f2',
      name: 'Blue Zone',
      desc: 'CANDIDATES ONLY. Helping material must NOT touch Blue zones or Blue bars.',
      tag: 'NO MATERIAL',
    },
    {
      color: '#dc3545',
      name: 'Red Zone',
      desc: 'Strict Out of Bounds (OOB) for BOTH candidates & helping material.',
      tag: 'OOB DANGER',
    },
    {
      color: '#6e844c',
      name: 'Ground / Start',
      desc: 'Safe outside boundary line. Inside obstacle pit, avoid touching equipment down.',
      tag: 'BOUNDARY',
    },
  ];

  const EQUIPMENT_CATALOG = [
    {
      id: 'plank',
      name: 'Wooden Plank',
      hindi: 'Phadda • 2.4m × 0.26m',
      desc: 'Standard solid timber plank for bridging gaps, levers, and cantilevers.',
      dims: [2.4, 0.05, 0.26],
      defaultY: 0.96,
      defaultRot: [0, 0, 0],
      maxQty: 4,
      iconColor: '#c98e52',
    },
    {
      id: 'plank_short',
      name: 'Short Plank',
      hindi: 'Mini Phadda • 1.45m',
      desc: 'Compact wooden plank for narrow frames, hooks, and fulcrum balance.',
      dims: [1.45, 0.045, 0.24],
      defaultY: 0.96,
      defaultRot: [0, Math.PI / 2, 0],
      maxQty: 4,
      iconColor: '#b37940',
    },
    {
      id: 'balli',
      name: 'Wooden Balli',
      hindi: 'Pole • 2.6m × Ø8.4cm',
      desc: 'Round sal/eucalyptus pole. Insert upright in sockets, brace, or bridge.',
      dims: [2.6, 0.084, 0.084],
      defaultY: 0.96,
      defaultRot: [0, 0, 0],
      maxQty: 4,
      iconColor: '#a88150',
    },
    {
      id: 'rope',
      name: 'Manila Rope',
      hindi: 'Rassi • Straight / Coil / Drape',
      desc: 'Braided climbing rope for lashing ballis, tying brackets, or holds.',
      dims: [1.6, 0.05, 0.05],
      defaultY: 1.05,
      defaultRot: [0, 0, 0],
      supportsStyles: true,
      maxQty: 3,
      iconColor: '#d1b578',
    },
    {
      id: 'load',
      name: 'Group Load',
      hindi: 'Ammo Crate • 15 kg',
      desc: 'Task load that must be moved safely without touching Red OOB zones.',
      dims: [0.46, 0.34, 0.32],
      defaultY: 0.17,
      defaultRot: [0, 0, 0],
      maxQty: 2,
      iconColor: '#6d8252',
    },
  ];

  function standardPresets(target = [0, 0.65, 0], dist = 4.6) {
    return [
      { id: 'hero', label: '3/4 View', yaw: 0.68, pitch: 0.48, dist, target },
      { id: 'front', label: 'Front', yaw: 0.0, pitch: 0.25, dist: dist * 0.95, target },
      { id: 'side', label: 'Right Side', yaw: 1.56, pitch: 0.28, dist: dist * 0.95, target },
      { id: 'top', label: 'Top Plan', yaw: 0.0, pitch: 1.44, dist: dist * 1.1, target: [target[0], 0.25, target[2]] },
    ];
  }

  // Unified sequential structure library (SSB-001 .. SSB-015)
  const STRUCTURE_LIBRARY = [
    {
      id: 'SSB-001',
      modelRef: 'twin-bracket-frame',
      name: 'Twin-Bracket Steel Frame',
      shortName: 'Steel Frame',
      taskType: 'Command Task',
      pdfSource: 'Uploaded Photo #1',
      recentlyAdded: false,
      groundMode: 'sand',
      instructions:
        'Explore and plan your approach on the white square-tube steel frame. Bridge the open hollow frame, cantilever across the two right-side inverted-L brackets, or utilize the open-topped front-right Balli socket sleeve.',
      rules: [
        'Main rectangular frame, bolt-drilled rails & both inverted-L brackets are WHITE — valid for both candidates and helping material.',
        'The open-topped Front-Right Base Socket is designed to hold a vertical Balli pole.',
        'The rear blue concrete slab is a BLUE zone — candidates only, keep helping material off it.',
      ],
      defaultCamera: { yaw: 0.68, pitch: 0.50, dist: 3.65, target: [0.12, 0.58, 0.0] },
      cameraPresets: [
        { id: 'hero', label: '3/4 View', yaw: 0.68, pitch: 0.50, dist: 3.65, target: [0.12, 0.58, 0.0] },
        { id: 'photo', label: 'Photo Angle', yaw: 0.16, pitch: 0.72, dist: 2.85, target: [0.14, 0.62, -0.05] },
        { id: 'front', label: 'Front', yaw: 0.0, pitch: 0.22, dist: 3.4, target: [0.14, 0.64, 0.0] },
        { id: 'side', label: 'Right Side', yaw: 1.56, pitch: 0.28, dist: 3.5, target: [0.15, 0.64, 0.0] },
        { id: 'top', label: 'Top Plan', yaw: 0.0, pitch: 1.44, dist: 3.8, target: [0.12, 0.5, 0.0] },
      ],
      suggestedSolution: [
        { id: 'sol-1-plank-cant', type: 'plank', position: [0.64, 1.305, 0.0], rotation: [0, Math.PI / 2, 0], ropeStyle: 'straight' },
        { id: 'sol-1-plank-bridge', type: 'plank_short', position: [-0.02, 0.942, 0.0], rotation: [0, Math.PI / 2, 0], ropeStyle: 'straight' },
        { id: 'sol-1-balli-socket', type: 'balli', position: [0.468, 1.30, 0.717], rotation: [0, 0, Math.PI / 2], ropeStyle: 'straight' },
        { id: 'sol-1-rope-tie', type: 'rope', position: [0.64, 1.33, 0.706], rotation: [0, 0, 0], ropeStyle: 'coil' },
      ],
    },
    {
      id: 'SSB-002',
      modelRef: 't-post-red-block',
      name: 'Multi-Zone T-Post & Red Block',
      shortName: 'T-Post & Red Block',
      taskType: 'PGT',
      pdfSource: 'Uploaded Photo #2',
      recentlyAdded: false,
      groundMode: 'grass',
      instructions:
        'Plan your crossing across the multi-zone concrete slab. Use the white central slab, top of the rear block, tall white vertical post, and low white inverted-L pipe arm while staying clear of Blue and Red zones.',
      rules: [
        'Front Cyan-Blue slab, Rear Blue edge strips & Top Blue T-bar are CANDIDATES ONLY (no helping material).',
        'Outer right vertical face of the rear raised block is RED — strict Out of Bounds for both candidates and material.',
        'White central slab, low white L-pipe arm & white post shaft are legal anchor points.',
      ],
      defaultCamera: { yaw: 0.76, pitch: 0.48, dist: 5.05, target: [0.0, 0.72, 0.0] },
      cameraPresets: [
        { id: 'hero', label: '3/4 View', yaw: 0.76, pitch: 0.48, dist: 5.05, target: [0.0, 0.72, 0.0] },
        { id: 'photo', label: 'Photo Angle', yaw: 0.56, pitch: 0.46, dist: 4.55, target: [0.05, 0.7, -0.05] },
        { id: 'front', label: 'Front', yaw: 0.0, pitch: 0.25, dist: 4.85, target: [0.0, 0.74, 0.0] },
        { id: 'side', label: 'Right Side', yaw: 1.57, pitch: 0.26, dist: 4.95, target: [0.0, 0.74, 0.0] },
        { id: 'top', label: 'Top Plan', yaw: 0.0, pitch: 1.44, dist: 5.4, target: [0.0, 0.25, 0.0] },
      ],
      suggestedSolution: [
        { id: 'sol-2-plank1', type: 'plank', position: [-0.08, 0.79, 0.28], rotation: [0, 0.0, 0], ropeStyle: 'straight' },
        { id: 'sol-2-balli1', type: 'balli', position: [-0.34, 0.282, 0.05], rotation: [0, 0.0, 0], ropeStyle: 'straight' },
        { id: 'sol-2-rope1', type: 'rope', position: [0.06, 0.96, -0.45], rotation: [0, 0, 0], ropeStyle: 'coil' },
        { id: 'sol-2-load', type: 'load', position: [0.32, 0.41, -0.12], rotation: [0, 0.22, 0], ropeStyle: 'straight' },
      ],
    },
    {
      id: 'SSB-003',
      modelRef: 'combined-ground',
      name: 'Combined Ground Course',
      shortName: 'Combined Ground',
      taskType: 'HGT',
      pdfSource: 'Uploaded Photos #1 & #2',
      recentlyAdded: false,
      groundMode: 'grass',
      instructions:
        'Practice connected progression across both uploaded structures placed side-by-side on one continuous GTO field. Sketch routes with the 3D Pen or test long plank and balli spans.',
      rules: [
        'Left side: Steel Frame inside sandy training pit.',
        'Right side: Multi-Zone T-Post & Red Block on grass.',
        'Observe standard White / Blue / Red rules across both obstacles.',
      ],
      defaultCamera: { yaw: 0.12, pitch: 0.44, dist: 7.9, target: [0.0, 0.65, 0.0] },
      cameraPresets: [
        { id: 'hero', label: 'Wide 3/4', yaw: 0.12, pitch: 0.44, dist: 7.9, target: [0.0, 0.65, 0.0] },
        { id: 'photo', label: 'Angled', yaw: 0.65, pitch: 0.42, dist: 8.2, target: [0.0, 0.62, 0.0] },
        { id: 'front', label: 'Front', yaw: 0.0, pitch: 0.22, dist: 7.6, target: [0.0, 0.65, 0.0] },
        { id: 'side', label: 'Side', yaw: 1.57, pitch: 0.26, dist: 7.8, target: [0.0, 0.65, 0.0] },
        { id: 'top', label: 'Top Plan', yaw: 0.0, pitch: 1.44, dist: 8.6, target: [0.0, 0.25, 0.0] },
      ],
      suggestedSolution: [
        { id: 'sol-c-balli1', type: 'balli', position: [-1.732, 1.30, 0.717], rotation: [0, 0, Math.PI / 2], ropeStyle: 'straight' },
        { id: 'sol-c-plank-cant', type: 'plank', position: [-1.56, 1.305, 0.0], rotation: [0, Math.PI / 2, 0], ropeStyle: 'straight' },
        { id: 'sol-c-plank-top', type: 'plank_short', position: [1.56, 0.79, 0.28], rotation: [0, 0, 0], ropeStyle: 'straight' },
        { id: 'sol-c-load', type: 'load', position: [1.92, 0.41, -0.10], rotation: [0, 0.15, 0], ropeStyle: 'straight' },
      ],
    },
    {
      id: 'SSB-004',
      modelRef: 'ssb-004',
      name: 'Hanging Ring Gantry & Low Gate',
      shortName: 'Hanging Ring Gantry',
      taskType: 'PGT',
      pdfSource: 'PDF 1 • Page 3',
      recentlyAdded: true,
      groundMode: 'grass',
      instructions:
        'Cross the obstacle using the tall white gantry with twin suspended metal rings, central low square gate, and flanking white/blue concrete blocks. Sketch a cantilever or rope-assisted swing plan directly over the 3D frame.',
      rules: [
        'Top horizontal gantry bar has a BLUE center section — candidates only, keep planks/ballis off the blue span.',
        'Twin suspended metal rings and the low central white gate are valid support/hook points.',
        'Right flanking block is painted BLUE on top; left flanking stone is WHITE.',
      ],
      defaultCamera: { yaw: 0.42, pitch: 0.40, dist: 5.2, target: [0, 0.85, 0] },
      cameraPresets: standardPresets([0, 0.85, 0], 5.2),
    },
    {
      id: 'SSB-005',
      modelRef: 'ssb-005',
      name: 'Tri-Color Rotating Drum Bridge',
      shortName: 'Tri-Color Drum',
      taskType: 'PGT',
      pdfSource: 'PDF 1 • Page 7',
      recentlyAdded: true,
      groundMode: 'sand',
      instructions:
        'Negotiate the large horizontal Red-White-Blue cylindrical drum mounted on a blue axle bar between two white upright posts, flanked by blue and white concrete pads.',
      rules: [
        'Red band on the left third of the drum is strict Out of Bounds for both candidates and material.',
        'Blue axle bar and right blue drum band are CANDIDATES ONLY (no helping material).',
        'Use the central WHITE band of the drum and white concrete pads for legal material placement.',
      ],
      defaultCamera: { yaw: 0.65, pitch: 0.45, dist: 4.9, target: [0, 0.72, 0] },
      cameraPresets: standardPresets([0, 0.72, 0], 4.9),
    },
    {
      id: 'SSB-006',
      modelRef: 'ssb-006',
      name: 'Hanging Tyre Gantry & Stepped Wall',
      shortName: 'Tyre Gantry',
      taskType: 'PGT',
      pdfSource: 'PDF 1 • Page 10',
      recentlyAdded: true,
      groundMode: 'sand',
      instructions:
        'Move candidates and load past the tall white/blue gantry with a suspended black tyre, stepped concrete blocks, and twin red-banded white gate.',
      rules: [
        'Red bands on the gantry uprights and twin gate posts are Out of Bounds.',
        'Blue stepped pads and blue gantry collar are CANDIDATES ONLY.',
        'Use the suspended tyre, white beam top, and white concrete ledges to plan your crossing.',
      ],
      defaultCamera: { yaw: 0.55, pitch: 0.42, dist: 5.8, target: [0, 0.9, 0] },
      cameraPresets: standardPresets([0, 0.9, 0], 5.8),
    },
    {
      id: 'SSB-007',
      modelRef: 'ssb-007',
      name: 'A-Frame Triangle & Base Block',
      shortName: 'A-Frame Triangle',
      taskType: 'HGT',
      pdfSource: 'PDF 1 • Page 11',
      recentlyAdded: true,
      groundMode: 'grass',
      instructions:
        'Use the angled A-frame triangular pipe structure and low horizontal base crossbar to create an elevated fulcrum or rope-tied lever over the central concrete block.',
      rules: [
        'White lower legs, apex joint, and horizontal bottom pipe are legal for material.',
        'Black-painted mid-sections indicate non-grip/structural zones — follow standard GTO brief.',
        'Central concrete pad beneath the A-frame is safe for candidate footing.',
      ],
      defaultCamera: { yaw: 0.48, pitch: 0.42, dist: 4.1, target: [0, 0.68, 0] },
      cameraPresets: standardPresets([0, 0.68, 0], 4.1),
    },
    {
      id: 'SSB-008',
      modelRef: 'ssb-008',
      name: 'Circular Target Table & Tyre Arches',
      shortName: 'Circular Table',
      taskType: 'PGT',
      pdfSource: 'PDF 1 • Page 15',
      recentlyAdded: true,
      groundMode: 'sand',
      instructions:
        'Cross the elevated circular disc table mounted on a central pedestal, flanked by half-buried white tyres and blue/white concrete blocks.',
      rules: [
        'Central Red bullseye on the circular table is Out of Bounds.',
        'Blue inner ring on the table is CANDIDATES ONLY.',
        'Outer WHITE rim of the table and half-buried white tyres are legal for helping material.',
      ],
      defaultCamera: { yaw: 0.62, pitch: 0.48, dist: 5.1, target: [0, 0.65, 0] },
      cameraPresets: standardPresets([0, 0.65, 0], 5.1),
    },
    {
      id: 'SSB-009',
      modelRef: 'ssb-009',
      name: 'Tripod Pyramid Command Ring',
      shortName: 'Tripod Ring',
      taskType: 'Command Task',
      pdfSource: 'PDF 1 • Page 28',
      recentlyAdded: true,
      groundMode: 'sand',
      instructions:
        'Approach the central 3-legged tripod pyramid inside the circular Command Task boundary ring using the perimeter L-pipe and T-pipe hooks.',
      rules: [
        'Central triangular base pad is BLUE (candidates only) with Red/Blue/White tripod legs.',
        'Red-painted lower leg and apex cap are Out of Bounds.',
        'Use perimeter white L-pipes and T-posts on the ring boundary to bridge inward.',
      ],
      defaultCamera: { yaw: 0.55, pitch: 0.46, dist: 5.8, target: [0, 0.75, 0] },
      cameraPresets: standardPresets([0, 0.75, 0], 5.8),
    },
    {
      id: 'SSB-010',
      modelRef: 'ssb-010',
      name: 'Seesaw Ladder Beam & Twin Posts',
      shortName: 'Seesaw Ladder',
      taskType: 'PGT',
      pdfSource: 'PDF 1 • Page 80',
      recentlyAdded: true,
      groundMode: 'sand',
      instructions:
        'Utilize the inclined white rectangular ladder frame pivoted between two tall white vertical pipes, paired with a low white frame and blue concrete slabs.',
      rules: [
        'Inclined white ladder frame and twin tall posts are legal WHITE zones.',
        'Adjacent blue-topped concrete slabs are CANDIDATES ONLY.',
        'Note the seesaw pivot geometry — plan counterbalance before loading the high end.',
      ],
      defaultCamera: { yaw: 0.72, pitch: 0.44, dist: 4.9, target: [0, 0.68, 0] },
      cameraPresets: standardPresets([0, 0.68, 0], 4.9),
    },
    {
      id: 'SSB-011',
      modelRef: 'ssb-011',
      name: 'Dual-Rail Black & White Hurdle',
      shortName: 'Dual-Rail Hurdle',
      taskType: 'HGT',
      pdfSource: 'PDF 1 • Page 46',
      recentlyAdded: true,
      groundMode: 'grass',
      instructions:
        'Bridge or cantilever using the two parallel horizontal black-and-white pipes mounted at upper and lower heights between two upright posts.',
      rules: [
        'Upper and lower horizontal rails allow plank-and-balli lock/cantilever arrangements.',
        'White outer sleeves are legal anchor zones; avoid touching ground inside the pit.',
      ],
      defaultCamera: { yaw: 0.66, pitch: 0.42, dist: 4.2, target: [0, 0.65, 0] },
      cameraPresets: standardPresets([0, 0.65, 0], 4.2),
    },
    {
      id: 'SSB-012',
      modelRef: 'ssb-012',
      name: 'First Obstacle — L-Beam & Drum',
      shortName: 'L-Beam & Drum',
      taskType: 'PGT',
      pdfSource: 'PDF 2 • Page 10',
      recentlyAdded: true,
      groundMode: 'sand',
      instructions:
        'Schematic First PGT Obstacle: Choose between the left red/blue stepping slabs, central V-shaped L-beam leading to a blue-banded bench, or right circular white drum.',
      rules: [
        'Red-painted slab face on the left lane is Out of Bounds.',
        'Blue patches on the central bench and rear blocks are CANDIDATES ONLY.',
        'Circular white drum (right) and white L-beam (center) are legal for planks and ballis.',
      ],
      defaultCamera: { yaw: 0.35, pitch: 0.56, dist: 6.2, target: [0, 0.45, 0] },
      cameraPresets: standardPresets([0, 0.45, 0], 6.2),
    },
    {
      id: 'SSB-013',
      modelRef: 'ssb-013',
      name: 'Second Obstacle — Ring, Red Post & Ramp',
      shortName: 'Ring & Red Post',
      taskType: 'PGT',
      pdfSource: 'PDF 2 • Page 11',
      recentlyAdded: true,
      groundMode: 'sand',
      instructions:
        'Schematic Second PGT Obstacle: Negotiate three parallel lanes featuring an A-frame with vertical blue plate, a central circular ring with side hooks & red post, and an inclined blue-edged ramp.',
      rules: [
        'Central Red vertical post and Red ring accents are Out of Bounds.',
        'Blue pads, vertical blue plate, and blue ramp edge are CANDIDATES ONLY.',
        'White horizontal bench, circular ring top, and A-frame rails are legal material supports.',
      ],
      defaultCamera: { yaw: 0.32, pitch: 0.54, dist: 6.4, target: [0, 0.55, 0] },
      cameraPresets: standardPresets([0, 0.55, 0], 6.4),
    },
    {
      id: 'SSB-014',
      modelRef: 'ssb-014',
      name: 'Third Obstacle — Red & Blue Towers',
      shortName: 'Red & Blue Towers',
      taskType: 'PGT',
      pdfSource: 'PDF 2 • Page 4',
      recentlyAdded: true,
      groundMode: 'sand',
      instructions:
        'Schematic Third PGT Obstacle: Cross from the front white platform past the central twin Red and Blue vertical towers (with white hook brackets) or via the angled left steel frame.',
      rules: [
        'Left tall Red vertical tower is strict Out of Bounds.',
        'Right tall Blue vertical tower and Blue ground pads are CANDIDATES ONLY.',
        'White hook brackets on both towers, front white platform, and angled white frame are legal.',
      ],
      defaultCamera: { yaw: 0.38, pitch: 0.52, dist: 6.2, target: [0, 0.65, 0] },
      cameraPresets: standardPresets([0, 0.65, 0], 6.2),
    },
    {
      id: 'SSB-015',
      modelRef: 'ssb-015',
      name: 'CT-6 Twin Channel Posts & Blocks',
      shortName: 'CT-6 Channel Posts',
      taskType: 'Command Task',
      pdfSource: 'PDF 2 • Page 73',
      recentlyAdded: true,
      groundMode: 'sand',
      instructions:
        'Command Task CT-6: Bridge between the two white concrete blocks and the twin vertical white/blue posts fitted with outward-facing U-channel plank brackets.',
      rules: [
        'Blue-painted top stripes on the vertical posts and rear concrete block are CANDIDATES ONLY.',
        'U-channel steel brackets on both posts are WHITE and sized to seat a wooden plank.',
        'Front white concrete block is legal for both candidates and helping material.',
      ],
      defaultCamera: { yaw: 0.68, pitch: 0.45, dist: 4.3, target: [0, 0.62, 0] },
      cameraPresets: standardPresets([0, 0.62, 0], 4.3),
    },
    ...((SSB.PDF && SSB.PDF.PDF_CATALOG) ? SSB.PDF.PDF_CATALOG : []),
  ];

  // Lookup by either unique ID (SSB-001) or modelRef (twin-bracket-frame)
  function getStructure(idOrModelRef) {
    return (
      STRUCTURE_LIBRARY.find((s) => s.id === idOrModelRef || s.modelRef === idOrModelRef) ||
      STRUCTURE_LIBRARY[0]
    );
  }

  // Backward-compatible map keyed by modelRef for engine camera presets
  const DEMO_OBSTACLES = {};
  for (const s of STRUCTURE_LIBRARY) {
    DEMO_OBSTACLES[s.modelRef] = {
      id: s.modelRef,
      uid: s.id,
      code: s.id,
      name: s.name,
      shortName: s.shortName,
      category: s.taskType,
      sourceLabel: s.pdfSource,
      groundMode: s.groundMode,
      objective: s.instructions,
      tips: s.rules,
      defaultCamera: s.defaultCamera,
      cameraPresets: s.cameraPresets,
      suggestedSolution: s.suggestedSolution || [],
    };
  }

  function getThumbnailSVG(idOrRef) {
    const s = getStructure(idOrRef);
    const kind = s.modelRef;

    if (kind === 'twin-bracket-frame') {
      return `
      <svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="160" cy="148" rx="135" ry="44" fill="#8b795c" fill-opacity="0.25"/>
        <polygon points="158,86 244,70 256,88 172,108" fill="#22a6f2" fill-opacity="0.42" stroke="#38bdf8" stroke-width="1"/>
        <rect x="92" y="76" width="8" height="62" fill="#bfc8d2"/>
        <rect x="184" y="76" width="8" height="62" fill="#bfc8d2"/>
        <polygon points="62,108 172,108 192,74 92,74" stroke="#eef2f6" stroke-width="10" fill="none" stroke-linejoin="round"/>
        <rect x="57" y="108" width="11" height="72" fill="#e8eef4"/>
        <rect x="167" y="108" width="11" height="68" fill="#e8eef4"/>
        <path d="M188 94 V46 H238 V58 H200 V94 Z" fill="#dce4ec" stroke="#94a3b8"/>
        <path d="M174 118 V62 H234 V75 H187 V118 Z" fill="#f1f5f9" stroke="#94a3b8"/>
        <rect x="179" y="138" width="14" height="36" fill="#e2e8f0" stroke="#94a3b8"/>
        <rect x="181.5" y="138" width="9" height="6" fill="#1e293b"/>
      </svg>`;
    }
    if (kind === 't-post-red-block') {
      return `
      <svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="160" cy="150" rx="140" ry="44" fill="#5c723f" fill-opacity="0.32"/>
        <polygon points="56,136 164,96 262,134 154,176" fill="#eef2f6" stroke="#cbd5e1"/>
        <polygon points="56,136 102,119 194,158 154,176" fill="#22a6f2"/>
        <path d="M110 151 L130 159 L144 147" stroke="#111827" stroke-width="4" stroke-linecap="round"/>
        <polygon points="154,100 182,90 262,126 238,136" fill="#22a6f2"/>
        <polygon points="184,100 218,86 244,98 210,113" fill="#f1f5f9"/>
        <polygon points="210,113 244,98 244,126 210,141" fill="#d93838"/>
        <rect x="174" y="24" width="14" height="106" rx="3" fill="#f1f5f9"/>
        <rect x="140" y="38" width="82" height="10" rx="4" fill="#1da4e8"/>
        <path d="M108 134 V94 L152 108" stroke="#eef2f6" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`;
    }
    if (kind === 'combined-ground') {
      return `
      <svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="160" cy="155" rx="146" ry="38" fill="#4f6336" fill-opacity="0.35"/>
        <polygon points="44,120 100,120 112,96 60,96" stroke="#f1f5f9" stroke-width="6" fill="none"/>
        <rect x="42" y="120" width="6" height="38" fill="#e2e8f0"/>
        <rect x="97" y="120" width="6" height="36" fill="#e2e8f0"/>
        <path d="M103 122 V86 H128 V94 H110 V122 Z" fill="#e2e8f0"/>
        <polygon points="168,136 226,112 282,134 224,160" fill="#eef2f6"/>
        <polygon points="168,136 196,124 246,149 224,160" fill="#22a6f2"/>
        <polygon points="246,118 268,108 268,128 246,138" fill="#d93838"/>
        <rect x="228" y="56" width="10" height="72" fill="#f1f5f9"/>
        <rect x="206" y="66" width="54" height="8" rx="3" fill="#22a6f2"/>
      </svg>`;
    }
    if (kind === 'ssb-004') {
      return `<svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="160" cy="156" rx="135" ry="34" fill="#5c723f" fill-opacity="0.3"/>
        <rect x="78" y="38" width="9" height="118" fill="#f1f5f9"/>
        <rect x="233" y="38" width="9" height="118" fill="#f1f5f9"/>
        <rect x="64" y="34" width="192" height="10" rx="4" fill="#f1f5f9"/>
        <rect x="120" y="34" width="80" height="10" fill="#22a6f2"/>
        <line x1="126" y1="44" x2="126" y2="96" stroke="#cbd5e1" stroke-width="2.5" stroke-dasharray="4 3"/>
        <line x1="194" y1="44" x2="194" y2="96" stroke="#cbd5e1" stroke-width="2.5" stroke-dasharray="4 3"/>
        <circle cx="126" cy="108" r="13" stroke="#e2e8f0" stroke-width="4"/>
        <circle cx="194" cy="108" r="13" stroke="#e2e8f0" stroke-width="4"/>
        <rect x="130" y="106" width="60" height="46" stroke="#eef2f6" stroke-width="5" fill="none"/>
        <rect x="34" y="140" width="28" height="18" rx="3" fill="#eef2f6"/>
        <rect x="256" y="140" width="28" height="18" rx="3" fill="#22a6f2"/>
      </svg>`;
    }
    if (kind === 'ssb-005') {
      return `<svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="160" cy="156" rx="135" ry="34" fill="#8b795c" fill-opacity="0.28"/>
        <rect x="86" y="88" width="8" height="68" fill="#f1f5f9"/>
        <rect x="226" y="88" width="8" height="68" fill="#f1f5f9"/>
        <rect x="74" y="86" width="172" height="9" rx="4" fill="#22a6f2"/>
        <rect x="114" y="60" width="32" height="62" rx="4" fill="#d93838"/>
        <rect x="146" y="60" width="32" height="62" fill="#f1f5f9"/>
        <rect x="178" y="60" width="30" height="62" rx="4" fill="#22a6f2"/>
        <rect x="40" y="144" width="36" height="14" rx="2" fill="#22a6f2"/>
        <rect x="244" y="144" width="36" height="14" rx="2" fill="#eef2f6"/>
      </svg>`;
    }
    if (kind === 'ssb-006') {
      return `<svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="160" cy="158" rx="136" ry="32" fill="#8b795c" fill-opacity="0.28"/>
        <rect x="110" y="34" width="10" height="120" fill="#f1f5f9"/>
        <rect x="200" y="34" width="10" height="120" fill="#f1f5f9"/>
        <rect x="110" y="54" width="10" height="22" fill="#22a6f2"/>
        <rect x="200" y="54" width="10" height="22" fill="#d93838"/>
        <rect x="106" y="30" width="108" height="10" rx="3" fill="#eef2f6"/>
        <line x1="160" y1="40" x2="160" y2="80" stroke="#94a3b8" stroke-width="3"/>
        <circle cx="160" cy="100" r="22" stroke="#1f2937" stroke-width="11"/>
        <rect x="48" y="128" width="44" height="28" fill="#22a6f2" stroke="#eef2f6" stroke-width="2"/>
        <rect x="228" y="120" width="44" height="36" fill="#eef2f6" stroke="#22a6f2" stroke-width="2"/>
      </svg>`;
    }
    if (kind === 'ssb-007') {
      return `<svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="160" cy="158" rx="130" ry="32" fill="#5c723f" fill-opacity="0.3"/>
        <polygon points="160,36 92,152 228,152" stroke="#f1f5f9" stroke-width="11" fill="none" stroke-linejoin="round"/>
        <line x1="138" y1="74" x2="114" y2="116" stroke="#1e293b" stroke-width="11"/>
        <line x1="182" y1="74" x2="206" y2="116" stroke="#1e293b" stroke-width="11"/>
        <rect x="128" y="136" width="64" height="18" rx="3" fill="#cbd5e1"/>
      </svg>`;
    }
    if (kind === 'ssb-008') {
      return `<svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="160" cy="154" rx="134" ry="34" fill="#8b795c" fill-opacity="0.28"/>
        <rect x="153" y="88" width="14" height="66" fill="#f1f5f9"/>
        <ellipse cx="160" cy="86" rx="68" ry="24" fill="#f1f5f9" stroke="#cbd5e1"/>
        <ellipse cx="160" cy="86" rx="44" ry="15" fill="#22a6f2"/>
        <ellipse cx="160" cy="86" rx="16" ry="6" fill="#d93838"/>
        <path d="M52 152 A18 18 0 0 1 88 152" stroke="#eef2f6" stroke-width="9" fill="none"/>
        <path d="M232 152 A18 18 0 0 1 268 152" stroke="#eef2f6" stroke-width="9" fill="none"/>
      </svg>`;
    }
    if (kind === 'ssb-009') {
      return `<svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="160" cy="144" rx="126" ry="42" stroke="#cbd5e1" stroke-width="4" fill="#8b795c" fill-opacity="0.2"/>
        <polygon points="160,126 122,148 198,148" fill="#22a6f2" stroke="#f1f5f9" stroke-width="2"/>
        <line x1="160" y1="42" x2="128" y2="142" stroke="#f1f5f9" stroke-width="7"/>
        <line x1="160" y1="42" x2="192" y2="142" stroke="#f1f5f9" stroke-width="7"/>
        <line x1="160" y1="42" x2="160" y2="138" stroke="#e2e8f0" stroke-width="6"/>
        <line x1="138" y1="112" x2="128" y2="142" stroke="#d93838" stroke-width="7"/>
        <line x1="182" y1="112" x2="192" y2="142" stroke="#22a6f2" stroke-width="7"/>
        <circle cx="160" cy="42" r="5" fill="#d93838"/>
        <path d="M62 142 V114 H82" stroke="#f1f5f9" stroke-width="6" stroke-linecap="round"/>
        <path d="M248 142 V114 M236 114 H260" stroke="#f1f5f9" stroke-width="6" stroke-linecap="round"/>
      </svg>`;
    }
    if (kind === 'ssb-010') {
      return `<svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="160" cy="156" rx="132" ry="32" fill="#8b795c" fill-opacity="0.28"/>
        <rect x="138" y="48" width="11" height="106" fill="#f1f5f9"/>
        <rect x="172" y="48" width="11" height="106" fill="#f1f5f9"/>
        <g transform="rotate(-14 160 100)">
          <rect x="76" y="88" width="168" height="22" stroke="#f1f5f9" stroke-width="5" fill="none"/>
        </g>
        <rect x="214" y="138" width="54" height="16" rx="2" fill="#22a6f2"/>
        <rect x="52" y="138" width="44" height="16" rx="2" fill="#22a6f2"/>
      </svg>`;
    }
    if (kind === 'ssb-011') {
      return `<svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="160" cy="156" rx="130" ry="32" fill="#5c723f" fill-opacity="0.3"/>
        <rect x="92" y="42" width="12" height="114" fill="#f1f5f9"/>
        <rect x="216" y="42" width="12" height="114" fill="#f1f5f9"/>
        <rect x="92" y="82" width="12" height="36" fill="#1e293b"/>
        <rect x="216" y="82" width="12" height="36" fill="#1e293b"/>
        <rect x="72" y="64" width="176" height="11" rx="5" fill="#f1f5f9"/>
        <rect x="116" y="64" width="88" height="11" fill="#1e293b"/>
        <rect x="72" y="122" width="176" height="11" rx="5" fill="#f1f5f9"/>
        <rect x="116" y="122" width="88" height="11" fill="#1e293b"/>
      </svg>`;
    }
    if (kind === 'ssb-012') {
      return `<svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="160" cy="154" rx="136" ry="36" fill="#8b795c" fill-opacity="0.25"/>
        <rect x="44" y="124" width="44" height="18" fill="#eef2f6" stroke="#d93838" stroke-width="2"/>
        <rect x="54" y="124" width="20" height="18" fill="#d93838"/>
        <rect x="78" y="64" width="44" height="18" fill="#eef2f6"/>
        <rect x="92" y="64" width="16" height="18" fill="#22a6f2"/>
        <path d="M126 142 L160 128 L194 142" stroke="#f1f5f9" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="148" y="82" width="26" height="44" fill="#eef2f6"/>
        <rect x="148" y="96" width="26" height="12" fill="#22a6f2"/>
        <ellipse cx="246" cy="126" rx="28" ry="18" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="2"/>
        <rect x="234" y="62" width="38" height="18" fill="#eef2f6"/>
        <rect x="234" y="62" width="18" height="18" fill="#22a6f2"/>
      </svg>`;
    }
    if (kind === 'ssb-013') {
      return `<svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="160" cy="154" rx="136" ry="36" fill="#8b795c" fill-opacity="0.25"/>
        <path d="M46 130 L64 90 L82 130" stroke="#f1f5f9" stroke-width="6"/>
        <rect x="78" y="54" width="14" height="26" fill="#22a6f2"/>
        <ellipse cx="160" cy="112" rx="26" ry="14" fill="#eef2f6" stroke="#22a6f2" stroke-width="3"/>
        <rect x="155" y="64" width="10" height="28" fill="#d93838"/>
        <rect x="128" y="48" width="64" height="9" fill="#f1f5f9"/>
        <rect x="116" y="146" width="88" height="10" fill="#f1f5f9"/>
        <polygon points="228,84 274,116 266,124 220,92" fill="#eef2f6" stroke="#22a6f2" stroke-width="2"/>
        <rect x="218" y="122" width="52" height="10" fill="#22a6f2"/>
      </svg>`;
    }
    if (kind === 'ssb-014') {
      return `<svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="160" cy="154" rx="136" ry="36" fill="#8b795c" fill-opacity="0.25"/>
        <polygon points="40,94 82,66 90,76 48,104" stroke="#f1f5f9" stroke-width="5" fill="#22a6f2" fill-opacity="0.4"/>
        <rect x="132" y="48" width="14" height="80" rx="4" fill="#d93838"/>
        <rect x="174" y="48" width="14" height="80" rx="4" fill="#22a6f2"/>
        <rect x="144" y="80" width="32" height="10" rx="2" fill="#eef2f6"/>
        <rect x="112" y="114" width="24" height="12" fill="#22a6f2"/>
        <rect x="186" y="114" width="24" height="12" fill="#22a6f2"/>
        <rect x="136" y="144" width="48" height="12" fill="#f1f5f9"/>
        <rect x="242" y="56" width="38" height="16" fill="#eef2f6"/>
      </svg>`;
    }
    if (kind === 'ssb-015') {
      return `<svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="160" cy="156" rx="132" ry="32" fill="#8b795c" fill-opacity="0.28"/>
        <rect x="82" y="52" width="12" height="94" fill="#f1f5f9"/>
        <rect x="82" y="52" width="12" height="14" fill="#22a6f2"/>
        <rect x="94" y="90" width="28" height="9" fill="#cbd5e1"/>
        <rect x="224" y="52" width="12" height="94" fill="#f1f5f9"/>
        <rect x="224" y="52" width="12" height="14" fill="#22a6f2"/>
        <rect x="196" y="90" width="28" height="9" fill="#cbd5e1"/>
        <rect x="138" y="82" width="44" height="40" fill="#eef2f6"/>
        <rect x="138" y="82" width="44" height="10" fill="#22a6f2"/>
        <rect x="138" y="132" width="44" height="24" fill="#e2e8f0"/>
      </svg>`;
    }
    if (SSB.PDF && SSB.PDF.PDF_BY_REF && SSB.PDF.PDF_BY_REF[kind]) {
      return SSB.PDF.generatePartSVG(SSB.PDF.PDF_BY_REF[kind]);
    }
    return `<svg viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg"></svg>`;
  }

  SSB.Data = {
    GTO_RULES,
    EQUIPMENT_CATALOG,
    STRUCTURE_LIBRARY,
    DEMO_OBSTACLES,
    getStructure,
    getThumbnailSVG,
  };
})(window.SSB);
