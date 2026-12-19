window.SSB = window.SSB || {};

(function (SSB) {
  const SHADOW_SIZE = 2048;

  // --- GLSL Shaders (RGBA-packed shadow map works on ALL WebGL1/2 browsers!) ---
  const SHADOW_VS = `
    attribute vec3 aPos;
    uniform mat4 uLightVP;
    uniform mat4 uModel;
    varying float vDepth;
    void main() {
      vec4 lp = uLightVP * uModel * vec4(aPos, 1.0);
      vDepth = lp.z * 0.5 + 0.5;
      gl_Position = lp;
    }
  `;
  const SHADOW_FS = `
    precision highp float;
    varying float vDepth;
    vec4 packDepth(float d) {
      vec4 enc = vec4(1.0, 255.0, 65025.0, 16581375.0) * clamp(d, 0.0, 0.99999);
      enc = fract(enc);
      enc -= enc.yzww * vec4(1.0/255.0, 1.0/255.0, 1.0/255.0, 0.0);
      return enc;
    }
    void main() {
      gl_FragColor = packDepth(vDepth);
    }
  `;

  const MAIN_VS = `
    attribute vec3 aPos;
    attribute vec3 aNorm;
    attribute vec2 aUv;
    uniform mat4 uVP;
    uniform mat4 uLightVP;
    uniform mat4 uModel;
    uniform mat3 uNormalMat;
    varying vec3 vWorldPos;
    varying vec3 vNormal;
    varying vec2 vUv;
    varying vec4 vLightPos;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      vNormal = normalize(uNormalMat * aNorm);
      vUv = aUv;
      vLightPos = uLightVP * wp;
      gl_Position = uVP * wp;
    }
  `;

  const MAIN_FS = `
    precision highp float;
    varying vec3 vWorldPos;
    varying vec3 vNormal;
    varying vec2 vUv;
    varying vec4 vLightPos;

    uniform sampler2D uTex;
    uniform sampler2D uShadowMap;
    uniform float uUseTex;
    uniform vec3 uColor;
    uniform float uAlpha;
    uniform float uSpec;
    uniform float uShininess;
    uniform vec3 uSunDir;
    uniform vec3 uCamPos;
    uniform vec3 uFogColor;
    uniform float uFogStart;
    uniform float uFogEnd;
    uniform vec3 uEmissive;
    uniform float uUnlit;

    float unpackDepth(vec4 c) {
      return dot(c, vec4(1.0, 1.0/255.0, 1.0/65025.0, 1.0/16581375.0));
    }

    float calcShadow(vec4 lp, float ndl) {
      vec3 proj = lp.xyz / lp.w;
      proj = proj * 0.5 + 0.5;
      if (proj.x < 0.0 || proj.x > 1.0 || proj.y < 0.0 || proj.y > 1.0 || proj.z > 1.0) return 0.0;
      float bias = max(0.0028 * (1.0 - ndl), 0.0009);
      float shadow = 0.0;
      float texel = 1.0 / 2048.0;
      for (int x = -1; x <= 1; x++) {
        for (int y = -1; y <= 1; y++) {
          float d = unpackDepth(texture2D(uShadowMap, proj.xy + vec2(float(x), float(y)) * texel * 1.35));
          shadow += (proj.z - bias > d) ? 1.0 : 0.0;
        }
      }
      return shadow / 9.0;
    }

    void main() {
      vec3 base = uUseTex > 0.5 ? texture2D(uTex, vUv).rgb * uColor : uColor;
      if (uUnlit > 0.5) {
        gl_FragColor = vec4(base + uEmissive, uAlpha);
        return;
      }

      vec3 N = normalize(vNormal);
      vec3 L = normalize(uSunDir);
      vec3 V = normalize(uCamPos - vWorldPos);
      vec3 H = normalize(L + V);

      // Hemisphere ambient (sky blue above, warm ground bounce below)
      float hemi = N.y * 0.5 + 0.5;
      vec3 ambient = mix(vec3(0.32, 0.29, 0.24), vec3(0.54, 0.64, 0.78), hemi) * 0.62;

      // Key sun light + soft PCF shadow
      float ndl = max(dot(N, L), 0.0);
      float shadow = ndl > 0.0 ? calcShadow(vLightPos, ndl) : 0.0;
      vec3 sunColor = vec3(1.06, 0.99, 0.88);
      vec3 diffuse = sunColor * ndl * (1.0 - shadow * 0.62) * 0.82;

      // Opposite cool rim fill so shaded white steel faces still show form cleanly
      vec3 L2 = normalize(vec3(-0.6, 0.45, -0.7));
      vec3 fill = vec3(0.36, 0.44, 0.52) * max(dot(N, L2), 0.0) * 0.28;

      // Specular
      float spec = pow(max(dot(N, H), 0.0), uShininess) * uSpec * (1.0 - shadow * 0.8);
      vec3 lit = base * (ambient + diffuse + fill) + sunColor * spec + uEmissive;

      // Atmospheric horizon fog
      float dist = length(vWorldPos - uCamPos);
      float fogF = smoothstep(uFogStart, uFogEnd, dist);
      lit = mix(lit, uFogColor, fogF);

      gl_FragColor = vec4(lit, uAlpha);
    }
  `;

  // Sky gradient shader
  const SKY_VS = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.999, 1.0);
    }
  `;
  const SKY_FS = `
    precision mediump float;
    varying vec2 vUv;
    uniform float uPitchOffset;
    void main() {
      float h = clamp(vUv.y + uPitchOffset * 0.35, 0.0, 1.0);
      vec3 horizon = vec3(0.84, 0.90, 0.94);
      vec3 mid = vec3(0.47, 0.68, 0.88);
      vec3 zenith = vec3(0.24, 0.45, 0.72);
      vec3 col = h < 0.48 ? mix(horizon, mid, h / 0.48) : mix(mid, zenith, (h - 0.48) / 0.52);
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function compileShader(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error('Shader error:', gl.getShaderInfoLog(s));
    }
    return s;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    const p = gl.createProgram();
    gl.attachShader(p, compileShader(gl, gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(p, compileShader(gl, gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.error('Program link error:', gl.getProgramInfoLog(p));
    }
    return p;
  }

  function createMaterials(textures) {
    return {
      grass:         { tex: textures.grass, color: [0.96, 0.98, 0.94], spec: 0.04, shininess: 12 },
      sand:          { tex: textures.sand, color: [1.0, 0.97, 0.93], spec: 0.05, shininess: 10 },
      whiteSteel:    { tex: textures.whiteSteel, color: [0.98, 0.98, 1.0], spec: 0.28, shininess: 36 },
      weldGrey:      { tex: null, color: [0.68, 0.70, 0.72], spec: 0.22, shininess: 24 },
      darkHole:      { tex: null, color: [0.06, 0.07, 0.08], spec: 0.02, shininess: 8 },
      blackSteel:    { tex: null, color: [0.09, 0.10, 0.12], spec: 0.35, shininess: 40 },
      concreteWhite: { tex: textures.concreteWhite, color: [1.0, 1.0, 1.0], spec: 0.08, shininess: 14 },
      concreteBlue:  { tex: textures.concreteBlue, color: [0.98, 1.0, 1.0], spec: 0.16, shininess: 22 },
      concreteRed:   { tex: textures.concreteRed, color: [1.0, 0.95, 0.95], spec: 0.12, shininess: 18 },
      plinthLime:    { tex: textures.plinthLime, color: [0.96, 0.95, 0.92], spec: 0.04, shininess: 10 },
      concreteGrey:  { tex: textures.concreteGrey, color: [0.9, 0.9, 0.88], spec: 0.06, shininess: 10 },
      chalkWhite:    { tex: null, color: [0.92, 0.93, 0.90], spec: 0.02, shininess: 6 },
      woodPlank:     { tex: textures.woodPlank, color: [1.0, 0.98, 0.94], spec: 0.12, shininess: 16 },
      woodBalli:     { tex: textures.woodBalli, color: [1.0, 0.96, 0.90], spec: 0.10, shininess: 14 },
      rope:          { tex: textures.rope, color: [1.0, 0.98, 0.92], spec: 0.04, shininess: 8 },
      ammoCrate:     { tex: textures.ammoCrate, color: [1.0, 1.0, 1.0], spec: 0.14, shininess: 18 },
      bannerYellow:  { tex: textures.bannerYellow, color: [1, 1, 1], spec: 0.05, shininess: 10 },
      bannerWhite:   { tex: textures.bannerWhite, color: [1, 1, 1], spec: 0.05, shininess: 10 },
      bannerOlive:   { tex: textures.bannerOlive, color: [1, 1, 1], spec: 0.05, shininess: 10 },
      treeTrunk:     { tex: null, color: [0.34, 0.25, 0.17], spec: 0.02, shininess: 8 },
      treeLeaf:      { tex: null, color: [0.24, 0.39, 0.18], spec: 0.04, shininess: 8 },
      treeLeafDark:  { tex: null, color: [0.18, 0.30, 0.14], spec: 0.03, shininess: 8 },
    };
  }

  class SSBEngine {
    constructor(canvas, opts = {}) {
      this.canvas = canvas;
      this.interactive = opts.interactive !== false;
      this.autoRotate = Boolean(opts.autoRotate);
      this.onSelect = opts.onSelect || (() => {});
      this.onTransform = opts.onTransform || (() => {});
      this.onCameraMove = opts.onCameraMove || (() => {});
      this.onRender = opts.onRender || null;

      const gl = canvas.getContext('webgl', { antialias: true, alpha: false, preserveDrawingBuffer: false });
      if (!gl) {
        this.failed = true;
        return;
      }
      this.gl = gl;
      this.mainProg = createProgram(gl, MAIN_VS, MAIN_FS);
      this.shadowProg = createProgram(gl, SHADOW_VS, SHADOW_FS);
      this.skyProg = createProgram(gl, SKY_VS, SKY_FS);

      this.cacheUniforms();
      this.initShadowFBO();
      this.initSkyQuad();
      this.textures = SSB.Textures.buildAllTextures(gl);
      this.materials = createMaterials(this.textures);
      this.meshCache = new WeakMap();
      this.buildStaticGeos();

      // Scene state
      this.obstacleId = opts.obstacleId || 'twin-bracket-frame';
      this.envItems = [];
      this.obsItems = [];
      this.ruleZones = [];
      this.equipment = [];
      this.evalResult = { perItem: {}, diagnostics: [], summary: { level: 'neutral', text: '' } };
      this.selectedId = null;
      this.gizmoMode = 'move'; // 'move' | 'rotate'
      this.showRuleZones = false;

      // Camera state (spherical orbit around target)
      this.cam = { yaw: 0.68, pitch: 0.50, dist: 3.65, target: [0.12, 0.58, 0.0] };
      this.camGoal = { ...this.cam, target: [...this.cam.target] };
      this.sunDir = SSB.Math.V3.norm([0.62, 0.92, 0.48]);
      this.lastVP = SSB.Math.M4.identity();
      this.lastInvVP = SSB.Math.M4.identity();

      // Interaction state
      this.drag = null;
      this.active = true;

      this.loadObstacle(this.obstacleId);
      this.bindEvents();
      this.resize();
      this.loop();
    }

    cacheUniforms() {
      const gl = this.gl;
      this.uMain = {
        aPos: gl.getAttribLocation(this.mainProg, 'aPos'),
        aNorm: gl.getAttribLocation(this.mainProg, 'aNorm'),
        aUv: gl.getAttribLocation(this.mainProg, 'aUv'),
        uVP: gl.getUniformLocation(this.mainProg, 'uVP'),
        uLightVP: gl.getUniformLocation(this.mainProg, 'uLightVP'),
        uModel: gl.getUniformLocation(this.mainProg, 'uModel'),
        uNormalMat: gl.getUniformLocation(this.mainProg, 'uNormalMat'),
        uTex: gl.getUniformLocation(this.mainProg, 'uTex'),
        uShadowMap: gl.getUniformLocation(this.mainProg, 'uShadowMap'),
        uUseTex: gl.getUniformLocation(this.mainProg, 'uUseTex'),
        uColor: gl.getUniformLocation(this.mainProg, 'uColor'),
        uAlpha: gl.getUniformLocation(this.mainProg, 'uAlpha'),
        uSpec: gl.getUniformLocation(this.mainProg, 'uSpec'),
        uShininess: gl.getUniformLocation(this.mainProg, 'uShininess'),
        uSunDir: gl.getUniformLocation(this.mainProg, 'uSunDir'),
        uCamPos: gl.getUniformLocation(this.mainProg, 'uCamPos'),
        uFogColor: gl.getUniformLocation(this.mainProg, 'uFogColor'),
        uFogStart: gl.getUniformLocation(this.mainProg, 'uFogStart'),
        uFogEnd: gl.getUniformLocation(this.mainProg, 'uFogEnd'),
        uEmissive: gl.getUniformLocation(this.mainProg, 'uEmissive'),
        uUnlit: gl.getUniformLocation(this.mainProg, 'uUnlit'),
      };
      this.uShad = {
        aPos: gl.getAttribLocation(this.shadowProg, 'aPos'),
        uLightVP: gl.getUniformLocation(this.shadowProg, 'uLightVP'),
        uModel: gl.getUniformLocation(this.shadowProg, 'uModel'),
      };
      this.uSky = {
        aPos: gl.getAttribLocation(this.skyProg, 'aPos'),
        uPitchOffset: gl.getUniformLocation(this.skyProg, 'uPitchOffset'),
      };
    }

    initShadowFBO() {
      const gl = this.gl;
      this.shadowTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.shadowTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SHADOW_SIZE, SHADOW_SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      const rb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, SHADOW_SIZE, SHADOW_SIZE);

      this.shadowFbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.shadowTex, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    initSkyQuad() {
      const gl = this.gl;
      this.skyBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.skyBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    }

    buildStaticGeos() {
      const G = SSB.Geometry;
      const { M4 } = SSB.Math;

      this.equipGeos = {
        plank: G.createBox(2.4, 0.05, 0.26, 1, 1),
        plank_short: G.createBox(1.45, 0.045, 0.24, 1, 1),
        balli: G.transformGeo(G.createCylinder(0.042, 0.040, 2.6, 18), M4.rotZ(Math.PI / 2)),
        load: G.createBox(0.46, 0.34, 0.32, 1, 1),
        rope_straight: G.transformGeo(G.createCylinder(0.021, 0.021, 1.6, 12), M4.rotZ(Math.PI / 2)),
        rope_coil: G.mergeBuffers([
          G.createTorus(0.20, 0.022, 26, 10),
          G.transformGeo(G.createTorus(0.16, 0.021, 24, 10), M4.translate(0, 0.032, 0)),
          G.transformGeo(G.createTorus(0.12, 0.02, 22, 10), M4.translate(0, 0.062, 0)),
        ]),
        rope_drape: G.createTubeAlongCurve(
          Array.from({ length: 21 }, (_, i) => {
            const t = i / 20 - 0.5;
            const x = t * 1.6;
            const y = -(1 - Math.pow(t * 2, 2)) * 0.42;
            return [x, y, 0];
          }),
          0.022,
          10
        ),
      };

      // Gizmo reusable primitives
      this.gizmoGeos = {
        shaft: G.createCylinder(0.012, 0.012, 0.62, 10),
        head: G.createCylinder(0.001, 0.038, 0.13, 12),
        ring: G.createTorus(0.58, 0.014, 34, 8),
        box: G.createBox(1, 1, 1),
        dot: G.createSphere(0.045, 10, 12),
      };
    }

    uploadMesh(geo) {
      let cached = this.meshCache.get(geo);
      if (cached) return cached;
      const gl = this.gl;
      const vPos = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vPos);
      gl.bufferData(gl.ARRAY_BUFFER, geo.positions, gl.STATIC_DRAW);

      const vNorm = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vNorm);
      gl.bufferData(gl.ARRAY_BUFFER, geo.normals, gl.STATIC_DRAW);

      const vUv = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vUv);
      gl.bufferData(gl.ARRAY_BUFFER, geo.uvs, gl.STATIC_DRAW);

      const vIdx = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, vIdx);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.indices, gl.STATIC_DRAW);

      cached = { vPos, vNorm, vUv, vIdx, count: geo.indices.length };
      this.meshCache.set(geo, cached);
      return cached;
    }

    loadObstacle(obstacleId, resetCam = true) {
      this.obstacleId = obstacleId;
      const built = SSB.Obstacles.buildScene(obstacleId);
      this.envItems = built.envItems;
      this.obsItems = built.obsItems;
      this.ruleZones = built.ruleZones;
      if (resetCam && SSB.Data.DEMO_OBSTACLES[obstacleId]) {
        this.setCameraPreset(SSB.Data.DEMO_OBSTACLES[obstacleId].defaultCamera, true);
      }
    }

    setCameraPreset(preset, instant = false) {
      this.camGoal = {
        yaw: preset.yaw,
        pitch: preset.pitch,
        dist: preset.dist,
        target: [...preset.target],
      };
      if (instant) {
        this.cam = {
          yaw: preset.yaw,
          pitch: preset.pitch,
          dist: preset.dist,
          target: [...preset.target],
        };
      } else {
        this.onCameraMove();
      }
    }

    setEquipment(list, evalResult) {
      this.equipment = list;
      if (evalResult) this.evalResult = evalResult;
    }

    setSelected(id) {
      this.selectedId = id;
    }

    setGizmoMode(mode) {
      this.gizmoMode = mode;
    }

    setShowRuleZones(flag) {
      this.showRuleZones = flag;
    }

    raycastWorldPoint(clientX, clientY, fallbackAnchor = null) {
      const { M4, V3, rayFromScreen, intersectRayMesh, intersectRayPlane } = SSB.Math;
      const rect = this.canvas.getBoundingClientRect();
      const nx = ((clientX - rect.left) / (rect.width || 1)) * 2 - 1;
      const ny = 1 - ((clientY - rect.top) / (rect.height || 1)) * 2;
      const ray = rayFromScreen(nx, ny, this.lastInvVP);

      let best = null;
      let bestDist = Infinity;

      for (const it of this.obsItems) {
        const hit = intersectRayMesh(ray, it.geo, it.matrix, bestDist);
        if (hit && hit.dist < bestDist) {
          bestDist = hit.dist;
          best = { point: hit.point, normal: hit.normal, onSurface: true };
        }
      }

      for (const eq of this.equipment) {
        const geo = this.getEquipGeo(eq);
        const m = M4.composeTRS(eq.position, eq.rotation, [1, 1, 1]);
        const hit = intersectRayMesh(ray, geo, m, bestDist);
        if (hit && hit.dist < bestDist) {
          bestDist = hit.dist;
          best = { point: hit.point, normal: hit.normal, onSurface: true };
        }
      }

      const allowGround = !fallbackAnchor || fallbackAnchor[1] <= 0.08;
      if (allowGround) {
        const gHit = intersectRayPlane(ray, [0, 0, 0], [0, 1, 0]);
        if (gHit && Math.abs(gHit[0]) < 8.5 && Math.abs(gHit[2]) < 7.5) {
          const gd = V3.dist(ray.origin, gHit);
          if (gd < bestDist) {
            bestDist = gd;
            best = { point: gHit, normal: [0, 1, 0], onSurface: true };
          }
        }
      }

      if (!best) {
        const { eye } = this.getCameraVectors();
        const anchor = fallbackAnchor || this.cam.target;
        const planeNormal = V3.norm(V3.sub(eye, anchor));
        const airHit = intersectRayPlane(ray, anchor, planeNormal);
        if (!airHit) return null;
        return {
          point: [
            Math.max(-6, Math.min(6, airHit[0])),
            Math.max(0.02, Math.min(3.5, airHit[1])),
            Math.max(-6, Math.min(6, airHit[2])),
          ],
          onSurface: false,
        };
      }

      return {
        point: V3.add(best.point, V3.scale(best.normal, 0.005)),
        onSurface: true,
      };
    }

    projectWorldPoint(worldPt) {
      const rect = this.canvas.getBoundingClientRect();
      return SSB.Math.projectToScreen(worldPt, this.lastVP, rect.width, rect.height);
    }

    getEquipGeo(item) {
      if (item.type === 'rope') {
        if (item.ropeStyle === 'coil') return this.equipGeos.rope_coil;
        if (item.ropeStyle === 'drape') return this.equipGeos.rope_drape;
        return this.equipGeos.rope_straight;
      }
      return this.equipGeos[item.type] || this.equipGeos.plank;
    }

    getEquipMat(type) {
      if (type === 'plank' || type === 'plank_short') return 'woodPlank';
      if (type === 'balli') return 'woodBalli';
      if (type === 'rope') return 'rope';
      return 'ammoCrate';
    }

    getCameraVectors() {
      const { yaw, pitch, dist, target } = this.cam;
      const cp = Math.cos(pitch);
      const eye = [
        target[0] + dist * cp * Math.sin(yaw),
        target[1] + dist * Math.sin(pitch),
        target[2] + dist * cp * Math.cos(yaw),
      ];
      return { eye, target };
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
      }
    }

    getNormalizedPointer(e) {
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      return {
        px,
        py,
        w: rect.width,
        h: rect.height,
        nx: (px / rect.width) * 2 - 1,
        ny: 1 - (py / rect.height) * 2,
      };
    }

    screenToGroundPoint(clientX, clientY, planeY = 0.0) {
      const rect = this.canvas.getBoundingClientRect();
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = 1 - ((clientY - rect.top) / rect.height) * 2;
      const ray = SSB.Math.rayFromScreen(nx, ny, this.lastInvVP);
      const hit = SSB.Math.intersectRayPlane(ray, [0, planeY, 0], [0, 1, 0]);
      if (!hit) return [0, planeY, 0];
      return [
        Math.max(-5.5, Math.min(5.5, hit[0])),
        planeY,
        Math.max(-4.5, Math.min(4.5, hit[2])),
      ];
    }

    pickEquipment(nx, ny) {
      const { M4, rayFromScreen, intersectRayOBB } = SSB.Math;
      const ray = rayFromScreen(nx, ny, this.lastInvVP);
      let best = null, bestT = Infinity;
      for (const item of this.equipment) {
        const cat = SSB.Data.EQUIPMENT_CATALOG.find((c) => c.id === item.type);
        const dims = cat ? cat.dims : [1, 0.2, 0.2];
        const half = item.type === 'rope' && item.ropeStyle === 'coil'
          ? [0.28, 0.14, 0.28]
          : item.type === 'rope' && item.ropeStyle === 'drape'
          ? [0.85, 0.35, 0.14]
          : [dims[0] * 0.52 + 0.03, dims[1] * 0.52 + 0.04, dims[2] * 0.52 + 0.03];
        const m = M4.composeTRS(item.position, item.rotation, [1, 1, 1]);
        const t = intersectRayOBB(ray, m, half);
        if (t !== null && t < bestT) {
          bestT = t;
          best = item;
        }
      }
      return best;
    }

    pickGizmoAxis(nx, ny, item) {
      if (!item) return null;
      const { projectToScreen, pointDistToSegment2D } = SSB.Math;
      const rect = this.canvas.getBoundingClientRect();
      const px = (nx * 0.5 + 0.5) * rect.width;
      const py = (0.5 - ny * 0.5) * rect.height;
      const origin = item.position;

      if (this.gizmoMode === 'move') {
        const axes = [
          { axis: 'x', dir: [1, 0, 0] },
          { axis: 'y', dir: [0, 1, 0] },
          { axis: 'z', dir: [0, 0, 1] },
        ];
        const p0 = projectToScreen(origin, this.lastVP, rect.width, rect.height);
        if (!p0) return null;
        let best = null, bestD = 18;
        for (const a of axes) {
          const tip = [origin[0] + a.dir[0] * 0.72, origin[1] + a.dir[1] * 0.72, origin[2] + a.dir[2] * 0.72];
          const p1 = projectToScreen(tip, this.lastVP, rect.width, rect.height);
          if (!p1) continue;
          const d = pointDistToSegment2D(px, py, p0[0], p0[1], p1[0], p1[1]);
          if (d < bestD) { bestD = d; best = a.axis; }
        }
        return best;
      } else {
        // Rotate rings
        const ringDefs = [
          { axis: 'y', pts: (a) => [origin[0] + Math.cos(a) * 0.58, origin[1], origin[2] + Math.sin(a) * 0.58] },
          { axis: 'x', pts: (a) => [origin[0], origin[1] + Math.cos(a) * 0.58, origin[2] + Math.sin(a) * 0.58] },
          { axis: 'z', pts: (a) => [origin[0] + Math.cos(a) * 0.58, origin[1] + Math.sin(a) * 0.58, origin[2]] },
        ];
        let best = null, bestD = 15;
        for (const r of ringDefs) {
          let prev = null;
          for (let i = 0; i <= 24; i++) {
            const p = projectToScreen(r.pts((i / 24) * Math.PI * 2), this.lastVP, rect.width, rect.height);
            if (prev && p) {
              const d = pointDistToSegment2D(px, py, prev[0], prev[1], p[0], p[1]);
              if (d < bestD) { bestD = d; best = r.axis; }
            }
            prev = p;
          }
        }
        return best;
      }
    }

    bindEvents() {
      const c = this.canvas;
      c.addEventListener('contextmenu', (e) => e.preventDefault());
      this.activePointers = new Map();
      this.pinchState = null;

      c.addEventListener('pointerdown', (e) => {
        try { c.setPointerCapture(e.pointerId); } catch {}
        this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        // 2-finger touch => Pinch to Zoom & Pan
        if (this.activePointers.size === 2) {
          this.drag = null;
          const pts = Array.from(this.activePointers.values());
          this.pinchState = {
            dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1,
            midX: (pts[0].x + pts[1].x) * 0.5,
            midY: (pts[0].y + pts[1].y) * 0.5,
          };
          return;
        }
        if (this.activePointers.size > 2) return;

        const ptr = this.getNormalizedPointer(e);
        this.autoRotate = false;

        // Right-click or Shift+Drag => Pan camera
        if (e.button === 2 || (e.button === 0 && e.shiftKey)) {
          this.drag = { type: 'pan', x: e.clientX, y: e.clientY };
          return;
        }

        // Middle-click or Alt+Left-drag => Orbit camera
        if (e.button === 1 || (e.button === 0 && e.altKey)) {
          this.drag = { type: 'orbit', x: e.clientX, y: e.clientY, moved: true };
          return;
        }

        if (this.interactive && e.button === 0) {
          const sel = this.equipment.find((it) => it.id === this.selectedId);
          // 1) Check Gizmo axis hit first
          if (sel) {
            const axis = this.pickGizmoAxis(ptr.nx, ptr.ny, sel);
            if (axis) {
              const { rayFromScreen, intersectRayPlane } = SSB.Math;
              const ray = rayFromScreen(ptr.nx, ptr.ny, this.lastInvVP);
              if (this.gizmoMode === 'move') {
                const planeN = axis === 'y'
                  ? [Math.sin(this.cam.yaw), 0, Math.cos(this.cam.yaw)]
                  : [0, 1, 0];
                const hit = intersectRayPlane(ray, sel.position, planeN) || sel.position;
                this.drag = {
                  type: 'gizmo-move',
                  axis,
                  itemId: sel.id,
                  startPos: [...sel.position],
                  startHit: [...hit],
                };
              } else {
                this.drag = {
                  type: 'gizmo-rot',
                  axis,
                  itemId: sel.id,
                  startX: e.clientX,
                  startY: e.clientY,
                  startRot: [...sel.rotation],
                };
              }
              return;
            }
          }

          // 2) Check equipment body hit
          const hitItem = this.pickEquipment(ptr.nx, ptr.ny);
          if (hitItem) {
            this.selectedId = hitItem.id;
            this.onSelect(hitItem.id);
            const ray = SSB.Math.rayFromScreen(ptr.nx, ptr.ny, this.lastInvVP);
            const hit = SSB.Math.intersectRayPlane(ray, hitItem.position, [0, 1, 0]) || hitItem.position;
            this.drag = {
              type: 'body-drag',
              itemId: hitItem.id,
              startPos: [...hitItem.position],
              startHit: [...hit],
              moved: false,
            };
            return;
          }
        }

        // 3) Empty canvas => Orbit
        this.drag = { type: 'orbit', x: e.clientX, y: e.clientY, moved: false };
      });

      c.addEventListener('pointermove', (e) => {
        if (this.activePointers.has(e.pointerId)) {
          this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }

        // Handle 2-finger pinch zoom + 2-finger pan
        if (this.activePointers.size === 2 && this.pinchState) {
          const pts = Array.from(this.activePointers.values());
          const newDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
          const newMidX = (pts[0].x + pts[1].x) * 0.5;
          const newMidY = (pts[0].y + pts[1].y) * 0.5;

          const ratio = this.pinchState.dist / newDist;
          this.camGoal.dist = Math.max(1.4, Math.min(14.5, this.camGoal.dist * ratio));

          const mdx = newMidX - this.pinchState.midX;
          const mdy = newMidY - this.pinchState.midY;
          const right = [Math.cos(this.cam.yaw), 0, -Math.sin(this.cam.yaw)];
          const s = this.cam.dist * 0.0014;
          this.camGoal.target[0] -= right[0] * mdx * s;
          this.camGoal.target[2] -= right[2] * mdx * s;
          this.camGoal.target[1] = Math.max(0.1, Math.min(2.5, this.camGoal.target[1] + mdy * s));

          this.pinchState = { dist: newDist, midX: newMidX, midY: newMidY };
          this.onCameraMove();
          return;
        }

        if (!this.drag) return;

        const dx = e.clientX - (this.drag.x || 0);
        const dy = e.clientY - (this.drag.y || 0);

        if (this.drag.type === 'orbit') {
          if (Math.hypot(dx, dy) > 2) {
            this.drag.moved = true;
            this.onCameraMove();
          }
          this.camGoal.yaw -= dx * 0.0075;
          this.camGoal.pitch = Math.max(0.08, Math.min(1.48, this.camGoal.pitch + dy * 0.0065));
          this.drag.x = e.clientX;
          this.drag.y = e.clientY;
        } else if (this.drag.type === 'pan') {
          if (Math.hypot(dx, dy) > 1) this.onCameraMove();
          const right = [Math.cos(this.cam.yaw), 0, -Math.sin(this.cam.yaw)];
          const s = this.cam.dist * 0.0014;
          this.camGoal.target[0] -= right[0] * dx * s;
          this.camGoal.target[2] -= right[2] * dx * s;
          this.camGoal.target[1] = Math.max(0.1, Math.min(2.5, this.camGoal.target[1] + dy * s));
          this.drag.x = e.clientX;
          this.drag.y = e.clientY;
        } else if (this.drag.type === 'gizmo-move' || this.drag.type === 'body-drag') {
          const item = this.equipment.find((it) => it.id === this.drag.itemId);
          if (!item) return;
          const ptr = this.getNormalizedPointer(e);
          const ray = SSB.Math.rayFromScreen(ptr.nx, ptr.ny, this.lastInvVP);
          const planeN = (this.drag.type === 'gizmo-move' && this.drag.axis === 'y')
            ? [Math.sin(this.cam.yaw), 0, Math.cos(this.cam.yaw)]
            : [0, 1, 0];
          const hit = SSB.Math.intersectRayPlane(ray, this.drag.startPos, planeN);
          if (!hit) return;
          const d = [hit[0] - this.drag.startHit[0], hit[1] - this.drag.startHit[1], hit[2] - this.drag.startHit[2]];
          const np = [...this.drag.startPos];
          if (this.drag.type === 'body-drag') {
            np[0] = Math.max(-5.5, Math.min(5.5, np[0] + d[0]));
            np[2] = Math.max(-4.5, Math.min(4.5, np[2] + d[2]));
            this.drag.moved = true;
          } else {
            const idx = this.drag.axis === 'x' ? 0 : this.drag.axis === 'y' ? 1 : 2;
            np[idx] += d[idx];
            if (idx === 1) np[1] = Math.max(0.03, Math.min(3.2, np[1]));
            else if (idx === 0) np[0] = Math.max(-5.5, Math.min(5.5, np[0]));
            else np[2] = Math.max(-4.5, Math.min(4.5, np[2]));
          }
          this.onTransform(item.id, { position: np });
        } else if (this.drag.type === 'gizmo-rot') {
          const item = this.equipment.find((it) => it.id === this.drag.itemId);
          if (!item) return;
          const delta = (e.clientX - this.drag.startX) * 0.015;
          const nr = [...this.drag.startRot];
          if (this.drag.axis === 'x') nr[0] += delta;
          if (this.drag.axis === 'y') nr[1] += delta;
          if (this.drag.axis === 'z') nr[2] += delta;
          this.onTransform(item.id, { rotation: nr });
        }
      });

      const endDrag = (e) => {
        if (e && this.activePointers.has(e.pointerId)) {
          this.activePointers.delete(e.pointerId);
        }
        if (this.activePointers.size < 2) {
          this.pinchState = null;
        }
        if (this.drag && this.drag.type === 'orbit' && !this.drag.moved && this.interactive) {
          this.selectedId = null;
          this.onSelect(null);
        }
        this.drag = null;
      };
      c.addEventListener('pointerup', endDrag);
      c.addEventListener('pointercancel', endDrag);

      c.addEventListener('wheel', (e) => {
        e.preventDefault();
        this.camGoal.dist = Math.max(1.4, Math.min(14.5, this.camGoal.dist * (e.deltaY > 0 ? 1.09 : 0.91)));
        this.onCameraMove();
      }, { passive: false });

      window.addEventListener('resize', () => this.resize());
    }

    drawMeshShadow(geo, modelMat) {
      const gl = this.gl;
      const m = this.uploadMesh(geo);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.vPos);
      gl.enableVertexAttribArray(this.uShad.aPos);
      gl.vertexAttribPointer(this.uShad.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.vIdx);
      gl.uniformMatrix4fv(this.uShad.uModel, false, modelMat);
      gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
    }

    drawMeshLit(geo, modelMat, mat, extra = {}) {
      const gl = this.gl;
      const m = this.uploadMesh(geo);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.vPos);
      gl.enableVertexAttribArray(this.uMain.aPos);
      gl.vertexAttribPointer(this.uMain.aPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, m.vNorm);
      gl.enableVertexAttribArray(this.uMain.aNorm);
      gl.vertexAttribPointer(this.uMain.aNorm, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, m.vUv);
      gl.enableVertexAttribArray(this.uMain.aUv);
      gl.vertexAttribPointer(this.uMain.aUv, 2, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.vIdx);
      gl.uniformMatrix4fv(this.uMain.uModel, false, modelMat);
      gl.uniformMatrix3fv(this.uMain.uNormalMat, false, SSB.Math.M4.normalMat3(modelMat));

      if (mat.tex) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, mat.tex);
        gl.uniform1i(this.uMain.uTex, 0);
        gl.uniform1f(this.uMain.uUseTex, 1.0);
      } else {
        gl.uniform1f(this.uMain.uUseTex, 0.0);
      }

      gl.uniform3fv(this.uMain.uColor, extra.color || mat.color);
      gl.uniform1f(this.uMain.uAlpha, extra.alpha !== undefined ? extra.alpha : 1.0);
      gl.uniform1f(this.uMain.uSpec, mat.spec);
      gl.uniform1f(this.uMain.uShininess, mat.shininess);
      gl.uniform3fv(this.uMain.uEmissive, extra.emissive || [0, 0, 0]);
      gl.uniform1f(this.uMain.uUnlit, extra.unlit ? 1.0 : 0.0);

      gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
    }

    renderFrame() {
      if (this.failed) return;
      this.resize();
      const gl = this.gl;
      const w = this.canvas.width, h = this.canvas.height;
      const { M4, V3 } = SSB.Math;

      if (this.autoRotate) this.camGoal.yaw += 0.0028;

      // Smooth damped camera transition
      const s = 0.14;
      this.cam.yaw += (this.camGoal.yaw - this.cam.yaw) * s;
      this.cam.pitch += (this.camGoal.pitch - this.cam.pitch) * s;
      this.cam.dist += (this.camGoal.dist - this.cam.dist) * s;
      this.cam.target = V3.lerp(this.cam.target, this.camGoal.target, s);

      const { eye, target } = this.getCameraVectors();
      const proj = M4.perspective(0.76, w / h, 0.1, 90);
      const view = M4.lookAt(eye, target);
      const vp = M4.multiply(proj, view);
      this.lastVP = vp;
      this.lastInvVP = M4.invert(vp) || M4.identity();

      // Orthographic sun shadow camera
      const extent = this.obstacleId === 'combined-ground' ? 7.6 : 5.4;
      const lightPos = V3.scale(this.sunDir, 16);
      const lightView = M4.lookAt(lightPos, [0, 0.35, 0]);
      const lightProj = M4.ortho(-extent, extent, -extent, extent, 1.0, 38.0);
      const lightVP = M4.multiply(lightProj, lightView);

      // 1. SHADOW PASS
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFbo);
      gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
      gl.clearColor(1, 1, 1, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.useProgram(this.shadowProg);
      gl.uniformMatrix4fv(this.uShad.uLightVP, false, lightVP);

      for (const it of this.envItems) {
        if (it.castShadow) this.drawMeshShadow(it.geo, it.matrix);
      }
      for (const it of this.obsItems) {
        if (it.castShadow) this.drawMeshShadow(it.geo, it.matrix);
      }
      for (const eq of this.equipment) {
        const m = M4.composeTRS(eq.position, eq.rotation, [1, 1, 1]);
        this.drawMeshShadow(this.getEquipGeo(eq), m);
      }

      // 2. SKY GRADIENT PASS
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(this.skyProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.skyBuf);
      gl.enableVertexAttribArray(this.uSky.aPos);
      gl.vertexAttribPointer(this.uSky.aPos, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1f(this.uSky.uPitchOffset, (this.cam.pitch - 0.45) * 0.65);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // 3. MAIN LIT PASS
      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(this.mainProg);
      gl.uniformMatrix4fv(this.uMain.uVP, false, vp);
      gl.uniformMatrix4fv(this.uMain.uLightVP, false, lightVP);
      gl.uniform3fv(this.uMain.uSunDir, this.sunDir);
      gl.uniform3fv(this.uMain.uCamPos, eye);
      gl.uniform3fv(this.uMain.uFogColor, [0.76, 0.85, 0.91]);
      gl.uniform1f(this.uMain.uFogStart, 13.0);
      gl.uniform1f(this.uMain.uFogEnd, 42.0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.shadowTex);
      gl.uniform1i(this.uMain.uShadowMap, 1);

      for (const it of this.envItems) {
        this.drawMeshLit(it.geo, it.matrix, this.materials[it.mat] || this.materials.whiteSteel);
      }
      for (const it of this.obsItems) {
        this.drawMeshLit(it.geo, it.matrix, this.materials[it.mat] || this.materials.whiteSteel);
      }

      // Equipment items with live rule-status highlight tint
      for (const eq of this.equipment) {
        const m = M4.composeTRS(eq.position, eq.rotation, [1, 1, 1]);
        const isSel = eq.id === this.selectedId;
        const st = this.evalResult.perItem[eq.id]?.status || 'ok';
        let emissive = [0, 0, 0];
        if (st === 'error') emissive = [0.42, 0.04, 0.04];
        else if (st === 'warn') emissive = [0.34, 0.22, 0.02];
        else if (this.evalResult.perItem[eq.id]?.socketSeated) emissive = [0.05, 0.28, 0.12];
        else if (isSel) emissive = [0.16, 0.13, 0.04];
        this.drawMeshLit(this.getEquipGeo(eq), m, this.materials[this.getEquipMat(eq.type)], { emissive });
      }

      // 4. OPTIONAL X-RAY GTO RULE ZONES OVERLAY
      if (this.showRuleZones) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        for (const z of this.ruleZones) {
          const sx = z.max[0] - z.min[0];
          const sy = Math.max(0.03, z.max[1] - z.min[1]);
          const sz = z.max[2] - z.min[2];
          const cx = (z.min[0] + z.max[0]) / 2;
          const cy = (z.min[1] + z.max[1]) / 2;
          const cz = (z.min[2] + z.max[2]) / 2;
          const m = M4.composeTRS([cx, cy, cz], [0, 0, 0], [sx + 0.015, sy + 0.015, sz + 0.015]);
          const col = z.rule === 'red' ? [0.95, 0.18, 0.18]
            : z.rule === 'blue' ? [0.10, 0.65, 0.98]
            : z.rule === 'socket' ? [0.20, 0.90, 0.45]
            : [0.95, 0.98, 1.0];
          this.drawMeshLit(this.gizmoGeos.box, m, { tex: null, color: col, spec: 0, shininess: 1 }, {
            alpha: z.rule === 'red' ? 0.36 : 0.24,
            unlit: true,
          });
        }
        gl.depthMask(true);
        gl.disable(gl.BLEND);
      }

      // 5. INTERACTIVE 3D GIZMO (drawn on top without depth fighting)
      if (this.interactive && this.selectedId) {
        const sel = this.equipment.find((it) => it.id === this.selectedId);
        if (sel) {
          gl.clear(gl.DEPTH_BUFFER_BIT);
          const p = sel.position;
          const unlit = { unlit: true };
          const base = { tex: null, spec: 0, shininess: 1, color: [1, 1, 1] };

          if (this.gizmoMode === 'move') {
            // Center brass anchor dot
            this.drawMeshLit(this.gizmoGeos.dot, M4.translate(p[0], p[1], p[2]), { ...base, color: [0.94, 0.75, 0.30] }, unlit);
            // X Arrow (Red)
            this.drawMeshLit(this.gizmoGeos.shaft, M4.composeTRS([p[0] + 0.31, p[1], p[2]], [0, 0, -Math.PI / 2]), { ...base, color: [0.94, 0.26, 0.26] }, unlit);
            this.drawMeshLit(this.gizmoGeos.head,  M4.composeTRS([p[0] + 0.66, p[1], p[2]], [0, 0, -Math.PI / 2]), { ...base, color: [0.94, 0.26, 0.26] }, unlit);
            // Y Arrow (Green)
            this.drawMeshLit(this.gizmoGeos.shaft, M4.translate(p[0], p[1] + 0.31, p[2]), { ...base, color: [0.24, 0.86, 0.44] }, unlit);
            this.drawMeshLit(this.gizmoGeos.head,  M4.translate(p[0], p[1] + 0.66, p[2]), { ...base, color: [0.24, 0.86, 0.44] }, unlit);
            // Z Arrow (Blue)
            this.drawMeshLit(this.gizmoGeos.shaft, M4.composeTRS([p[0], p[1], p[2] + 0.31], [Math.PI / 2, 0, 0]), { ...base, color: [0.22, 0.62, 0.98] }, unlit);
            this.drawMeshLit(this.gizmoGeos.head,  M4.composeTRS([p[0], p[1], p[2] + 0.66], [Math.PI / 2, 0, 0]), { ...base, color: [0.22, 0.62, 0.98] }, unlit);
          } else {
            // Rotation rings
            this.drawMeshLit(this.gizmoGeos.ring, M4.translate(p[0], p[1], p[2]), { ...base, color: [0.24, 0.86, 0.44] }, unlit); // Y ring (horizontal)
            this.drawMeshLit(this.gizmoGeos.ring, M4.composeTRS(p, [0, 0, Math.PI / 2]), { ...base, color: [0.94, 0.26, 0.26] }, unlit); // X ring
            this.drawMeshLit(this.gizmoGeos.ring, M4.composeTRS(p, [Math.PI / 2, 0, 0]), { ...base, color: [0.22, 0.62, 0.98] }, unlit); // Z ring
          }
        }
      }

      if (this.onRender) this.onRender();
    }

    loop() {
      if (!this.active) return;
      this.renderFrame();
      requestAnimationFrame(() => this.loop());
    }

    destroy() {
      this.active = false;
    }
  }

  SSB.Engine = SSBEngine;
})(window.SSB);
