window.SSB = window.SSB || {};

(function (SSB) {
  const STORAGE_PREFIX = 'virtual-ssb-ground:paint2d:v2:';

  const DRAW_PRESETS = [
    { id: 'plank',  label: 'Plank',  color: '#c97b32' },
    { id: 'rope',   label: 'Rope',   color: '#facc15' },
    { id: 'balli',  label: 'Balli',  color: '#8b5a2b' },
    { id: 'path',   label: 'Path',   color: '#22c55e' },
    { id: 'alert',  label: 'Danger', color: '#ef4444' },
    { id: 'blue',   label: 'Blue',   color: '#38bdf8' },
  ];

  class Paint2D {
    constructor(canvas, opts = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.obstacleId = opts.obstacleId || 'twin-bracket-frame';
      this.onChange = opts.onChange || (() => {});
      this.raycastPoint = opts.raycastPoint || null;
      this.projectPoint = opts.projectPoint || null;

      this.tool = 'orbit'; // 'orbit' (Camera Mode) | 'pen' | 'eraser'
      this.color = '#facc15';
      this.size = 6; // brush thickness in CSS px (2 .. 28)
      this.visible = true;

      // Per-obstacle strokes stored as 3D world points [[x,y,z], ...]
      // and rendered purely as smooth 2D brush strokes on this transparent canvas!
      this.byObstacle = {};
      this.activeStroke = null;
      this.lastAnchor = null;
      this.drawing = false;
      this.erasing = false;
      this.eraseHistoryPushed = false;

      this.resize();
      this.bindEvents();
      this.redraw();
    }

    ensure(obsId = this.obstacleId) {
      if (!this.byObstacle[obsId]) {
        const saved = this.readFromStorage(obsId);
        this.byObstacle[obsId] = {
          strokes: saved || [],
          undoStack: [],
          redoStack: [],
          visible: true,
        };
      }
      return this.byObstacle[obsId];
    }

    cloneStrokes(strokes) {
      return (strokes || []).map((s) => ({
        color: s.color,
        size: s.size,
        points: s.points.map((p) => [p[0], p[1], p[2]]),
      }));
    }

    setObstacle(obsId) {
      this.obstacleId = obsId;
      this.activeStroke = null;
      this.lastAnchor = null;
      this.drawing = false;
      this.erasing = false;
      this.visible = this.ensure(obsId).visible;
      this.redraw();
      this.onChange();
    }

    setTool(tool) {
      this.tool = tool;
      this.drawing = false;
      this.erasing = false;
      this.activeStroke = null;
      if (tool === 'pen' || tool === 'eraser') {
        this.canvas.style.pointerEvents = 'auto';
        this.canvas.style.cursor = tool === 'pen' ? 'crosshair' : 'cell';
      } else {
        this.canvas.style.pointerEvents = 'none';
        this.canvas.style.cursor = 'default';
      }
      this.onChange();
    }

    setColor(hex) {
      this.color = hex;
    }

    setSize(px) {
      this.size = Math.max(2, Math.min(28, Number(px) || 6));
    }

    getCount(obsId = this.obstacleId) {
      return this.ensure(obsId).strokes.length;
    }

    isVisible(obsId = this.obstacleId) {
      return this.ensure(obsId).visible;
    }

    canUndo(obsId = this.obstacleId) {
      return this.ensure(obsId).undoStack.length > 0;
    }

    canRedo(obsId = this.obstacleId) {
      return this.ensure(obsId).redoStack.length > 0;
    }

    pushHistory(obsId = this.obstacleId) {
      const b = this.ensure(obsId);
      b.undoStack.push(this.cloneStrokes(b.strokes));
      if (b.undoStack.length > 40) b.undoStack.shift();
      b.redoStack = [];
    }

    undo() {
      const b = this.ensure();
      if (b.undoStack.length === 0) return false;
      b.redoStack.push(this.cloneStrokes(b.strokes));
      b.strokes = b.undoStack.pop();
      this.redraw();
      this.onChange();
      return true;
    }

    redo() {
      const b = this.ensure();
      if (b.redoStack.length === 0) return false;
      b.undoStack.push(this.cloneStrokes(b.strokes));
      b.strokes = b.redoStack.pop();
      this.redraw();
      this.onChange();
      return true;
    }

    clear() {
      const b = this.ensure();
      if (b.strokes.length === 0) return false;
      this.pushHistory();
      b.strokes = [];
      this.redraw();
      this.onChange();
      return true;
    }

    onCameraMoved() {
      // Strokes are anchored in 3D world space; simply re-project on camera move!
      this.redraw();
    }

    toggleVisible() {
      const b = this.ensure();
      b.visible = !b.visible;
      this.visible = b.visible;
      this.redraw();
      this.onChange();
      return b.visible;
    }

    saveToStorage() {
      try {
        const b = this.ensure();
        localStorage.setItem(
          STORAGE_PREFIX + this.obstacleId,
          JSON.stringify({ version: 2, strokes: this.cloneStrokes(b.strokes) })
        );
        return { ok: true, count: b.strokes.length };
      } catch (err) {
        return { ok: false, error: err?.message || 'Storage error' };
      }
    }

    readFromStorage(obsId) {
      try {
        const raw = localStorage.getItem(STORAGE_PREFIX + obsId);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || !Array.isArray(parsed.strokes)) return null;
        return parsed.strokes.filter(
          (s) => s && Array.isArray(s.points) && s.points.length > 0 && s.points[0].length === 3
        );
      } catch {
        return null;
      }
    }

    reloadFromStorage() {
      const loaded = this.readFromStorage(this.obstacleId);
      if (loaded === null) return { ok: false, count: 0 };
      const b = this.ensure();
      this.pushHistory();
      b.strokes = loaded;
      b.visible = true;
      this.visible = true;
      this.redraw();
      this.onChange();
      return { ok: true, count: loaded.length };
    }

    hasSaved(obsId = this.obstacleId) {
      try {
        return localStorage.getItem(STORAGE_PREFIX + obsId) !== null;
      } catch {
        return false;
      }
    }

    resize() {
      const parent = this.canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(2, parent.clientWidth);
      const h = Math.max(2, parent.clientHeight);
      if (this.canvas.width !== Math.floor(w * dpr) || this.canvas.height !== Math.floor(h * dpr)) {
        this.canvas.width = Math.floor(w * dpr);
        this.canvas.height = Math.floor(h * dpr);
        this.redraw();
      }
    }

    // True MS Paint-style partial/segment erasing projected onto screen space
    eraseAtScreen(clientX, clientY) {
      const b = this.ensure();
      if (!b.visible || b.strokes.length === 0 || !this.projectPoint) return false;
      const rect = this.canvas.getBoundingClientRect();
      const ex = clientX - rect.left;
      const ey = clientY - rect.top;
      const eraseR = Math.max(12, this.size * 2.0);
      const { pointDistToSegment2D } = SSB.Math;

      let changed = false;
      const nextStrokes = [];

      for (const st of b.strokes) {
        const projPts = st.points.map((p) => this.projectPoint(p));
        if (st.points.length === 1) {
          const p0 = projPts[0];
          if (p0 && Math.hypot(ex - p0[0], ey - p0[1]) <= eraseR) {
            changed = true;
            continue;
          }
          nextStrokes.push(st);
          continue;
        }

        // Split stroke at any point/segment touched by the eraser
        let currentRun = [];
        let strokeTouched = false;
        for (let i = 0; i < st.points.length; i++) {
          const sp = projPts[i];
          const hitPt = sp && Math.hypot(ex - sp[0], ey - sp[1]) <= eraseR;
          let hitSeg = false;
          if (!hitPt && i > 0 && sp && projPts[i - 1]) {
            const d = pointDistToSegment2D(ex, ey, projPts[i - 1][0], projPts[i - 1][1], sp[0], sp[1]);
            if (d <= eraseR) hitSeg = true;
          }

          if (hitPt || hitSeg) {
            strokeTouched = true;
            if (currentRun.length > 0) {
              nextStrokes.push({ color: st.color, size: st.size, points: currentRun });
              currentRun = [];
            }
          } else {
            currentRun.push(st.points[i]);
          }
        }
        if (currentRun.length > 0) {
          nextStrokes.push({ color: st.color, size: st.size, points: currentRun });
        }
        if (strokeTouched) changed = true;
      }

      if (changed) {
        if (!this.eraseHistoryPushed) {
          this.pushHistory();
          this.eraseHistoryPushed = true;
        }
        b.strokes = nextStrokes;
        this.redraw();
        this.onChange();
      }
      return changed;
    }

    drawStroke(ctx, st) {
      if (!st || st.points.length === 0 || !this.projectPoint) return;

      const screenPts = [];
      for (const wp of st.points) {
        const sp = this.projectPoint(wp);
        if (sp) screenPts.push(sp);
      }
      if (screenPts.length === 0) return;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = st.size;
      ctx.strokeStyle = st.color;
      ctx.fillStyle = st.color;

      if (screenPts.length === 1) {
        ctx.beginPath();
        ctx.arc(screenPts[0][0], screenPts[0][1], st.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }

      ctx.beginPath();
      ctx.moveTo(screenPts[0][0], screenPts[0][1]);
      for (let i = 1; i < screenPts.length - 1; i++) {
        const mx = (screenPts[i][0] + screenPts[i + 1][0]) * 0.5;
        const my = (screenPts[i][1] + screenPts[i + 1][1]) * 0.5;
        ctx.quadraticCurveTo(screenPts[i][0], screenPts[i][1], mx, my);
      }
      const last = screenPts[screenPts.length - 1];
      ctx.lineTo(last[0], last[1]);
      ctx.stroke();
      ctx.restore();
    }

    redraw() {
      const ctx = this.ctx;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = this.canvas.width;
      const ch = this.canvas.height;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cw, ch);

      const b = this.ensure();
      if (!b.visible) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const st of b.strokes) {
        this.drawStroke(ctx, st);
      }
      if (this.activeStroke) {
        this.drawStroke(ctx, this.activeStroke);
      }
    }

    bindEvents() {
      const c = this.canvas;
      c.addEventListener('pointerdown', (e) => {
        if (this.tool !== 'pen' && this.tool !== 'eraser') return;
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        e.preventDefault();
        try { c.setPointerCapture(e.pointerId); } catch {}

        if (this.tool === 'eraser') {
          this.erasing = true;
          this.eraseHistoryPushed = false;
          this.eraseAtScreen(e.clientX, e.clientY);
          return;
        }

        if (!this.raycastPoint) return;
        const hit = this.raycastPoint(e.clientX, e.clientY, null);
        if (!hit) return;

        this.drawing = true;
        this.lastAnchor = [...hit.point];
        this.activeStroke = {
          color: this.color,
          size: this.size,
          points: [[
            Math.round(hit.point[0] * 1000) / 1000,
            Math.round(hit.point[1] * 1000) / 1000,
            Math.round(hit.point[2] * 1000) / 1000,
          ]],
        };
        const b = this.ensure();
        b.visible = true;
        this.visible = true;
        this.redraw();
      });

      c.addEventListener('pointermove', (e) => {
        if (this.erasing) {
          e.preventDefault();
          this.eraseAtScreen(e.clientX, e.clientY);
          return;
        }
        if (!this.drawing || !this.activeStroke || !this.raycastPoint) return;
        e.preventDefault();
        const hit = this.raycastPoint(e.clientX, e.clientY, this.lastAnchor);
        if (!hit) return;
        const pts = this.activeStroke.points;
        const last = pts[pts.length - 1];
        if (SSB.Math.V3.dist(hit.point, last) >= 0.012 && pts.length < 600) {
          pts.push([
            Math.round(hit.point[0] * 1000) / 1000,
            Math.round(hit.point[1] * 1000) / 1000,
            Math.round(hit.point[2] * 1000) / 1000,
          ]);
          if (hit.onSurface) this.lastAnchor = [...hit.point];
          this.redraw();
        }
      });

      const finishStroke = () => {
        if (this.erasing) {
          this.erasing = false;
          this.eraseHistoryPushed = false;
          return;
        }
        if (!this.drawing || !this.activeStroke) return;
        this.drawing = false;
        this.lastAnchor = null;
        const b = this.ensure();
        this.pushHistory();
        b.strokes.push(this.activeStroke);
        this.activeStroke = null;
        this.redraw();
        this.onChange();
      };

      c.addEventListener('pointerup', finishStroke);
      c.addEventListener('pointercancel', finishStroke);
      window.addEventListener('resize', () => this.resize());
    }

    destroy() {
      this.activeStroke = null;
      this.drawing = false;
      this.erasing = false;
    }
  }

  SSB.DRAW_PRESETS = DRAW_PRESETS;
  SSB.Paint2D = Paint2D;
})(window.SSB);
