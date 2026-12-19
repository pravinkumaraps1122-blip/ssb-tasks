window.SSB = window.SSB || {};

(function (SSB) {
  function rand(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function makeCanvas(w = 512, h = 512) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return [c, c.getContext('2d')];
  }

  function createGrassTexture() {
    const [c, ctx] = makeCanvas(512, 512);
    const r = rand(1101);
    ctx.fillStyle = '#5c723f';
    ctx.fillRect(0, 0, 512, 512);

    // Patchy lawn variations matching Indian SSB ground photo
    for (let i = 0; i < 160; i++) {
      const x = r() * 512, y = r() * 512, rad = 18 + r() * 54;
      const pick = r();
      const grad = ctx.createRadialGradient(x, y, 2, x, y, rad);
      if (pick < 0.22) {
        grad.addColorStop(0, 'rgba(138, 126, 94, 0.34)');
        grad.addColorStop(1, 'rgba(138, 126, 94, 0)');
      } else if (pick < 0.62) {
        grad.addColorStop(0, 'rgba(72, 95, 48, 0.38)');
        grad.addColorStop(1, 'rgba(72, 95, 48, 0)');
      } else {
        grad.addColorStop(0, 'rgba(116, 134, 68, 0.32)');
        grad.addColorStop(1, 'rgba(116, 134, 68, 0)');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }

    // Fine grass blades
    for (let i = 0; i < 3800; i++) {
      const x = r() * 512, y = r() * 512;
      const len = 3 + r() * 6;
      const ang = (r() - 0.5) * 0.9;
      ctx.strokeStyle = r() > 0.45 ? 'rgba(66, 88, 38, 0.42)' : 'rgba(142, 152, 90, 0.32)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.sin(ang) * len, y - Math.cos(ang) * len);
      ctx.stroke();
    }
    return c;
  }

  function createSandTexture() {
    const [c, ctx] = makeCanvas(512, 512);
    const r = rand(2203);
    ctx.fillStyle = '#9e8d72';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle shaded sand mounds / footprints like Photo #1
    for (let i = 0; i < 120; i++) {
      const x = r() * 512, y = r() * 512, rad = 14 + r() * 48;
      const grad = ctx.createRadialGradient(x, y, 2, x, y, rad);
      const dark = r() > 0.48;
      grad.addColorStop(0, dark ? 'rgba(84, 72, 55, 0.24)' : 'rgba(196, 180, 150, 0.22)');
      grad.addColorStop(1, 'rgba(158, 141, 114, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }

    // Footprint ripples
    for (let i = 0; i < 26; i++) {
      const x = r() * 512, y = r() * 512;
      ctx.strokeStyle = 'rgba(72, 60, 44, 0.22)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(x, y, 14 + r() * 10, 7 + r() * 5, r() * Math.PI, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Sand grain & pebbles
    for (let i = 0; i < 4500; i++) {
      const x = r() * 512, y = r() * 512;
      const sz = r() > 0.94 ? 2.4 : 1.1;
      ctx.fillStyle = r() > 0.5 ? 'rgba(65, 55, 42, 0.28)' : 'rgba(220, 206, 182, 0.28)';
      ctx.fillRect(x, y, sz, sz);
    }
    return c;
  }

  function createWhiteSteelTexture() {
    const [c, ctx] = makeCanvas(256, 256);
    const r = rand(3307);
    ctx.fillStyle = '#e7edf3';
    ctx.fillRect(0, 0, 256, 256);

    // Light brushed satin sheen & faint dust/scuffs
    for (let i = 0; i < 180; i++) {
      const x = r() * 256, y = r() * 256, rad = 4 + r() * 22;
      const grad = ctx.createRadialGradient(x, y, 1, x, y, rad);
      grad.addColorStop(0, r() > 0.5 ? 'rgba(175, 182, 190, 0.16)' : 'rgba(255, 255, 255, 0.2)');
      grad.addColorStop(1, 'rgba(231, 237, 243, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // Small paint chips & outdoor grit matching Photo #1
    for (let i = 0; i < 140; i++) {
      const x = r() * 256, y = r() * 256;
      ctx.fillStyle = r() > 0.6 ? 'rgba(92, 86, 78, 0.26)' : 'rgba(130, 126, 120, 0.2)';
      ctx.fillRect(x, y, 1 + r() * 2.5, 1 + r() * 2);
    }
    return c;
  }

  function createPaintedConcrete(baseHex, scuffHex, lightHex, seed) {
    const [c, ctx] = makeCanvas(256, 256);
    const r = rand(seed);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 120; i++) {
      const x = r() * 256, y = r() * 256, rad = 8 + r() * 34;
      const grad = ctx.createRadialGradient(x, y, 1, x, y, rad);
      grad.addColorStop(0, r() > 0.45 ? scuffHex : lightHex);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // Subtle speckle
    for (let i = 0; i < 1200; i++) {
      const x = r() * 256, y = r() * 256;
      ctx.fillStyle = r() > 0.5 ? scuffHex : lightHex;
      ctx.fillRect(x, y, 1.5, 1.5);
    }
    return c;
  }

  function createWoodPlankTexture() {
    const [c, ctx] = makeCanvas(512, 128);
    const r = rand(5501);
    ctx.fillStyle = '#b4804a';
    ctx.fillRect(0, 0, 512, 128);

    // Timber grain lines
    for (let y = 0; y < 128; y += 2) {
      const shade = Math.sin(y * 0.22) * 16 + (r() - 0.5) * 18;
      ctx.fillStyle = `rgb(${178 + shade}, ${126 + shade * 0.72}, ${72 + shade * 0.45})`;
      ctx.fillRect(0, y, 512, 2);
    }

    // Subtle knots & scuff streaks
    for (let i = 0; i < 18; i++) {
      const x = r() * 512, y = r() * 128;
      ctx.strokeStyle = 'rgba(78, 48, 22, 0.35)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(x, y, 8 + r() * 14, 2 + r() * 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Painted military stencil end stripes
    ctx.fillStyle = 'rgba(240, 240, 234, 0.75)';
    ctx.fillRect(0, 0, 14, 128);
    ctx.fillRect(498, 0, 14, 128);
    return c;
  }

  function createBalliTexture() {
    const [c, ctx] = makeCanvas(256, 256);
    const r = rand(6607);
    ctx.fillStyle = '#9a7449';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 220; i++) {
      const x = r() * 256;
      ctx.fillStyle = r() > 0.5 ? 'rgba(62, 42, 20, 0.28)' : 'rgba(186, 150, 102, 0.26)';
      ctx.fillRect(x, 0, 1 + r() * 3, 256);
    }
    return c;
  }

  function createRopeTexture() {
    const [c, ctx] = makeCanvas(128, 128);
    ctx.fillStyle = '#c4a86b';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#7e6334';
    ctx.lineWidth = 6;
    for (let i = -128; i < 256; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 128, 128);
      ctx.stroke();
    }
    ctx.strokeStyle = '#e3cd98';
    ctx.lineWidth = 2;
    for (let i = -128; i < 256; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i + 6, 0);
      ctx.lineTo(i + 134, 128);
      ctx.stroke();
    }
    return c;
  }

  function createAmmoCrateTexture() {
    const [c, ctx] = makeCanvas(256, 256);
    const r = rand(7703);
    ctx.fillStyle = '#475738';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#2c3622';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 242, 242);
    ctx.strokeStyle = '#62764e';
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, 216, 216);

    // Subtle grit
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = r() > 0.5 ? 'rgba(20,25,16,0.22)' : 'rgba(130,145,110,0.18)';
      ctx.fillRect(r() * 256, r() * 256, 2, 2);
    }

    // Stencil text
    ctx.fillStyle = '#e8dfc4';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LOAD', 128, 118);
    ctx.font = 'bold 18px monospace';
    ctx.fillStyle = '#d4a64a';
    ctx.fillText('GTO • 15 KG', 128, 152);
    return c;
  }

  function createWallBanner(bgColor, textColor, line1, line2, accentColor) {
    const [c, ctx] = makeCanvas(512, 160);
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 512, 160);
    ctx.fillStyle = accentColor;
    ctx.fillRect(0, 0, 512, 10);
    ctx.fillRect(0, 150, 512, 10);
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 16, 496, 128);
    ctx.fillStyle = textColor;
    ctx.font = 'bold 42px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(line1, 256, 78);
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(line2, 256, 116);
    return c;
  }

  function buildAllTextures(gl) {
    function upload(canvas, repeat = true) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
      return tex;
    }

    return {
      grass: upload(createGrassTexture(), true),
      sand: upload(createSandTexture(), true),
      whiteSteel: upload(createWhiteSteelTexture(), true),
      concreteWhite: upload(createPaintedConcrete('#edf2f7', 'rgba(130,140,148,0.14)', 'rgba(255,255,255,0.22)', 4101), true),
      concreteBlue: upload(createPaintedConcrete('#28b0ec', 'rgba(18,118,176,0.22)', 'rgba(170,235,255,0.28)', 4202), true),
      concreteRed: upload(createPaintedConcrete('#ce3333', 'rgba(110,18,18,0.24)', 'rgba(255,145,130,0.18)', 4303), true),
      plinthLime: upload(createPaintedConcrete('#e2e4df', 'rgba(128,125,112,0.28)', 'rgba(250,250,246,0.25)', 4404), true),
      concreteGrey: upload(createPaintedConcrete('#8e918c', 'rgba(56,58,52,0.32)', 'rgba(175,178,172,0.2)', 4505), true),
      woodPlank: upload(createWoodPlankTexture(), false),
      woodBalli: upload(createBalliTexture(), true),
      rope: upload(createRopeTexture(), true),
      ammoCrate: upload(createAmmoCrateTexture(), false),
      bannerYellow: upload(createWallBanner('#d99b26', '#161614', 'SSB GTO ARENA', 'COURAGE • HONOR • DUTY', '#1e281d'), false),
      bannerWhite: upload(createWallBanner('#eef0ec', '#1a3826', 'VIRTUAL SSB GROUND', 'PLAN • LEAD • ACHIEVE', '#5d7343'), false),
      bannerOlive: upload(createWallBanner('#3a4a2e', '#f0e9d4', 'OFFICERS TRAINING', 'PGT • HGT • COMMAND TASK', '#d4a64a'), false),
    };
  }

  SSB.Textures = { buildAllTextures };
})(window.SSB);
