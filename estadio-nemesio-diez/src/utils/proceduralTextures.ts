import * as THREE from 'three';

function createNoiseCanvas(w: number, h: number, base: number, variance: number, scale = 1): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = base + (Math.random() - 0.5) * variance;
    const v = Math.max(0, Math.min(255, n));
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  if (scale > 1) {
    const out = document.createElement('canvas');
    out.width = w * scale;
    out.height = h * scale;
    const octx = out.getContext('2d')!;
    octx.imageSmoothingEnabled = true;
    octx.drawImage(canvas, 0, 0, out.width, out.height);
    return out;
  }
  return canvas;
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, outerR: number, innerR: number, points = 5) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function drawTolucaCrest(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
  ctx.save();
  // Outer red ring
  ctx.fillStyle = '#cc001f';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = radius * 0.08;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  // Inner white ring
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.82, 0, Math.PI * 2);
  ctx.fill();

  // Inner red shield circle
  ctx.fillStyle = '#cc001f';
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.68, 0, Math.PI * 2);
  ctx.fill();

  // Bold white "T" monogram
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${Math.round(radius * 0.95)}px Inter, Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('T', cx, cy + radius * 0.05);

  // Subtle gold crown arc of stars on top
  ctx.fillStyle = '#facc15';
  for (let i = -2; i <= 2; i++) {
    const a = -Math.PI / 2 + i * 0.24;
    drawStar(ctx, cx + Math.cos(a) * radius * 1.18, cy + Math.sin(a) * radius * 1.18, radius * 0.11, radius * 0.045);
  }
  ctx.restore();
}

/**
 * 1. Vibrant FIFA-quality mowed pitch turf matching Estadio Nemesio Diez's crisp green stripes.
 */
export function createPitchTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 2048;
  const h = 1326;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#2d7a2b';
  ctx.fillRect(0, 0, w, h);

  // 18 crisp alternating mowed bands (bright lime-emerald & deep turf green like Photo 1)
  const stripes = 18;
  const stripeW = w / stripes;
  for (let i = 0; i < stripes; i++) {
    const grad = ctx.createLinearGradient(i * stripeW, 0, (i + 1) * stripeW, 0);
    if (i % 2 === 0) {
      grad.addColorStop(0, '#4ea334');
      grad.addColorStop(0.5, '#59b23a');
      grad.addColorStop(1, '#4ca032');
    } else {
      grad.addColorStop(0, '#327c27');
      grad.addColorStop(0.5, '#38872c');
      grad.addColorStop(1, '#307726');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(i * stripeW, 0, stripeW + 1, h);
  }

  // Subtle cross-mow sheen
  ctx.globalAlpha = 0.06;
  const hStripes = 12;
  const hStep = h / hStripes;
  for (let j = 0; j < hStripes; j++) {
    if (j % 2 === 0) {
      ctx.fillStyle = '#dcfce7';
      ctx.fillRect(0, j * hStep, w, hStep);
    }
  }
  ctx.globalAlpha = 1;

  // Fine organic blade grain
  const grain = createNoiseCanvas(512, 512, 128, 64, 4);
  ctx.globalAlpha = 0.08;
  ctx.globalCompositeOperation = 'overlay';
  ctx.drawImage(grain, 0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;

  // Goalmouth subtle wear
  const drawWear = (cx: number, cy: number, rx: number, ry: number, alpha: number) => {
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    g.addColorStop(0, `rgba(110, 96, 56, ${alpha})`);
    g.addColorStop(1, 'rgba(110, 96, 56, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawWear(125, h / 2, 50, 80, 0.2);
  drawWear(w - 125, h / 2, 50, 80, 0.2);

  // Crisp regulation white pitch lines
  const padX = 72;
  const padY = 62;
  const fw = w - padX * 2;
  const fh = h - padY * 2;
  const scale = fw / 105;

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.strokeRect(padX, padY, fw, fh);

  // Halfway line & center circle
  ctx.beginPath();
  ctx.moveTo(w / 2, padY);
  ctx.lineTo(w / 2, padY + fh);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 9.15 * scale, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 6.5, 0, Math.PI * 2);
  ctx.fill();

  const penD = 16.5 * scale;
  const penW = 40.32 * scale;
  const goalD = 5.5 * scale;
  const goalW = 18.32 * scale;
  const penSpot = 11 * scale;

  // Left penalty & goal boxes
  ctx.strokeRect(padX, h / 2 - penW / 2, penD, penW);
  ctx.strokeRect(padX, h / 2 - goalW / 2, goalD, goalW);
  ctx.beginPath();
  ctx.arc(padX + penSpot, h / 2, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(padX + penSpot, h / 2, 9.15 * scale, -0.65, 0.65);
  ctx.stroke();

  // Right penalty & goal boxes
  ctx.strokeRect(padX + fw - penD, h / 2 - penW / 2, penD, penW);
  ctx.strokeRect(padX + fw - goalD, h / 2 - goalW / 2, goalD, goalW);
  ctx.beginPath();
  ctx.arc(padX + fw - penSpot, h / 2, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(padX + fw - penSpot, h / 2, 9.15 * scale, Math.PI - 0.65, Math.PI + 0.65);
  ctx.stroke();

  // Corner arcs
  const cr = 1.4 * scale;
  ctx.beginPath();
  ctx.arc(padX, padY, cr, 0, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(padX + fw, padY, cr, Math.PI / 2, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(padX + fw, padY + fh, cr, Math.PI, Math.PI * 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(padX, padY + fh, cr, Math.PI * 1.5, Math.PI * 2);
  ctx.stroke();

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 16;

  const bumpCanvas = createNoiseCanvas(512, 512, 128, 90, 1);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(14, 9);

  return { map, bumpMap };
}

/**
 * 2. Iconic 3D Diamond-Quilted Silver Metallic Exterior Facade (Photos 2, 3, 4).
 * Produces albedo, sculpted pillow bump map, and cool violet-white night LED grazing emissive map.
 */
export function createDiamondFacadeTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const size = 512;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const actx = albedo.getContext('2d')!;

  const bump = document.createElement('canvas');
  bump.width = size;
  bump.height = size;
  const bctx = bump.getContext('2d')!;

  const emis = document.createElement('canvas');
  emis.width = size;
  emis.height = size;
  const ectx = emis.getContext('2d')!;

  // Draw seamless tile of 2x2 quilted diamonds (which repeats across the stadium walls)
  const drawDiamond = (
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    mode: 'albedo' | 'bump' | 'emissive'
  ) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy - ry);
    ctx.lineTo(cx + rx, cy);
    ctx.lineTo(cx, cy + ry);
    ctx.lineTo(cx - rx, cy);
    ctx.closePath();
    ctx.clip();

    if (mode === 'albedo') {
      // Sculptural metallic gray pillow gradient (top-left bright, bottom-right shaded)
      const g = ctx.createLinearGradient(cx - rx * 0.7, cy - ry * 0.8, cx + rx * 0.7, cy + ry * 0.8);
      g.addColorStop(0, '#c7ccd1');
      g.addColorStop(0.38, '#adb3b9');
      g.addColorStop(0.68, '#8a9198');
      g.addColorStop(1, '#6e757d');
      ctx.fillStyle = g;
      ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);

      // Subtle central highlight ridge of the 3D cushion
      const rg = ctx.createRadialGradient(cx - rx * 0.12, cy - ry * 0.14, 4, cx, cy, rx * 0.88);
      rg.addColorStop(0, 'rgba(255,255,255,0.34)');
      rg.addColorStop(0.55, 'rgba(255,255,255,0.06)');
      rg.addColorStop(1, 'rgba(20,25,32,0.22)');
      ctx.fillStyle = rg;
      ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);

      // Crisp dark seam groove between diamond panels
      ctx.strokeStyle = '#2d333b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, cy - ry);
      ctx.lineTo(cx + rx, cy);
      ctx.lineTo(cx, cy + ry);
      ctx.lineTo(cx - rx, cy);
      ctx.closePath();
      ctx.stroke();
    } else if (mode === 'bump') {
      // Smooth pillow height: white at center peak, dark at seam edges
      const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.max(rx, ry) * 0.95);
      rg.addColorStop(0, '#ffffff');
      rg.addColorStop(0.55, '#b8b8b8');
      rg.addColorStop(0.88, '#4a4a4a');
      rg.addColorStop(1, '#101010');
      ctx.fillStyle = rg;
      ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);

      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx, cy - ry);
      ctx.lineTo(cx + rx, cy);
      ctx.lineTo(cx, cy + ry);
      ctx.lineTo(cx - rx, cy);
      ctx.closePath();
      ctx.stroke();
    } else {
      // Nighttime cool-white/lavender LED grazing glow (Photo 4!)
      const g = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
      g.addColorStop(0, '#a5b4fc');
      g.addColorStop(0.28, '#e0e7ff');
      g.addColorStop(0.55, '#4338ca');
      g.addColorStop(0.85, '#1e1b4b');
      g.addColorStop(1, '#c7d2fe');
      ctx.fillStyle = g;
      ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);

      ctx.strokeStyle = '#090918';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, cy - ry);
      ctx.lineTo(cx + rx, cy);
      ctx.lineTo(cx, cy + ry);
      ctx.lineTo(cx - rx, cy);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  };

  actx.fillStyle = '#7e858c';
  actx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#111111';
  bctx.fillRect(0, 0, size, size);
  ectx.fillStyle = '#090918';
  ectx.fillRect(0, 0, size, size);

  const rx = size / 4; // 128
  const ry = size / 2; // 256 (tall stretched diamonds just like Photo 2 & 3!)

  const centers: Array<[number, number]> = [
    [rx, ry],
    [rx * 3, ry],
    [0, 0],
    [rx * 2, 0],
    [rx * 4, 0],
    [0, ry * 2],
    [rx * 2, ry * 2],
    [rx * 4, ry * 2],
  ];

  for (const [cx, cy] of centers) {
    drawDiamond(actx, cx, cy, rx, ry, 'albedo');
    drawDiamond(bctx, cx, cy, rx, ry, 'bump');
    drawDiamond(ectx, cx, cy, rx, ry, 'emissive');
  }

  // Subtle metallic micro-grain
  const noise = createNoiseCanvas(256, 256, 128, 22, 2);
  actx.globalAlpha = 0.08;
  actx.drawImage(noise, 0, 0, size, size);
  actx.globalAlpha = 1;

  const map = new THREE.CanvasTexture(albedo);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 16;

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  const emissiveMap = new THREE.CanvasTexture(emis);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = emissiveMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap, emissiveMap };
}

/**
 * 3. Perforated vertical crimson-red exterior cladding for the 4 iconic corner towers.
 */
export function createRedCornerCladdingTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#a8091d');
  g.addColorStop(0.5, '#c20c22');
  g.addColorStop(1, '#8c0617');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Architectural vertical louvers & recessed horizontal panel joints
  for (let x = 0; x < w; x += 16) {
    ctx.fillStyle = x % 32 === 0 ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.08)';
    ctx.fillRect(x, 0, 4, h);
  }
  for (let y = 0; y < h; y += 64) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(0, y, w, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

/**
 * 4. Iconic North Stand "ORGULLO · TRADICIÓN" Toluca FC historical mural (Photos 1, 4, 5).
 */
export function createOrgulloMuralTexture(): THREE.CanvasTexture {
  const w = 2048;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Vintage monochrome-silver photographic collage base
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#cfd6df');
  bg.addColorStop(0.5, '#e2e8f0');
  bg.addColorStop(1, '#94a3b8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Stylized vintage stadium & player collage silhouettes in grayscale
  ctx.save();
  for (let i = 0; i < 42; i++) {
    const px = (i * 53) % w;
    const py = 120 + ((i * 89) % 290);
    const r = 38 + ((i * 29) % 85);
    const shade = 65 + ((i * 37) % 115);
    ctx.fillStyle = `rgba(${shade}, ${shade + 4}, ${shade + 10}, 0.24)`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Photographic vertical panel bands & crowd silhouettes along bottom half
  for (let x = 0; x < w; x += 128) {
    ctx.fillStyle = x % 256 === 0 ? 'rgba(30, 41, 59, 0.14)' : 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(x, 0, 128, h);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.2)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  // Crowd/legendary players darker band at lower half
  const lowerGrad = ctx.createLinearGradient(0, h * 0.45, 0, h);
  lowerGrad.addColorStop(0, 'rgba(30, 41, 59, 0)');
  lowerGrad.addColorStop(0.5, 'rgba(30, 41, 59, 0.32)');
  lowerGrad.addColorStop(1, 'rgba(15, 23, 42, 0.62)');
  ctx.fillStyle = lowerGrad;
  ctx.fillRect(0, h * 0.45, w, h * 0.55);

  // Subtle historical year watermarks
  ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
  ctx.font = '900 44px Inter, Arial, sans-serif';
  const years = ['1917', '1967', '1968', '1975', '1998', '1999', '2000', '2002', '2005', '2008', '2010'];
  years.forEach((yr, idx) => {
    ctx.fillText(yr, 70 + idx * 178, idx % 2 === 0 ? 430 : 375);
  });

  // Fine photographic halftone/grain
  const grain = createNoiseCanvas(512, 128, 128, 55, 4);
  ctx.globalAlpha = 0.14;
  ctx.drawImage(grain, 0, 0, w, h);
  ctx.globalAlpha = 1;

  // Championship crimson stars scattered across the mural (just like Photo 1!)
  ctx.fillStyle = 'rgba(204, 0, 31, 0.85)';
  const starCoords: Array<[number, number, number]> = [
    [175, 290, 44],
    [435, 315, 38],
    [715, 295, 42],
    [1335, 295, 42],
    [1615, 315, 38],
    [1875, 290, 44],
  ];
  for (const [sx, sy, sr] of starCoords) {
    drawStar(ctx, sx, sy, sr, sr * 0.42);
  }

  // Center Toluca Crest
  drawTolucaCrest(ctx, w / 2, h * 0.46, 118);

  // Massive "ORGULLO" (left) and "TRADICIÓN" (right) typography
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 112px Inter, Arial, sans-serif';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
  ctx.fillText('ORGULLO', w * 0.24, h * 0.34);
  ctx.fillText('TRADICIÓN', w * 0.76, h * 0.34);

  // Subtle white outline accent behind text
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeText('ORGULLO', w * 0.24, h * 0.34);
  ctx.strokeText('TRADICIÓN', w * 0.76, h * 0.34);

  // Bottom crimson structural bar
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, h - 22, w, 22);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

/**
 * 5. Iconic West Stand crimson fascia: "DIABLOS ROJOS" with Toluca crests (Photo 1 & 5).
 */
export function createDiablosRojosFasciaTexture(): THREE.CanvasTexture {
  const w = 1536;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#c8001e');
  g.addColorStop(0.5, '#b0001a');
  g.addColorStop(1, '#850013');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal accent trim
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(0, 14, w, 6);
  ctx.fillRect(0, h - 20, w, 6);

  // Crests on left & right
  drawTolucaCrest(ctx, 210, h / 2, 68);
  drawTolucaCrest(ctx, w - 210, h / 2, 68);

  // Bold white "DIABLOS ROJOS" lettering
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 108px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DIABLOS ROJOS', w / 2, h / 2 + 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

/**
 * 6. Corner Tower Giant LED Scoreboard Texture.
 */
export function createCornerScoreboardTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 288;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#180509');
  bg.addColorStop(0.5, '#3b0712');
  bg.addColorStop(1, '#12050a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Top red bar
  ctx.fillStyle = '#cc001f';
  ctx.fillRect(0, 0, w, 46);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 20px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ESTADIO NEMESIO DIEZ · LIGA MX', w / 2, 24);

  // Match score
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px Inter, Arial, sans-serif';
  ctx.fillText('TOL', 115, 132);
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('VIS', 397, 132);

  ctx.fillStyle = '#facc15';
  ctx.font = '900 72px JetBrains Mono, monospace';
  ctx.fillText('2 - 0', w / 2, 136);

  // Clock pill
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(w / 2 - 66, 206, 132, 42);
  ctx.fillStyle = '#4ade80';
  ctx.font = '700 24px JetBrains Mono, monospace';
  ctx.fillText("78:42'", w / 2, 228);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 7. Pitchside LED Advertising Boards.
 */
export function createLedRibbonTexture(): THREE.CanvasTexture {
  const w = 2048;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const sponsors = [
    { bg: '#cc001f', fg: '#ffffff', text: 'DEPORTIVO TOLUCA FC' },
    { bg: '#0f172a', fg: '#facc15', text: 'CALIENTE.MX' },
    { bg: '#ffffff', fg: '#cc001f', text: 'ORGULLO Y TRADICIÓN' },
    { bg: '#990016', fg: '#ffffff', text: 'LA BOMBONERA' },
  ];

  const segW = w / sponsors.length;
  sponsors.forEach((sp, idx) => {
    ctx.fillStyle = sp.bg;
    ctx.fillRect(idx * segW, 0, segW, h);
    ctx.fillStyle = sp.fg;
    ctx.font = '900 42px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sp.text, idx * segW + segW / 2, h / 2 + 2);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

/**
 * 8. Street-level White Concrete Exterior Base Wall with vents & red access gates (Photo 2).
 */
export function createGroundPlinthTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Clean light-gray/off-white street concrete
  ctx.fillStyle = '#dde1e6';
  ctx.fillRect(0, 0, w, h);

  // Subtle vertical architectural concrete joints
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.25)';
  ctx.lineWidth = 2;
  for (let x = 0; x < w; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  // Dark horizontal top shadow overhang
  const topShadow = ctx.createLinearGradient(0, 0, 0, 48);
  topShadow.addColorStop(0, 'rgba(15, 23, 42, 0.45)');
  topShadow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = topShadow;
  ctx.fillRect(0, 0, w, 48);

  // Recessed louvered rectangular vents & periodic access roller gates (Photo 2)
  for (let i = 0; i < 8; i++) {
    const bx = i * 128;
    if (i === 2 || i === 6) {
      // Metal roller access gate with Toluca red signage
      ctx.fillStyle = '#475569';
      ctx.fillRect(bx + 20, 62, 76, h - 62);
      ctx.fillStyle = '#cc001f';
      ctx.fillRect(bx + 14, 34, 88, 22);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 12px Inter, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(i === 2 ? 'ACCESO A3' : 'PLATEAS', bx + 58, 49);
    } else {
      // Rectangular dark louver vent
      ctx.fillStyle = '#334155';
      ctx.fillRect(bx + 32, 76, 62, 34);
      ctx.fillStyle = '#1e293b';
      for (let ly = 82; ly < 108; ly += 6) {
        ctx.fillRect(bx + 34, ly, 58, 2);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  return tex;
}

/**
 * 9. Subtle poured concrete texture for stadium bowl risers & concourses.
 */
export function createConcreteTexture(): THREE.CanvasTexture {
  const c = createNoiseCanvas(256, 256, 155, 26, 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 4);
  return tex;
}
