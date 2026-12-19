window.SSB = window.SSB || {};

(function (SSB) {
  const { GTO_RULES, EQUIPMENT_CATALOG, DEMO_OBSTACLES, STRUCTURE_LIBRARY, getStructure, getThumbnailSVG } = SSB.Data;

  const ICONS = {
    shield: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    cube: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>`,
    move: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="5 9 2 12 5 15"/><polyline points="9 5 12 2 15 5"/><polyline points="15 19 12 22 9 19"/><polyline points="19 9 22 12 19 15"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/></svg>`,
    rotate: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><polyline points="21 3 21 8 16 8"/></svg>`,
    eye: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
    spark: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
    trash: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>`,
    down: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="12" y1="3" x2="12" y2="17"/><polyline points="7 12 12 17 17 12"/><line x1="5" y1="21" x2="19" y2="21"/></svg>`,
    arrow: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>`,
    target: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="2" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="22" y2="12"/></svg>`,
    users: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    layers: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`,
    cursor: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 4l7 16 2.5-6.5L20 11 4 4z"/></svg>`,
    pen: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>`,
    eraser: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 20H7L3 16a1 1 0 0 1 0-1.4l9.6-9.6a1 1 0 0 1 1.4 0l6 6a1 1 0 0 1 0 1.4L13 19.4"/></svg>`,
    undo: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>`,
    redo: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13"/></svg>`,
    eyeOff: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`,
    save: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>`,
    reload: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>`,
    search: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
    star: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
    starFill: `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
    book: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
  };

  const FAV_KEY = 'virtual-ssb-ground:favs:v1';
  const RECENT_KEY = 'virtual-ssb-ground:recent:v1';

  function loadStoredArray(key) {
    try {
      const raw = localStorage.getItem(key);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  }
  function saveStoredArray(key, arr) {
    try { localStorage.setItem(key, JSON.stringify(arr)); } catch {}
  }

  const state = {
    page: 'home', // home | library | practice | about | contact
    obstacleId: 'twin-bracket-frame',
    heroPreviewId: 'twin-bracket-frame',
    equipment: [],
    selectedId: null,
    gizmoMode: 'move',
    showRuleZones: false,
    evalResult: { perItem: {}, diagnostics: [], summary: { level: 'neutral', text: 'Place equipment to run GTO rule check' } },
    idSeq: 1,
    heroEngine: null,
    simEngine: null,
    paint2d: null,
    libSearch: '',
    libTaskFilter: 'all', // all | PGT | HGT | Command Task
    libCollection: 'all', // all | recent | favs | new
    favourites: loadStoredArray(FAV_KEY),
    recentlyPractised: loadStoredArray(RECENT_KEY),
  };

  function toggleFavourite(uid) {
    const idx = state.favourites.indexOf(uid);
    if (idx === -1) state.favourites.unshift(uid);
    else state.favourites.splice(idx, 1);
    saveStoredArray(FAV_KEY, state.favourites);
  }

  function recordPractised(idOrModelRef) {
    const st = getStructure(idOrModelRef);
    if (!st) return;
    state.recentlyPractised = [st.id, ...state.recentlyPractised.filter((x) => x !== st.id)].slice(0, 12);
    saveStoredArray(RECENT_KEY, state.recentlyPractised);
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2300);
  }

  function deg(rad) { return Math.round((rad * 180) / Math.PI); }
  function rad(d) { return (d * Math.PI) / 180; }

  function getEquipIconSVG(type) {
    if (type === 'plank') return `<svg width="28" height="14" viewBox="0 0 28 14"><rect x="1" y="3" width="26" height="8" rx="1.5" fill="#c98e52" stroke="#7c4e20" stroke-width="1"/><rect x="1" y="3" width="3" height="8" fill="#f1f5f9" opacity="0.8"/><rect x="24" y="3" width="3" height="8" fill="#f1f5f9" opacity="0.8"/></svg>`;
    if (type === 'plank_short') return `<svg width="24" height="14" viewBox="0 0 24 14"><rect x="2" y="3" width="20" height="8" rx="1.5" fill="#b37940" stroke="#6f4318" stroke-width="1"/></svg>`;
    if (type === 'balli') return `<svg width="28" height="12" viewBox="0 0 28 12"><rect x="1" y="3.5" width="26" height="5" rx="2.5" fill="#a88150" stroke="#5d4020" stroke-width="1"/></svg>`;
    if (type === 'rope') return `<svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="7" fill="none" stroke="#d1b578" stroke-width="3.2" stroke-dasharray="4 1.5"/></svg>`;
    return `<svg width="22" height="18" viewBox="0 0 22 18"><rect x="2" y="3" width="18" height="12" rx="1.5" fill="#5c6f44" stroke="#2c3820" stroke-width="1.2"/><text x="11" y="11" text-anchor="middle" fill="#e8dfc4" font-size="5" font-weight="bold">LOAD</text></svg>`;
  }

  function recomputeRules() {
    if (!state.simEngine) return;
    state.evalResult = SSB.Rules.evaluateEquipment(state.equipment, state.simEngine.ruleZones);
    state.simEngine.setEquipment(state.equipment, state.evalResult);
    updateSimHUD();
  }

  function spawnEquipment(type, worldPos = null) {
    const cat = EQUIPMENT_CATALOG.find((c) => c.id === type);
    if (!cat) return;
    const count = state.equipment.filter((e) => e.type === type).length;
    if (count >= cat.maxQty) {
      showToast(`Maximum ${cat.maxQty} ${cat.name}(s) placed.`);
      return;
    }

    let pos = worldPos ? [worldPos[0], cat.defaultY, worldPos[2]] : null;
    if (!pos) {
      const spread = (count % 3) * 0.32 - 0.32;
      if (state.obstacleId === 'twin-bracket-frame') pos = [0.22 + spread, cat.defaultY, 0.35 + count * 0.14];
      else if (state.obstacleId === 't-post-red-block') pos = [spread * 0.8, cat.defaultY, 0.18 + count * 0.16];
      else pos = [-0.2 + spread, cat.defaultY + 0.15, 0.25 + count * 0.15];
    }

    const item = {
      id: `eq-${state.idSeq++}`,
      type,
      position: pos,
      rotation: [...cat.defaultRot],
      ropeStyle: type === 'rope' ? 'coil' : 'straight',
    };

    if (worldPos && state.simEngine) {
      item.position[1] = SSB.Rules.dropItemToSurface(item, state.simEngine.ruleZones);
    }

    state.equipment.push(item);
    state.selectedId = item.id;
    if (state.simEngine) state.simEngine.setSelected(item.id);
    recomputeRules();
    renderInspectorPanel();
    renderEquipDock();
    showToast(`${cat.name} added — drag arrows or body to place`);
  }

  function loadSuggestedArrangement() {
    const obs = DEMO_OBSTACLES[state.obstacleId];
    if (!obs || !obs.suggestedSolution) return;
    state.equipment = obs.suggestedSolution.map((s) => ({
      ...s,
      id: `eq-${state.idSeq++}`,
      position: [...s.position],
      rotation: [...s.rotation],
    }));
    state.selectedId = state.equipment[0]?.id || null;
    if (state.simEngine) state.simEngine.setSelected(state.selectedId);
    recomputeRules();
    renderInspectorPanel();
    renderEquipDock();
    showToast(`Loaded sample solution for ${obs.shortName}`);
  }

  function clearAllEquipment() {
    state.equipment = [];
    state.selectedId = null;
    if (state.simEngine) state.simEngine.setSelected(null);
    recomputeRules();
    renderInspectorPanel();
    renderEquipDock();
    showToast('Workspace cleared');
  }

  function deleteSelected() {
    if (!state.selectedId) return;
    state.equipment = state.equipment.filter((e) => e.id !== state.selectedId);
    state.selectedId = null;
    if (state.simEngine) state.simEngine.setSelected(null);
    recomputeRules();
    renderInspectorPanel();
    renderEquipDock();
  }

  function dropSelectedToSurface() {
    const item = state.equipment.find((e) => e.id === state.selectedId);
    if (!item || !state.simEngine) return;
    item.position[1] = SSB.Rules.dropItemToSurface(item, state.simEngine.ruleZones);
    recomputeRules();
    renderInspectorPanel();
    showToast('Snapped to highest surface beneath object');
  }

  function resetSelectedItem() {
    const item = state.equipment.find((e) => e.id === state.selectedId);
    if (!item) return;
    const cat = EQUIPMENT_CATALOG.find((c) => c.id === item.type);
    item.position = [0, cat ? cat.defaultY : 0.96, 0.25];
    item.rotation = cat ? [...cat.defaultRot] : [0, 0, 0];
    recomputeRules();
    renderInspectorPanel();
  }

  function switchObstacle(obstacleId, withSample = false) {
    const st = getStructure(obstacleId);
    state.obstacleId = st.modelRef;
    recordPractised(st.id);
    state.equipment = [];
    state.selectedId = null;
    if (state.simEngine) {
      state.simEngine.loadObstacle(state.obstacleId, true);
      state.simEngine.setSelected(null);
    }
    if (state.paint2d) {
      state.paint2d.setObstacle(state.obstacleId);
    }
    if (withSample) loadSuggestedArrangement();
    else recomputeRules();
    renderSimulatorHeader();
    renderDrawToolbar();
    renderEquipDock();
    renderInspectorPanel();
    renderCameraPresets();
  }

  function openSimulator(obstacleId = state.obstacleId, loadSample = false) {
    const st = getStructure(obstacleId);
    state.obstacleId = st.modelRef;
    recordPractised(st.id);
    navigate('practice', loadSample);
  }

  function destroyEngines() {
    if (state.heroEngine) { state.heroEngine.destroy(); state.heroEngine = null; }
    if (state.simEngine) { state.simEngine.destroy(); state.simEngine = null; }
    if (state.paint2d) { state.paint2d.destroy(); state.paint2d = null; }
  }

  function navigate(page, loadSampleOnOpen = false) {
    destroyEngines();
    state.page = page;
    window.scrollTo({ top: 0, behavior: 'instant' });
    updateNavActive();
    renderPage(loadSampleOnOpen);
  }

  function updateNavActive() {
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.nav === state.page);
    });
  }

  function renderNavbar() {
    const nav = document.getElementById('navbar');
    nav.innerHTML = `
      <div class="brand" id="brand-home">
        <div class="brand-mark">${ICONS.shield}</div>
        <div>
          <div class="brand-title">Virtual SSB Ground</div>
          <div class="brand-sub">Interactive 3D GTO Simulator</div>
        </div>
      </div>
      <nav class="nav-links">
        <button class="nav-btn" data-nav="home">Home</button>
        <button class="nav-btn" data-nav="library">Structure Library</button>
        <button class="nav-btn" data-nav="practice">Practice 3D</button>
        <button class="nav-btn" data-nav="about">About</button>
        <button class="nav-btn" data-nav="contact">Contact</button>
      </nav>
      <div style="display:flex;align-items:center;gap:8px">
        <button class="nav-cta" id="nav-launch-btn">
          ${ICONS.cube}
          Launch 3D
        </button>
        <button class="mobile-menu-btn" id="mobile-menu-btn" aria-label="Menu">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
        </button>
      </div>
    `;

    let drawer = document.getElementById('mobile-drawer');
    if (!drawer) {
      drawer = document.createElement('div');
      drawer.id = 'mobile-drawer';
      drawer.className = 'mobile-drawer';
      nav.insertAdjacentElement('afterend', drawer);
    }
    drawer.innerHTML = `
      <button class="nav-btn" data-nav="home">Home</button>
      <button class="nav-btn" data-nav="library">Structure Library (85)</button>
      <button class="nav-btn" data-nav="practice">Practice 3D Simulator</button>
      <button class="nav-btn" data-nav="about">About</button>
      <button class="nav-btn" data-nav="contact">Contact</button>
    `;

    const closeDrawer = () => drawer.classList.remove('open');
    nav.querySelector('#brand-home').addEventListener('click', () => { closeDrawer(); navigate('home'); });
    nav.querySelector('#nav-launch-btn').addEventListener('click', () => { closeDrawer(); openSimulator(state.obstacleId); });
    nav.querySelector('#mobile-menu-btn').addEventListener('click', () => drawer.classList.toggle('open'));

    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        closeDrawer();
        navigate(btn.dataset.nav);
      });
    });
    updateNavActive();
  }

  function renderHome() {
    const main = document.getElementById('app-main');
    const d1 = DEMO_OBSTACLES['twin-bracket-frame'];
    const d2 = DEMO_OBSTACLES['t-post-red-block'];
    const dc = DEMO_OBSTACLES['combined-ground'];

    main.innerHTML = `
      <section class="hero-section tactical-grid-bg">
        <div class="container hero-grid">
          <div>
            <div class="hero-kicker"><span class="pulse-dot"></span> Interactive 3D Demo Live — Both Uploaded Obstacles</div>
            <h1 class="hero-title">Master SSB GTO Tasks in <span>Real-Time 3D</span></h1>
            <p class="hero-desc">
              Explore authentic PGT, HGT, and Command Task obstacle structures from your home. Drag Wooden Planks, Ballis, Rope & Load directly onto 3D structures with live White / Blue / Red GTO rule-violation checking.
            </p>
            <div class="hero-actions">
              <button class="btn-primary" id="hero-open-sim">${ICONS.cube} Open 3D Simulator</button>
              <button class="btn-secondary" id="hero-open-both">${ICONS.layers} View Both Together</button>
            </div>
            <div class="hero-stats">
              <div><div class="stat-val">2 Live</div><div class="stat-label">Photo-Matched 3D Demos</div></div>
              <div><div class="stat-val">360°</div><div class="stat-label">Orbit, Zoom &amp; Pan</div></div>
              <div><div class="stat-val">Real-Time</div><div class="stat-label">GTO Rule Checker</div></div>
            </div>
          </div>

          <div class="hero-viewer-card">
            <canvas id="hero-canvas"></canvas>
            <div class="hero-viewer-overlay-top">
              <span class="glass-pill"><span class="pulse-dot"></span> Live WebGL 3D Preview</span>
              <span class="glass-pill">Drag to Rotate • Scroll to Zoom</span>
            </div>
            <div class="hero-viewer-overlay-bottom">
              <div class="preview-switcher">
                <button class="preview-switch-btn active" data-preview="twin-bracket-frame">Photo #1: Frame</button>
                <button class="preview-switch-btn" data-preview="t-post-red-block">Photo #2: T-Post</button>
                <button class="preview-switch-btn" data-preview="combined-ground">Both</button>
              </div>
              <button class="nav-cta" id="hero-enter-current">Practice This ${ICONS.arrow}</button>
            </div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="section-header">
            <div>
              <div class="section-kicker">Featured Screenshot Demos</div>
              <h2 class="section-title">Your Two Uploaded Obstacles — Built in 3D</h2>
              <p class="section-sub">Reconstructed directly from your screenshots with realistic proportions, hollow tubes, color zones, shadows, and interactive equipment placement.</p>
            </div>
            <button class="btn-secondary" id="home-open-combined">Open Combined Ground ${ICONS.arrow}</button>
          </div>

          <div class="demo-showcase-grid">
            <article class="demo-card">
              <div class="demo-card-thumb">${getThumbnailSVG(d1.id)}</div>
              <div class="demo-card-body">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                  <span class="badge badge-live"><span class="pulse-dot"></span> Live 3D Demo #1</span>
                  <span class="badge badge-brass">${d1.sourceLabel}</span>
                </div>
                <h3 class="demo-card-title">${d1.name}</h3>
                <p class="demo-card-text">Faithful recreation of the white square-tube hollow steel frame with drilled bolt holes, twin right-side inverted-L cantilever brackets, open-topped front-right Balli socket sleeve, concrete corner footing & rear blue pad.</p>
                <div class="demo-card-meta">
                  <span class="badge badge-muted">Hollow Balli Socket</span>
                  <span class="badge badge-muted">Dual L-Brackets</span>
                  <span class="badge badge-muted">Sandy Pit Ground</span>
                </div>
                <div style="display:flex;gap:10px;margin-top:8px">
                  <button class="btn-primary" style="flex:1;padding:10px 14px;font-size:0.8rem" data-launch="twin-bracket-frame">${ICONS.cube} Launch 3D Demo</button>
                  <button class="btn-secondary" style="padding:10px 14px;font-size:0.78rem" data-launch-sol="twin-bracket-frame">${ICONS.spark} With Sample</button>
                </div>
              </div>
            </article>

            <article class="demo-card">
              <div class="demo-card-thumb">${getThumbnailSVG(d2.id)}</div>
              <div class="demo-card-body">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                  <span class="badge badge-live"><span class="pulse-dot"></span> Live 3D Demo #2</span>
                  <span class="badge badge-brass">${d2.sourceLabel}</span>
                </div>
                <h3 class="demo-card-title">${d2.name}</h3>
                <p class="demo-card-text">Exact concrete slab divided into Cyan-Blue front end (with black L-anchor bar), White central zone & Blue rear strip, White-and-Red Out-of-Bounds block, tall White vertical post with Blue hollow T-bar, and low White L-pipe arm.</p>
                <div class="demo-card-meta">
                  <span class="badge badge-blue">Blue T-Bar</span>
                  <span class="badge badge-red">Red OOB Face</span>
                  <span class="badge badge-muted">Low White L-Arm</span>
                </div>
                <div style="display:flex;gap:10px;margin-top:8px">
                  <button class="btn-primary" style="flex:1;padding:10px 14px;font-size:0.8rem" data-launch="t-post-red-block">${ICONS.cube} Launch 3D Demo</button>
                  <button class="btn-secondary" style="padding:10px 14px;font-size:0.78rem" data-launch-sol="t-post-red-block">${ICONS.spark} With Sample</button>
                </div>
              </div>
            </article>
          </div>

          <div class="rule-strip">
            ${GTO_RULES.map((r) => `
              <div class="rule-chip">
                <div class="rule-swatch" style="background:${r.color}"></div>
                <div>
                  <strong>${r.name} <span style="font-size:0.62rem;color:var(--brass);margin-left:4px">${r.tag}</span></strong>
                  <span>${r.desc}</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </section>

      <section class="section" style="border-top:1px solid var(--border);background:#0f1411">
        <div class="container">
          <div class="section-header">
            <div>
              <div class="section-kicker">Unified Structure Library</div>
              <h2 class="section-title">${STRUCTURE_LIBRARY.length} Sequential Structures (SSB-001 to SSB-${String(STRUCTURE_LIBRARY.length).padStart(3, '0')})</h2>
              <p class="section-sub">All PGT, HGT, and Command Task obstacles organized together in one searchable library with PDF source references, favourites, and instant 3D simulation.</p>
            </div>
            <button class="btn-primary" data-goto="library">${ICONS.layers} Browse Full Library ${ICONS.arrow}</button>
          </div>
          <div class="task-grid">
            ${STRUCTURE_LIBRARY.slice(3, 6).map((st) => `
              <div class="task-card" data-launch="${st.id}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                  <span class="badge badge-brass">${st.id}</span>
                  <span class="badge badge-muted">${st.taskType}</span>
                </div>
                <h3>${st.name}</h3>
                <p>${st.instructions}</p>
                <span class="task-link">Open in 3D Simulator ${ICONS.arrow}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </section>
    `;

    // Wire actions
    main.querySelector('#hero-open-sim').addEventListener('click', () => openSimulator(state.heroPreviewId, false));
    main.querySelector('#hero-open-both').addEventListener('click', () => openSimulator('combined-ground', true));
    main.querySelector('#hero-enter-current').addEventListener('click', () => openSimulator(state.heroPreviewId, true));
    main.querySelector('#home-open-combined').addEventListener('click', () => openSimulator('combined-ground', true));
    main.querySelectorAll('[data-launch]').forEach((b) => b.addEventListener('click', () => openSimulator(b.dataset.launch, false)));
    main.querySelectorAll('[data-launch-sol]').forEach((b) => b.addEventListener('click', () => openSimulator(b.dataset.launchSol, true)));
    main.querySelectorAll('[data-goto]').forEach((c) => c.addEventListener('click', () => navigate(c.dataset.goto)));

    // Live Hero 3D Preview Engine
    const heroCanvas = main.querySelector('#hero-canvas');
    state.heroEngine = new SSB.Engine(heroCanvas, {
      obstacleId: state.heroPreviewId,
      interactive: false,
      autoRotate: true,
    });
    if (state.heroEngine.failed) {
      heroCanvas.parentElement.innerHTML = `<div style="padding:30px;text-align:center;color:var(--text-muted)">WebGL is not enabled in this browser.</div>`;
    }

    main.querySelectorAll('[data-preview]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.heroPreviewId = btn.dataset.preview;
        main.querySelectorAll('[data-preview]').forEach((x) => x.classList.toggle('active', x === btn));
        if (state.heroEngine) {
          state.heroEngine.loadObstacle(state.heroPreviewId, true);
          state.heroEngine.autoRotate = true;
          if (state.heroPreviewId === 'combined-ground') {
            state.heroEngine.setEquipment(dc.suggestedSolution, SSB.Rules.evaluateEquipment(dc.suggestedSolution, state.heroEngine.ruleZones));
          } else {
            state.heroEngine.setEquipment([], { perItem: {}, diagnostics: [], summary: { level: 'neutral', text: '' } });
          }
        }
      });
    });
  }

  function openStructureModal(st) {
    const existing = document.getElementById('struct-modal');
    if (existing) existing.remove();
    const wrap = document.createElement('div');
    wrap.id = 'struct-modal';
    wrap.className = 'modal-backdrop';
    wrap.innerHTML = `
      <div class="modal-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:14px">
          <div>
            <div style="display:flex;gap:8px;align-items:center;margin-bottom:6px;flex-wrap:wrap">
              <span class="badge badge-brass">${st.id}</span>
              <span class="badge badge-blue">${st.taskType}</span>
              <span class="badge badge-muted">${st.pdfSource}</span>
            </div>
            <h2 class="font-display" style="font-size:1.35rem">${st.name}</h2>
          </div>
          <button class="tool-btn" id="modal-close">✕</button>
        </div>
        <div class="demo-card-thumb" style="height:175px;border-radius:10px;border:1px solid var(--border);margin-bottom:14px">
          ${getThumbnailSVG(st.id)}
        </div>
        <div style="margin-bottom:14px">
          <div class="side-heading">Task Instructions</div>
          <p style="font-size:0.86rem;color:var(--text-muted);line-height:1.58">${st.instructions}</p>
        </div>
        <div style="margin-bottom:18px">
          <div class="side-heading">GTO Rules &amp; Zones</div>
          <ul class="tip-list" style="gap:7px">
            ${st.rules.map((r) => `<li style="font-size:0.82rem">${r}</li>`).join('')}
          </ul>
        </div>
        <div style="display:flex;gap:10px">
          <button class="btn-primary" id="modal-launch" style="flex:1">${ICONS.cube} Open in 3D Simulator</button>
          <button class="btn-secondary" id="modal-close-2">Close</button>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);
    const close = () => wrap.remove();
    wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
    wrap.querySelector('#modal-close').addEventListener('click', close);
    wrap.querySelector('#modal-close-2').addEventListener('click', close);
    wrap.querySelector('#modal-launch').addEventListener('click', () => {
      close();
      openSimulator(st.id, false);
    });
  }

  function renderLibrary() {
    const main = document.getElementById('app-main');
    const q = state.libSearch.trim().toLowerCase();

    const filtered = STRUCTURE_LIBRARY.filter((st) => {
      if (state.libTaskFilter !== 'all' && st.taskType !== state.libTaskFilter) return false;
      if (state.libCollection === 'favs' && !state.favourites.includes(st.id)) return false;
      if (state.libCollection === 'recent' && !state.recentlyPractised.includes(st.id)) return false;
      if (state.libCollection === 'new' && !st.recentlyAdded) return false;
      if (q) {
        const hay = `${st.id} ${st.name} ${st.taskType} ${st.pdfSource} ${st.instructions}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (state.libCollection === 'recent') {
      filtered.sort((a, b) => state.recentlyPractised.indexOf(a.id) - state.recentlyPractised.indexOf(b.id));
    }

    main.innerHTML = `
      <section class="section">
        <div class="container">
          <div class="section-header">
            <div>
              <div class="section-kicker">Unified SSB Structure Library</div>
              <h1 class="section-title">All GTO Obstacle Structures (${STRUCTURE_LIBRARY.length})</h1>
              <p class="section-sub">One continuous library numbered sequentially from SSB-001 to SSB-${String(STRUCTURE_LIBRARY.length).padStart(3, '0')}. Search by ID, filter by task type, or open any structure in 3D.</p>
            </div>
            <button class="btn-primary" id="lib-open-demo">${ICONS.cube} Open Active 3D Simulator</button>
          </div>

          <div class="lib-toolbar">
            <div class="lib-search-row">
              <div class="lib-search-box">
                ${ICONS.search}
                <input type="text" id="lib-search-input" class="lib-search-input" placeholder="Search by Structure ID (e.g. SSB-004), name, or PDF source..." value="${state.libSearch}" />
              </div>
              <div class="lib-pill-group">
                <button class="filter-pill ${state.libCollection === 'all' ? 'active' : ''}" data-col="all">All (${STRUCTURE_LIBRARY.length})</button>
                <button class="filter-pill ${state.libCollection === 'recent' ? 'active' : ''}" data-col="recent">Recently Practised (${state.recentlyPractised.length})</button>
                <button class="filter-pill ${state.libCollection === 'favs' ? 'active' : ''}" data-col="favs">Favourites (${state.favourites.length})</button>
                <button class="filter-pill ${state.libCollection === 'new' ? 'active' : ''}" data-col="new">Recently Added (${STRUCTURE_LIBRARY.filter((s) => s.recentlyAdded).length})</button>
              </div>
            </div>
            <div class="lib-filters-row">
              <div class="lib-pill-group">
                <span style="font-size:0.74rem;color:var(--text-dim);margin-right:4px">Task Type:</span>
                ${['all', 'PGT', 'HGT', 'Command Task'].map((t) => `
                  <button class="filter-pill ${state.libTaskFilter === t ? 'active' : ''}" data-task="${t}">${t === 'all' ? 'All Types' : t}</button>
                `).join('')}
              </div>
              <div style="font-size:0.76rem;color:var(--text-dim);font-family:var(--font-mono)">
                Showing ${filtered.length} of ${STRUCTURE_LIBRARY.length} structures
              </div>
            </div>
          </div>

          ${filtered.length === 0 ? `
            <div class="info-card" style="text-align:center;padding:42px 20px">
              <p style="color:var(--text-muted);margin-bottom:12px">No structures match your current search or filter.</p>
              <button class="btn-secondary" id="lib-reset-filters">Reset Filters</button>
            </div>
          ` : `
            <div class="library-grid">
              ${filtered.map((st) => {
                const isFav = state.favourites.includes(st.id);
                const taskBadgeClass = st.taskType === 'PGT' ? 'badge-blue' : st.taskType === 'HGT' ? 'badge-live' : 'badge-brass';
                return `
                  <article class="demo-card">
                    <div class="demo-card-thumb" style="height:185px">
                      ${getThumbnailSVG(st.id)}
                      <div style="position:absolute;top:10px;left:10px;display:flex;gap:6px;align-items:center">
                        <span class="badge badge-brass" style="background:rgba(11,15,12,0.86)">${st.id}</span>
                        ${st.recentlyAdded ? `<span class="badge badge-live" style="background:rgba(16,42,27,0.88)">NEW</span>` : ''}
                      </div>
                      <button class="lib-fav-btn ${isFav ? 'active' : ''}" data-fav="${st.id}" title="${isFav ? 'Remove from Favourites' : 'Add to Favourites'}" style="position:absolute;top:10px;right:10px">
                        ${isFav ? ICONS.starFill : ICONS.star}
                      </button>
                    </div>
                    <div class="demo-card-body">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
                        <span class="badge ${taskBadgeClass}">${st.taskType}</span>
                        <span class="badge badge-muted">${st.pdfSource}</span>
                      </div>
                      <h3 class="demo-card-title" style="font-size:1.08rem">${st.name}</h3>
                      <p class="demo-card-text" style="font-size:0.81rem">${st.instructions}</p>
                      <div style="display:flex;gap:8px;margin-top:8px">
                        <button class="btn-primary" style="flex:1;padding:9px 12px;font-size:0.77rem" data-launch="${st.id}">${ICONS.cube} Open 3D</button>
                        <button class="btn-secondary" style="padding:9px 12px;font-size:0.76rem" data-info="${st.id}">${ICONS.book} Rules</button>
                      </div>
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          `}
        </div>
      </section>
    `;

    main.querySelector('#lib-open-demo').addEventListener('click', () => openSimulator(state.obstacleId));
    const searchEl = main.querySelector('#lib-search-input');
    searchEl.addEventListener('input', () => {
      state.libSearch = searchEl.value;
      const pos = searchEl.selectionStart;
      renderLibrary();
      const next = document.getElementById('lib-search-input');
      if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    });
    main.querySelectorAll('[data-col]').forEach((b) => b.addEventListener('click', () => {
      state.libCollection = b.dataset.col;
      renderLibrary();
    }));
    main.querySelectorAll('[data-task]').forEach((b) => b.addEventListener('click', () => {
      state.libTaskFilter = b.dataset.task;
      renderLibrary();
    }));
    main.querySelector('#lib-reset-filters')?.addEventListener('click', () => {
      state.libSearch = '';
      state.libCollection = 'all';
      state.libTaskFilter = 'all';
      renderLibrary();
    });
    main.querySelectorAll('[data-fav]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleFavourite(b.dataset.fav);
      renderLibrary();
    }));
    main.querySelectorAll('[data-launch]').forEach((b) => b.addEventListener('click', () => openSimulator(b.dataset.launch, false)));
    main.querySelectorAll('[data-info]').forEach((b) => b.addEventListener('click', () => openStructureModal(getStructure(b.dataset.info))));
  }

  function renderAbout() {
    document.getElementById('app-main').innerHTML = `
      <section class="section">
        <div class="container">
          <div class="section-header">
            <div>
              <div class="section-kicker">About The Platform</div>
              <h1 class="section-title">Virtual SSB Ground</h1>
              <p class="section-sub">A hands-on 3D GTO task planning simulator designed to help SSB aspirants visualize obstacles, rules, and equipment mechanics anywhere.</p>
            </div>
          </div>
          <div class="two-col">
            <div class="info-card">
              <h3 class="font-display" style="margin-bottom:10px;color:var(--brass-bright)">Built for Spatial GTO Mastery</h3>
              <p style="color:var(--text-muted);font-size:0.9rem;line-height:1.65;margin-bottom:12px">
                On the real SSB ground, candidates have only seconds to assess colour rules, beam heights, hook directions, fulcrum leverage, and safe paths for the group load. Virtual SSB Ground turns those exact obstacles into rotatable, interactive 3D workspaces.
              </p>
              <p style="color:var(--text-muted);font-size:0.9rem;line-height:1.65">
                This initial demo reconstructs both uploaded obstacle screenshots with dedicated collision zones, live rule diagnostics, hollow sockets, open-mouth pipes, and draggable Wooden Planks, Ballis, Rope &amp; Load.
              </p>
            </div>
            <div class="info-card">
              <h3 class="font-display" style="margin-bottom:12px;color:var(--brass-bright)">Key Capabilities</h3>
              <ul class="tip-list" style="gap:10px">
                <li style="font-size:0.86rem">Real-time WebGL 3D rendering with soft PCF shadows &amp; procedural wood, concrete, sand, and grass textures.</li>
                <li style="font-size:0.86rem">360° orbit camera, smooth preset views (including Screenshot Angle!), zoom, and pan.</li>
                <li style="font-size:0.86rem">Drag-and-drop helping material placement with 3D Move/Rotate gizmo arrows &amp; surface snapping.</li>
                <li style="font-size:0.86rem">Live White / Blue / Red GTO rule-violation detector + Balli socket engagement detection.</li>
                <li style="font-size:0.86rem">Runs 100% locally in your browser with zero external server required.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderContact() {
    const main = document.getElementById('app-main');
    main.innerHTML = `
      <section class="section">
        <div class="container">
          <div class="section-header">
            <div>
              <div class="section-kicker">Feedback &amp; More Obstacles</div>
              <h1 class="section-title">Submit Obstacle Photos or Suggestions</h1>
              <p class="section-sub">Want more PGT, HGT, or Command Task structures added to the 3D simulator? Share your notes below.</p>
            </div>
          </div>
          <div class="two-col">
            <form class="info-card" id="contact-form">
              <div class="form-field">
                <label>Your Name</label>
                <input type="text" required placeholder="e.g., Cadet Aarav Sharma" />
              </div>
              <div class="form-field">
                <label>Email</label>
                <input type="email" required placeholder="you@example.com" />
              </div>
              <div class="form-field">
                <label>Obstacle Type</label>
                <select>
                  <option>PGT (Progressive Group Task)</option>
                  <option>HGT (Half Group Task)</option>
                  <option>Command Task</option>
                  <option>Feature Request</option>
                </select>
              </div>
              <div class="form-field">
                <label>Details</label>
                <textarea rows="4" required placeholder="Describe the obstacle structure or feedback..."></textarea>
              </div>
              <button type="submit" class="btn-primary" style="width:100%">Send Message</button>
              <div id="contact-confirm" class="diag-box diag-ok hidden" style="margin-top:12px">Message saved locally! Thanks for helping improve Virtual SSB Ground.</div>
            </form>
            <div class="info-card">
              <h3 class="font-display" style="margin-bottom:10px;color:var(--brass-bright)">Next Structures Roadmap</h3>
              <ul class="tip-list" style="gap:10px">
                <li style="font-size:0.86rem">Double Parallel Drum &amp; Fulcrum Gate</li>
                <li style="font-size:0.86rem">Cantilever Hook Tower &amp; Overhead Ring</li>
                <li style="font-size:0.86rem">Custom User-Built Obstacle Sandbox Mode</li>
                <li style="font-size:0.86rem">Shareable Solution Snapshots &amp; Timer Drills</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    `;
    main.querySelector('#contact-form').addEventListener('submit', (e) => {
      e.preventDefault();
      main.querySelector('#contact-confirm').classList.remove('hidden');
      showToast('Feedback received (demo mode)');
      e.target.reset();
    });
  }

  // --- FULL 3D SIMULATOR PAGE ---
  function renderSimulatorPage(loadSampleOnOpen = false) {
    const main = document.getElementById('app-main');
    main.innerHTML = `
      <div class="sim-shell">
        <div class="sim-topbar" id="sim-topbar"></div>
        <div class="sim-body">
          <aside class="sim-sidebar sim-sidebar-left" id="sim-left"></aside>
          <div class="sim-viewport" id="sim-viewport">
            <div class="draw-toolbar" id="draw-toolbar"></div>
            <div class="sim-canvas-wrap">
              <canvas id="sim-canvas"></canvas>
              <canvas id="paint-canvas"></canvas>
              <div class="viewport-hud-top">
                <div class="mode-pill-group">
                  <button class="mode-btn active" id="mode-move">${ICONS.move} Move (W)</button>
                  <button class="mode-btn" id="mode-rotate">${ICONS.rotate} Rotate (E)</button>
                </div>
                <div id="status-banner" class="status-banner status-neutral">Place equipment to run GTO rule check</div>
              </div>
              <div id="draw-mode-badge" class="draw-mode-badge hidden"></div>
              <div class="viewport-hud-bottom">
                <div class="cam-presets" id="cam-presets"></div>
                <div class="hint-bar" id="sim-hint-bar">
                  Left-drag: Orbit • Scroll: Zoom • Right/Shift-drag: Pan • <kbd>D</kbd> Draw • <kbd>X</kbd> Erase • <kbd>W</kbd>/<kbd>E</kbd> Move/Rot
                </div>
              </div>
            </div>
          </div>
          <aside class="sim-sidebar sim-sidebar-right" id="sim-right"></aside>
        </div>
      </div>
    `;

    const canvas = document.getElementById('sim-canvas');
    state.simEngine = new SSB.Engine(canvas, {
      obstacleId: state.obstacleId,
      interactive: true,
      autoRotate: false,
      onSelect: (id) => {
        state.selectedId = id;
        renderInspectorPanel();
      },
      onTransform: (id, patch) => {
        const item = state.equipment.find((e) => e.id === id);
        if (!item) return;
        if (patch.position) item.position = patch.position;
        if (patch.rotation) item.rotation = patch.rotation;
        recomputeRules();
        syncSlidersOnly();
      },
      onRender: () => {
        if (state.paint2d) state.paint2d.redraw();
      },
    });

    if (state.simEngine.failed) {
      document.getElementById('sim-viewport').innerHTML = `<div style="padding:40px;text-align:center;color:var(--text-muted)">WebGL could not initialize in this browser.</div>`;
      return;
    }

    state.simEngine.setGizmoMode(state.gizmoMode);
    state.simEngine.setShowRuleZones(state.showRuleZones);

    const paintCanvas = document.getElementById('paint-canvas');
    state.paint2d = new SSB.Paint2D(paintCanvas, {
      obstacleId: state.obstacleId,
      raycastPoint: (cx, cy, anchor) => state.simEngine?.raycastWorldPoint(cx, cy, anchor),
      projectPoint: (wp) => state.simEngine?.projectWorldPoint(wp),
      onChange: () => renderDrawToolbar(),
    });

    // Wire mode toggle buttons
    const setMode = (mode) => {
      state.gizmoMode = mode;
      state.simEngine?.setGizmoMode(mode);
      document.getElementById('mode-move')?.classList.toggle('active', mode === 'move');
      document.getElementById('mode-rotate')?.classList.toggle('active', mode === 'rotate');
    };
    document.getElementById('mode-move').addEventListener('click', () => setMode('move'));
    document.getElementById('mode-rotate').addEventListener('click', () => setMode('rotate'));

    // Drag & Drop receiver straight from Equipment Panel onto 3D canvas!
    const vp = document.getElementById('sim-viewport');
    vp.addEventListener('dragover', (e) => {
      e.preventDefault();
      vp.classList.add('drag-over');
    });
    vp.addEventListener('dragleave', () => vp.classList.remove('drag-over'));
    vp.addEventListener('drop', (e) => {
      e.preventDefault();
      vp.classList.remove('drag-over');
      const eqType = e.dataTransfer.getData('text/ssb-equip');
      if (eqType && state.simEngine) {
        const pt = state.simEngine.screenToGroundPoint(e.clientX, e.clientY, 0.85);
        spawnEquipment(eqType, pt);
      }
    });

    renderSimulatorHeader();
    renderDrawToolbar();
    renderEquipDock();
    renderCameraPresets();
    if (loadSampleOnOpen) loadSuggestedArrangement();
    else {
      state.equipment = [];
      state.selectedId = null;
      recomputeRules();
      renderInspectorPanel();
    }
  }

  function setDrawTool(tool) {
    if (!state.paint2d) return;
    state.paint2d.setTool(tool);
    if (tool === 'pen') showToast('Draw Mode — drag freely to paint (switch to Camera Mode to rotate)');
    else if (tool === 'eraser') showToast('Eraser active — drag over strokes to erase');
    else showToast('Camera Mode — drag to rotate, scroll/pinch to zoom');
  }

  function updateDrawBadge() {
    const badge = document.getElementById('draw-mode-badge');
    const hint = document.getElementById('sim-hint-bar');
    if (!badge || !state.paint2d) return;
    const tool = state.paint2d.tool;
    if (tool === 'pen') {
      const preset = SSB.DRAW_PRESETS.find((p) => p.color.toLowerCase() === state.paint2d.color.toLowerCase());
      badge.className = 'draw-mode-badge';
      badge.innerHTML = `<span style="width:8px;height:8px;border-radius:99px;background:${state.paint2d.color};display:inline-block"></span> DRAW MODE: ${preset ? preset.label.toUpperCase() : state.paint2d.color.toUpperCase()}`;
      if (hint) hint.innerHTML = `Hold &amp; drag to paint freely • <kbd>Ctrl+Z</kbd> Undo • <kbd>V</kbd> Camera Mode`;
    } else if (tool === 'eraser') {
      badge.className = 'draw-mode-badge erase';
      badge.innerHTML = `${ICONS.eraser} ERASER MODE • Drag to erase paint`;
      if (hint) hint.innerHTML = `Hold &amp; drag to erase • <kbd>Ctrl+Z</kbd> Undo • <kbd>V</kbd> Camera Mode`;
    } else {
      badge.className = 'draw-mode-badge hidden';
      if (hint) hint.innerHTML = `Left-drag: Orbit • Scroll: Zoom • Right/Shift-drag: Pan • <kbd>D</kbd> Paint • <kbd>X</kbd> Erase • <kbd>W</kbd>/<kbd>E</kbd> Move/Rot`;
    }
  }

  function renderDrawToolbar() {
    const tb = document.getElementById('draw-toolbar');
    const p2d = state.paint2d;
    if (!tb || !p2d) return;
    const count = p2d.getCount();
    const visible = p2d.isVisible();
    const canUndo = p2d.canUndo();
    const canRedo = p2d.canRedo();
    const hasSaved = p2d.hasSaved();
    const previewPx = Math.max(4, Math.min(22, p2d.size));

    tb.innerHTML = `
      <div class="draw-group">
        <button class="draw-btn ${p2d.tool === 'orbit' ? 'active' : ''}" id="dt-orbit" title="Camera Mode: Orbit, Zoom & Move Gear (V)">${ICONS.cursor} Camera</button>
        <button class="draw-btn ${p2d.tool === 'pen' ? 'active' : ''}" id="dt-pen" title="Draw Mode: Freehand Pen (D)">${ICONS.pen} Pen</button>
        <button class="draw-btn ${p2d.tool === 'eraser' ? 'active-erase' : ''}" id="dt-eraser" title="Eraser (X)">${ICONS.eraser} Eraser</button>
      </div>
      <div class="draw-sep"></div>
      <div class="draw-swatches" title="Quick Colours">
        ${SSB.DRAW_PRESETS.map((p) => `
          <button
            class="draw-swatch ${p2d.color.toLowerCase() === p.color.toLowerCase() ? 'active' : ''}"
            data-draw-color="${p.color}"
            style="background:${p.color}"
            title="${p.label} (${p.color})"
          ></button>
        `).join('')}
      </div>
      <label class="draw-color-picker-wrap" title="Pick any custom colour">
        <input type="color" id="dt-color-picker" class="draw-color-input" value="${p2d.color}" />
        <span id="dt-color-hex">${p2d.color.toUpperCase()}</span>
      </label>
      <div class="draw-size-wrap" title="Brush Thickness">
        <span id="dt-size-dot" class="draw-size-preview" style="width:${previewPx}px;height:${previewPx}px;background:${p2d.color}"></span>
        <input type="range" id="dt-size" class="draw-size-slider" min="2" max="28" step="1" value="${p2d.size}" />
      </div>
      <div class="draw-sep"></div>
      <div class="draw-group">
        <button class="draw-btn" id="dt-undo" ${canUndo ? '' : 'disabled'} title="Undo (Ctrl+Z)">${ICONS.undo}</button>
        <button class="draw-btn" id="dt-redo" ${canRedo ? '' : 'disabled'} title="Redo (Ctrl+Y)">${ICONS.redo}</button>
        <button class="draw-btn" id="dt-clear" ${count === 0 ? 'disabled' : ''} title="Clear All Drawings">${ICONS.trash} Clear All</button>
        <button class="draw-btn ${visible ? '' : 'active'}" id="dt-vis" title="Hide / Show Drawings (H)">
          ${visible ? ICONS.eye : ICONS.eyeOff} ${visible ? 'Hide' : 'Show'} <span class="draw-count-pill">${count}</span>
        </button>
      </div>
      <div class="draw-sep"></div>
      <div class="draw-group">
        <button class="draw-btn" id="dt-save" title="Save drawings for this structure">${ICONS.save} Save</button>
        <button class="draw-btn" id="dt-reload" ${hasSaved ? '' : 'disabled'} title="Reload saved drawings">${ICONS.reload} Reload</button>
      </div>
    `;

    tb.querySelector('#dt-orbit').addEventListener('click', () => setDrawTool('orbit'));
    tb.querySelector('#dt-pen').addEventListener('click', () => setDrawTool('pen'));
    tb.querySelector('#dt-eraser').addEventListener('click', () => setDrawTool('eraser'));

    tb.querySelectorAll('[data-draw-color]').forEach((sw) => {
      sw.addEventListener('click', () => {
        p2d.setColor(sw.dataset.drawColor);
        if (p2d.tool !== 'pen') p2d.setTool('pen');
        else renderDrawToolbar();
      });
    });

    const picker = tb.querySelector('#dt-color-picker');
    picker.addEventListener('input', () => {
      p2d.setColor(picker.value);
      tb.querySelector('#dt-color-hex').textContent = picker.value.toUpperCase();
      tb.querySelector('#dt-size-dot').style.background = picker.value;
      tb.querySelectorAll('[data-draw-color]').forEach((el) => {
        el.classList.toggle('active', el.dataset.drawColor.toLowerCase() === picker.value.toLowerCase());
      });
      updateDrawBadge();
    });
    picker.addEventListener('change', () => {
      if (p2d.tool !== 'pen') setDrawTool('pen');
    });

    const sizeEl = tb.querySelector('#dt-size');
    sizeEl.addEventListener('input', () => {
      p2d.setSize(sizeEl.value);
      const px = Math.max(4, Math.min(22, p2d.size));
      const dot = tb.querySelector('#dt-size-dot');
      if (dot) { dot.style.width = `${px}px`; dot.style.height = `${px}px`; }
    });

    tb.querySelector('#dt-undo').addEventListener('click', () => {
      if (p2d.undo()) showToast('Undid last stroke');
    });
    tb.querySelector('#dt-redo').addEventListener('click', () => {
      if (p2d.redo()) showToast('Redid stroke');
    });
    tb.querySelector('#dt-clear').addEventListener('click', () => {
      if (p2d.clear()) showToast('Cleared drawings (Ctrl+Z to undo)');
    });
    tb.querySelector('#dt-vis').addEventListener('click', () => {
      const vis = p2d.toggleVisible();
      showToast(vis ? 'Showing drawings' : 'Drawings hidden (preserved)');
    });
    tb.querySelector('#dt-save').addEventListener('click', () => {
      const res = p2d.saveToStorage();
      renderDrawToolbar();
      showToast(res.ok ? `Saved ${res.count} stroke(s)` : 'Could not save drawings');
    });
    tb.querySelector('#dt-reload').addEventListener('click', () => {
      const res = p2d.reloadFromStorage();
      showToast(res.ok ? `Reloaded ${res.count} saved stroke(s)` : 'No saved drawings found');
    });

    updateDrawBadge();
  }

  function renderSimulatorHeader() {
    const bar = document.getElementById('sim-topbar');
    if (!bar) return;
    const cur = getStructure(state.obstacleId);
    const hasSample = cur.suggestedSolution && cur.suggestedSolution.length > 0;
    const isFav = state.favourites.includes(cur.id);

    bar.innerHTML = `
      <div class="obstacle-tabs">
        <button class="tool-btn" id="btn-back-library">${ICONS.layers} Library</button>
        <select id="sim-obs-select" class="sim-obs-select" title="Switch Structure">
          ${STRUCTURE_LIBRARY.map((s) => `
            <option value="${s.modelRef}" ${s.modelRef === state.obstacleId ? 'selected' : ''}>
              ${s.id} — ${s.name} (${s.taskType})
            </option>
          `).join('')}
        </select>
        <button class="lib-fav-btn ${isFav ? 'active' : ''}" id="btn-sim-fav" title="${isFav ? 'Remove Favourite' : 'Add to Favourites'}">
          ${isFav ? ICONS.starFill : ICONS.star}
        </button>
        <span class="badge badge-muted">${cur.pdfSource}</span>
      </div>
      <div class="sim-actions">
        <button class="tool-btn ${state.showRuleZones ? 'active' : ''}" id="btn-toggle-zones">${ICONS.eye} Rule Zones</button>
        ${hasSample ? `<button class="tool-btn accent" id="btn-load-sample">${ICONS.spark} Load Sample Solution</button>` : ''}
        <button class="tool-btn danger" id="btn-clear-all">${ICONS.trash} Clear Gear</button>
      </div>
    `;
    bar.querySelector('#btn-back-library').addEventListener('click', () => navigate('library'));
    bar.querySelector('#sim-obs-select').addEventListener('change', (e) => switchObstacle(e.target.value, false));
    bar.querySelector('#btn-sim-fav').addEventListener('click', () => {
      toggleFavourite(cur.id);
      renderSimulatorHeader();
    });
    bar.querySelector('#btn-toggle-zones').addEventListener('click', () => {
      state.showRuleZones = !state.showRuleZones;
      state.simEngine?.setShowRuleZones(state.showRuleZones);
      bar.querySelector('#btn-toggle-zones').classList.toggle('active', state.showRuleZones);
      showToast(state.showRuleZones ? 'Showing White / Blue / Red / Socket rule zones' : 'Rule zone overlay hidden');
    });
    bar.querySelector('#btn-load-sample')?.addEventListener('click', loadSuggestedArrangement);
    bar.querySelector('#btn-clear-all').addEventListener('click', clearAllEquipment);
  }

  function renderEquipDock() {
    const left = document.getElementById('sim-left');
    if (!left) return;
    const obs = DEMO_OBSTACLES[state.obstacleId];

    left.innerHTML = `
      <div class="side-section">
        <div class="side-heading"><span>Equipment Dock</span><span style="color:var(--text-dim);font-weight:500">DRAG OR +</span></div>
        <div class="equip-list">
          ${EQUIPMENT_CATALOG.map((cat) => {
            const used = state.equipment.filter((e) => e.type === cat.id).length;
            return `
              <div class="equip-item" draggable="true" data-drag-type="${cat.id}" title="Drag into 3D ground or click +">
                <div class="equip-icon">${getEquipIconSVG(cat.id)}</div>
                <div class="equip-info">
                  <div class="equip-name">${cat.name}</div>
                  <div class="equip-sub">${cat.hindi} (${used}/${cat.maxQty})</div>
                </div>
                <button class="equip-add-btn" data-add-type="${cat.id}">+</button>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="side-section">
        <div class="side-heading">GTO Colour Legend</div>
        <div class="mini-legend">
          <div class="mini-legend-item"><span class="mini-legend-box" style="background:#f1f5f9"></span>White: Safe All</div>
          <div class="mini-legend-item"><span class="mini-legend-box" style="background:#22a6f2"></span>Blue: Man Only</div>
          <div class="mini-legend-item"><span class="mini-legend-box" style="background:#dc3545"></span>Red: OOB</div>
          <div class="mini-legend-item"><span class="mini-legend-box" style="background:#38b566"></span>Green: Socket</div>
        </div>
      </div>

      <div class="side-section">
        <div class="side-heading">Task Objective — ${obs.code}</div>
        <p style="font-size:0.75rem;color:var(--text-muted);line-height:1.48;margin-bottom:10px">${obs.objective}</p>
        <ul class="tip-list">
          ${obs.tips.map((t) => `<li>${t}</li>`).join('')}
        </ul>
      </div>
    `;

    left.querySelectorAll('[data-drag-type]').forEach((el) => {
      el.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/ssb-equip', el.dataset.dragType);
      });
    });
    left.querySelectorAll('[data-add-type]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        spawnEquipment(btn.dataset.addType);
      });
    });
  }

  function renderCameraPresets() {
    const wrap = document.getElementById('cam-presets');
    if (!wrap) return;
    const obs = DEMO_OBSTACLES[state.obstacleId];
    wrap.innerHTML = obs.cameraPresets.map((p) => `<button class="cam-btn" data-cam="${p.id}">${p.label}</button>`).join('') +
      `<button class="cam-btn" data-cam="reset" style="color:var(--brass-bright)">Reset</button>`;

    wrap.querySelectorAll('[data-cam]').forEach((b) => {
      b.addEventListener('click', () => {
        const preset = b.dataset.cam === 'reset'
          ? obs.defaultCamera
          : obs.cameraPresets.find((c) => c.id === b.dataset.cam);
        if (preset && state.simEngine) state.simEngine.setCameraPreset(preset, false);
      });
    });
  }

  function updateSimHUD() {
    const banner = document.getElementById('status-banner');
    if (banner) {
      const s = state.evalResult.summary;
      banner.className = 'status-banner ' + (s.level === 'error' ? 'status-violation' : s.level === 'warn' ? 'status-warn' : s.level === 'ok' ? 'status-clear' : 'status-neutral');
      banner.textContent = s.text;
    }
    const diagEl = document.getElementById('diag-list');
    if (diagEl) {
      const diags = state.evalResult.diagnostics;
      if (diags.length === 0) {
        diagEl.innerHTML = state.equipment.length === 0
          ? `<div style="font-size:0.74rem;color:var(--text-dim)">Add equipment from the left dock (or click <strong>Load Sample Solution</strong>) to inspect feasibility &amp; GTO rules.</div>`
          : `<div class="diag-box diag-ok">All placed equipment looks clear of rule violations.</div>`;
      } else {
        diagEl.innerHTML = diags.map((d) => `
          <div class="diag-box ${d.level === 'error' ? 'diag-err' : d.level === 'warn' ? 'diag-warn' : 'diag-ok'}">${d.text}</div>
        `).join('');
      }
    }
    // Refresh status dots on placed list
    state.equipment.forEach((eq) => {
      const dot = document.querySelector(`[data-dot-id="${eq.id}"]`);
      if (dot) {
        const st = state.evalResult.perItem[eq.id]?.status || 'ok';
        dot.className = `status-dot ${st === 'error' ? 'dot-err' : st === 'warn' ? 'dot-warn' : 'dot-ok'}`;
      }
    });
  }

  function syncSlidersOnly() {
    const sel = state.equipment.find((e) => e.id === state.selectedId);
    if (!sel) return;
    const setVal = (id, val, txt) => {
      const el = document.getElementById(id);
      const lbl = document.getElementById(id + '-val');
      if (el) el.value = val;
      if (lbl) lbl.textContent = txt;
    };
    setVal('sl-x', sel.position[0], `${sel.position[0].toFixed(2)}m`);
    setVal('sl-y', sel.position[1], `${sel.position[1].toFixed(2)}m`);
    setVal('sl-z', sel.position[2], `${sel.position[2].toFixed(2)}m`);
    setVal('sl-rx', deg(sel.rotation[0]), `${deg(sel.rotation[0])}°`);
    setVal('sl-ry', deg(sel.rotation[1]), `${deg(sel.rotation[1])}°`);
    setVal('sl-rz', deg(sel.rotation[2]), `${deg(sel.rotation[2])}°`);
  }

  function renderInspectorPanel() {
    const right = document.getElementById('sim-right');
    if (!right) return;
    const sel = state.equipment.find((e) => e.id === state.selectedId);
    const selCat = sel ? EQUIPMENT_CATALOG.find((c) => c.id === sel.type) : null;

    right.innerHTML = `
      <div class="side-section">
        <div class="side-heading"><span>Selected Equipment</span><span>${sel ? selCat.name : 'NONE'}</span></div>
        ${sel ? `
          <div class="control-row">
            <div class="control-label"><span>Position X (Left / Right)</span><span id="sl-x-val">${sel.position[0].toFixed(2)}m</span></div>
            <input class="tactical-slider" id="sl-x" type="range" min="-4.5" max="4.5" step="0.02" value="${sel.position[0]}">
          </div>
          <div class="control-row">
            <div class="control-label"><span>Height Y (Elevation)</span><span id="sl-y-val">${sel.position[1].toFixed(2)}m</span></div>
            <input class="tactical-slider" id="sl-y" type="range" min="0.03" max="2.6" step="0.01" value="${sel.position[1]}">
          </div>
          <div class="control-row">
            <div class="control-label"><span>Position Z (Front / Back)</span><span id="sl-z-val">${sel.position[2].toFixed(2)}m</span></div>
            <input class="tactical-slider" id="sl-z" type="range" min="-3.5" max="3.5" step="0.02" value="${sel.position[2]}">
          </div>
          <div class="control-row">
            <div class="control-label"><span>Yaw (Turn Y)</span><span id="sl-ry-val">${deg(sel.rotation[1])}°</span></div>
            <input class="tactical-slider" id="sl-ry" type="range" min="-180" max="180" step="1" value="${deg(sel.rotation[1])}">
          </div>
          <div class="control-row">
            <div class="control-label"><span>Tilt Z (Stand Upright ±90°)</span><span id="sl-rz-val">${deg(sel.rotation[2])}°</span></div>
            <input class="tactical-slider" id="sl-rz" type="range" min="-180" max="180" step="1" value="${deg(sel.rotation[2])}">
          </div>
          <div class="control-row">
            <div class="control-label"><span>Roll X</span><span id="sl-rx-val">${deg(sel.rotation[0])}°</span></div>
            <input class="tactical-slider" id="sl-rx" type="range" min="-180" max="180" step="1" value="${deg(sel.rotation[0])}">
          </div>

          ${sel.type === 'rope' ? `
            <div style="margin:8px 0">
              <div class="control-label"><span>Rope Shape</span></div>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px">
                ${['straight', 'coil', 'drape'].map((st) => `
                  <button class="tool-btn ${sel.ropeStyle === st ? 'active' : ''}" data-rope-style="${st}" style="justify-content:center;text-transform:capitalize">${st}</button>
                `).join('')}
              </div>
            </div>
          ` : ''}

          <div class="selected-grid-btns">
            <button class="tool-btn accent" id="btn-drop-surf" style="justify-content:center">${ICONS.down} Drop to Surface</button>
            <button class="tool-btn" id="btn-stand-upright" style="justify-content:center">Stand Upright</button>
            <button class="tool-btn" id="btn-reset-item" style="justify-content:center">Reset Item</button>
            <button class="tool-btn danger" id="btn-delete-item" style="justify-content:center">${ICONS.trash} Remove</button>
          </div>
        ` : `<div style="font-size:0.75rem;color:var(--text-dim);line-height:1.45">Click any placed Plank, Balli, Rope, or Load in the 3D view (or list below) to adjust position, rotation, or snap to surface.</div>`}
      </div>

      <div class="side-section">
        <div class="side-heading"><span>Live Rule Feasibility</span><span>${state.evalResult.diagnostics.length}</span></div>
        <div id="diag-list"></div>
      </div>

      <div class="side-section" style="flex:1">
        <div class="side-heading"><span>Placed Items</span><span>${state.equipment.length}</span></div>
        <div class="placed-list">
          ${state.equipment.length === 0 ? `<div style="font-size:0.73rem;color:var(--text-dim)">No equipment placed yet.</div>` :
            state.equipment.map((eq, idx) => {
              const cat = EQUIPMENT_CATALOG.find((c) => c.id === eq.type);
              const st = state.evalResult.perItem[eq.id]?.status || 'ok';
              return `
                <div class="placed-row ${eq.id === state.selectedId ? 'selected' : ''}" data-select-id="${eq.id}">
                  <div style="display:flex;align-items:center;gap:7px">
                    <span class="status-dot ${st === 'error' ? 'dot-err' : st === 'warn' ? 'dot-warn' : 'dot-ok'}" data-dot-id="${eq.id}"></span>
                    <span>${cat ? cat.name : eq.type} #${idx + 1}</span>
                  </div>
                  <span style="font-family:var(--font-mono);font-size:0.66rem;color:var(--text-dim)">Y:${eq.position[1].toFixed(2)}</span>
                </div>
              `;
            }).join('')}
        </div>
      </div>
    `;

    updateSimHUD();

    right.querySelectorAll('[data-select-id]').forEach((row) => {
      row.addEventListener('click', () => {
        state.selectedId = row.dataset.selectId;
        state.simEngine?.setSelected(state.selectedId);
        renderInspectorPanel();
      });
    });

    if (sel) {
      const bindPos = (id, idx) => {
        const el = right.querySelector('#' + id);
        if (!el) return;
        el.addEventListener('input', () => {
          sel.position[idx] = parseFloat(el.value);
          syncSlidersOnly();
          recomputeRules();
        });
      };
      const bindRot = (id, idx) => {
        const el = right.querySelector('#' + id);
        if (!el) return;
        el.addEventListener('input', () => {
          sel.rotation[idx] = rad(parseFloat(el.value));
          syncSlidersOnly();
          recomputeRules();
        });
      };
      bindPos('sl-x', 0); bindPos('sl-y', 1); bindPos('sl-z', 2);
      bindRot('sl-rx', 0); bindRot('sl-ry', 1); bindRot('sl-rz', 2);

      right.querySelectorAll('[data-rope-style]').forEach((b) => {
        b.addEventListener('click', () => {
          sel.ropeStyle = b.dataset.ropeStyle;
          recomputeRules();
          renderInspectorPanel();
        });
      });

      right.querySelector('#btn-drop-surf')?.addEventListener('click', dropSelectedToSurface);
      right.querySelector('#btn-reset-item')?.addEventListener('click', resetSelectedItem);
      right.querySelector('#btn-delete-item')?.addEventListener('click', deleteSelected);
      right.querySelector('#btn-stand-upright')?.addEventListener('click', () => {
        sel.rotation = [0, sel.rotation[1], Math.abs(Math.abs(sel.rotation[2]) - Math.PI / 2) < 0.15 ? 0 : Math.PI / 2];
        dropSelectedToSurface();
        syncSlidersOnly();
        recomputeRules();
      });
    }
  }

  function renderPage(loadSampleOnOpen = false) {
    const footer = document.getElementById('site-footer');
    if (footer) footer.classList.toggle('hidden', state.page === 'practice');
    if (state.page === 'home') renderHome();
    else if (state.page === 'library') renderLibrary();
    else if (state.page === 'practice') renderSimulatorPage(loadSampleOnOpen);
    else if (state.page === 'about') renderAbout();
    else if (state.page === 'contact') renderContact();
  }

  // Global keyboard shortcuts inside simulator
  window.addEventListener('keydown', (e) => {
    if (state.page !== 'practice') return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    const k = e.key.toLowerCase();
    const mod = e.ctrlKey || e.metaKey;

    if (mod && k === 'z' && !e.shiftKey) {
      e.preventDefault();
      if (state.paint2d && state.paint2d.undo()) showToast('Undid last stroke');
      return;
    }
    if ((mod && k === 'y') || (mod && e.shiftKey && k === 'z')) {
      e.preventDefault();
      if (state.paint2d && state.paint2d.redo()) showToast('Redid stroke');
      return;
    }

    if (k === 'v') {
      setDrawTool('orbit');
    } else if (k === 'd') {
      setDrawTool('pen');
    } else if (k === 'x') {
      setDrawTool('eraser');
    } else if (k === 'h') {
      if (state.paint2d) {
        const vis = state.paint2d.toggleVisible();
        showToast(vis ? 'Showing drawings' : 'Drawings hidden (preserved)');
      }
    } else if (k === 'w') {
      state.gizmoMode = 'move';
      state.simEngine?.setGizmoMode('move');
      document.getElementById('mode-move')?.classList.add('active');
      document.getElementById('mode-rotate')?.classList.remove('active');
    } else if (k === 'e') {
      state.gizmoMode = 'rotate';
      state.simEngine?.setGizmoMode('rotate');
      document.getElementById('mode-rotate')?.classList.add('active');
      document.getElementById('mode-move')?.classList.remove('active');
    } else if (k === 'g') {
      dropSelectedToSurface();
    } else if (k === 'r') {
      resetSelectedItem();
    } else if (k === 'delete' || k === 'backspace') {
      deleteSelected();
    } else if (k === 'escape') {
      if (state.paint2d && state.paint2d.tool !== 'orbit') {
        setDrawTool('orbit');
      } else {
        state.selectedId = null;
        state.simEngine?.setSelected(null);
        renderInspectorPanel();
      }
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    renderNavbar();
    renderPage();
  });
})(window.SSB);
