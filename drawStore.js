window.SSB = window.SSB || {};

(function (SSB) {
  const STORAGE_PREFIX = 'virtual-ssb-ground:drawings:v1:';

  const DRAW_PRESETS = [
    { id: 'plank',  label: 'Plank',  color: '#c97b32' },
    { id: 'rope',   label: 'Rope',   color: '#facc15' },
    { id: 'balli',  label: 'Balli',  color: '#8b5a2b' },
    { id: 'path',   label: 'Path',   color: '#22c55e' },
    { id: 'alert',  label: 'Danger', color: '#ef4444' },
    { id: 'blue',   label: 'Blue',   color: '#38bdf8' },
  ];

  function cloneStrokes(strokes) {
    return (strokes || []).map((s) => ({
      id: s.id,
      color: s.color,
      radius: s.radius,
      points: s.points.map((p) => [p[0], p[1], p[2]]),
    }));
  }

  class DrawStore {
    constructor() {
      this.byObstacle = {};   // obstacleId -> { strokes, undoStack, redoStack, visible }
      this.seq = 1;
      this.tool = 'orbit';    // 'orbit' | 'pen' | 'eraser'
      this.color = '#c97b32'; // default: Plank
      this.radius = 0.018;    // 3D tube radius in meters (0.008 .. 0.048)
    }

    ensure(obstacleId) {
      if (!this.byObstacle[obstacleId]) {
        const saved = this.readFromStorage(obstacleId);
        this.byObstacle[obstacleId] = {
          strokes: saved ? saved : [],
          undoStack: [],
          redoStack: [],
          visible: true,
        };
      }
      return this.byObstacle[obstacleId];
    }

    getStrokes(obstacleId) {
      return this.ensure(obstacleId).strokes;
    }

    isVisible(obstacleId) {
      return this.ensure(obstacleId).visible;
    }

    toggleVisible(obstacleId) {
      const bucket = this.ensure(obstacleId);
      bucket.visible = !bucket.visible;
      return bucket.visible;
    }

    canUndo(obstacleId) {
      return this.ensure(obstacleId).undoStack.length > 0;
    }

    canRedo(obstacleId) {
      return this.ensure(obstacleId).redoStack.length > 0;
    }

    pushHistory(obstacleId) {
      const bucket = this.ensure(obstacleId);
      bucket.undoStack.push(cloneStrokes(bucket.strokes));
      if (bucket.undoStack.length > 40) bucket.undoStack.shift();
      bucket.redoStack = [];
    }

    addStroke(obstacleId, stroke) {
      if (!stroke || !stroke.points || stroke.points.length === 0) return null;
      const bucket = this.ensure(obstacleId);
      this.pushHistory(obstacleId);
      const savedStroke = {
        id: stroke.id || `st-${this.seq++}`,
        color: stroke.color || this.color,
        radius: stroke.radius || this.radius,
        points: stroke.points.map((p) => [
          Math.round(p[0] * 1000) / 1000,
          Math.round(p[1] * 1000) / 1000,
          Math.round(p[2] * 1000) / 1000,
        ]),
      };
      bucket.strokes.push(savedStroke);
      bucket.visible = true;
      return savedStroke;
    }

    removeStrokeById(obstacleId, strokeId, recordHistory = true) {
      const bucket = this.ensure(obstacleId);
      const idx = bucket.strokes.findIndex((s) => s.id === strokeId);
      if (idx === -1) return false;
      if (recordHistory) this.pushHistory(obstacleId);
      bucket.strokes.splice(idx, 1);
      return true;
    }

    clear(obstacleId) {
      const bucket = this.ensure(obstacleId);
      if (bucket.strokes.length === 0) return false;
      this.pushHistory(obstacleId);
      bucket.strokes = [];
      return true;
    }

    undo(obstacleId) {
      const bucket = this.ensure(obstacleId);
      if (bucket.undoStack.length === 0) return false;
      bucket.redoStack.push(cloneStrokes(bucket.strokes));
      bucket.strokes = bucket.undoStack.pop();
      return true;
    }

    redo(obstacleId) {
      const bucket = this.ensure(obstacleId);
      if (bucket.redoStack.length === 0) return false;
      bucket.undoStack.push(cloneStrokes(bucket.strokes));
      bucket.strokes = bucket.redoStack.pop();
      return true;
    }

    saveToStorage(obstacleId) {
      try {
        const bucket = this.ensure(obstacleId);
        const payload = {
          version: 1,
          savedAt: new Date().toISOString(),
          strokes: cloneStrokes(bucket.strokes),
        };
        localStorage.setItem(STORAGE_PREFIX + obstacleId, JSON.stringify(payload));
        return { ok: true, count: bucket.strokes.length };
      } catch (err) {
        return { ok: false, error: err?.message || 'Storage error' };
      }
    }

    readFromStorage(obstacleId) {
      try {
        const raw = localStorage.getItem(STORAGE_PREFIX + obstacleId);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || !Array.isArray(parsed.strokes)) return null;
        return parsed.strokes
          .filter((s) => s && Array.isArray(s.points) && s.points.length > 0)
          .map((s, i) => ({
            id: typeof s.id === 'string' ? s.id : `st-ld-${i}-${this.seq++}`,
            color: typeof s.color === 'string' ? s.color : '#c97b32',
            radius: Number.isFinite(s.radius) ? Math.max(0.005, Math.min(0.06, s.radius)) : 0.018,
            points: s.points
              .filter((p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite))
              .map((p) => [p[0], p[1], p[2]]),
          }))
          .filter((s) => s.points.length > 0);
      } catch {
        return null;
      }
    }

    reloadFromStorage(obstacleId) {
      const loaded = this.readFromStorage(obstacleId);
      if (loaded === null) return { ok: false, count: 0 };
      const bucket = this.ensure(obstacleId);
      this.pushHistory(obstacleId);
      bucket.strokes = loaded;
      bucket.visible = true;
      return { ok: true, count: loaded.length };
    }

    hasSaved(obstacleId) {
      try {
        return localStorage.getItem(STORAGE_PREFIX + obstacleId) !== null;
      } catch {
        return false;
      }
    }
  }

  SSB.DRAW_PRESETS = DRAW_PRESETS;
  SSB.DrawStore = new DrawStore();
})(window.SSB);
