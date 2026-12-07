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

/**
 * High-res realistic FIFA stadium turf with mowed stripes, subtle wear near goalmouths,
 * organic grass micro-grain, and crisp white lines.
 */
export function createPitchTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 2048;
  const h = 1326;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Rich natural turf base
  ctx.fillStyle = '#2a6b31';
  ctx.fillRect(0, 0, w, h);

  // Alternating mowed bands (20 bands along length + subtle cross-mow)
  const stripes = 20;
  const stripeW = w / stripes;
  for (let i = 0; i < stripes; i++) {
    const grad = ctx.createLinearGradient(i * stripeW, 0, (i + 1) * stripeW, 0);
    if (i % 2 === 0) {
      grad.addColorStop(0, '#36803c');
      grad.addColorStop(0.5, '#3b8a42');
      grad.addColorStop(1, '#347c3a');
    } else {
      grad.addColorStop(0, '#27652d');
      grad.addColorStop(0.5, '#2b6e32');
      grad.addColorStop(1, '#26612b');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(i * stripeW, 0, stripeW + 1, h);
  }

  // Subtle horizontal cross-mow sheen
  ctx.globalAlpha = 0.06;
  const hStripes = 12;
  const hStep = h / hStripes;
  for (let j = 0; j < hStripes; j++) {
    if (j % 2 === 0) {
      ctx.fillStyle = '#a7f3d0';
      ctx.fillRect(0, j * hStep, w, hStep);
    }
  }
  ctx.globalAlpha = 1;

  // Fine organic blade noise overlay
  const grain = createNoiseCanvas(512, 512, 128, 70, 4);
  ctx.globalAlpha = 0.08;
  ctx.globalCompositeOperation = 'overlay';
  ctx.drawImage(grain, 0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;

  // Subtle realistic wear around goal areas & center spot
  const drawWear = (cx: number, cy: number, rx: number, ry: number, alpha: number) => {
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    g.addColorStop(0, `rgba(115, 102, 62, ${alpha})`);
    g.addColorStop(1, 'rgba(115, 102, 62, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawWear(130, h / 2, 55, 85, 0.22);
  drawWear(w - 130, h / 2, 55, 85, 0.22);
  drawWear(w / 2, h / 2, 70, 70, 0.09);

  // Pitch markings
  const padX = 76;
  const padY = 64;
  const fw = w - padX * 2;
  const fh = h - padY * 2;
  const scale = fw / 105;

  ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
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

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 6.5, 0, Math.PI * 2);
  ctx.fill();

  const penD = 16.5 * scale;
  const penW = 40.32 * scale;
  const goalD = 5.5 * scale;
  const goalW = 18.32 * scale;
  const penSpot = 11 * scale;

  // Left box
  ctx.strokeRect(padX, h / 2 - penW / 2, penD, penW);
  ctx.strokeRect(padX, h / 2 - goalW / 2, goalD, goalW);
  ctx.beginPath();
  ctx.arc(padX + penSpot, h / 2, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(padX + penSpot, h / 2, 9.15 * scale, -0.65, 0.65);
  ctx.stroke();

  // Right box
  ctx.strokeRect(padX + fw - penD, h / 2 - penW / 2, penD, penW);
  ctx.strokeRect(padX + fw - goalD, h / 2 - goalW / 2, goalD, goalW);
  ctx.beginPath();
  ctx.arc(padX + fw - penSpot, h / 2, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(padX + fw - penSpot, h / 2, 9.15 * scale, Math.PI - 0.65, Math.PI + 0.65);
  ctx.stroke();

  // Corner arcs
  const cr = 1.6 * scale;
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

  const bumpMap = new THREE.CanvasTexture(createNoiseCanvas(512, 512, 128, 120, 1));
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(16, 10);

  return { map, bumpMap };
}

/**
 * Natural grassy volcanic berm texture with organic meadow variation and subtle contour lines.
 */
export function createVolcanoGrassTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Gradient from richer emerald near base to sun-warmed meadow green near rim
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#5a823c');
  grad.addColorStop(0.45, '#4b7a34');
  grad.addColorStop(1, '#3d6b2b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Organic botanical patches
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = 8 + Math.random() * 34;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(132, 173, 74, 0.12)' : 'rgba(34, 66, 26, 0.14)';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.6, r * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine mowing/terracing horizontal lines (characteristic of Estadio Akron's manicured grass slope)
  ctx.strokeStyle = 'rgba(255,255,255,0.045)';
  ctx.lineWidth = 2;
  for (let y = 12; y < h; y += 14) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  const grain = createNoiseCanvas(256, 256, 128, 90, 2);
  ctx.globalAlpha = 0.14;
  ctx.globalCompositeOperation = 'overlay';
  ctx.drawImage(grain, 0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.repeat.set(4, 1);
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(createNoiseCanvas(512, 256, 128, 140, 1));
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(8, 3);

  return { map, bumpMap };
}

/**
 * Architectural PTFE tensile membrane texture for Estadio Akron's iconic floating white "Cloud" roof.
 * Includes radial tension seams and subtle translucency shading.
 */
export function createPtfeRoofTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#f8fafc');
  grad.addColorStop(0.55, '#f1f5f9');
  grad.addColorStop(1, '#e2e8f0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Radial architectural membrane panel seams
  const panels = 32;
  const pw = w / panels;
  for (let i = 0; i < panels; i++) {
    const x = i * pw;
    // Soft concave shading across each tensile bay
    const bayGrad = ctx.createLinearGradient(x, 0, x + pw, 0);
    bayGrad.addColorStop(0, 'rgba(148, 163, 184, 0.24)');
    bayGrad.addColorStop(0.18, 'rgba(255, 255, 255, 0.08)');
    bayGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.22)');
    bayGrad.addColorStop(0.82, 'rgba(255, 255, 255, 0.08)');
    bayGrad.addColorStop(1, 'rgba(148, 163, 184, 0.24)');
    ctx.fillStyle = bayGrad;
    ctx.fillRect(x, 0, pw, h);

    // Cable seam line
    ctx.fillStyle = 'rgba(100, 116, 139, 0.35)';
    ctx.fillRect(x, 0, 2, h);
  }

  // Concentric purlin rings
  ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
  for (let r = 1; r < 6; r++) {
    ctx.fillRect(0, (r * h) / 6, w, 2);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(canvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;

  return { map, bumpMap };
}

/**
 * Architectural poured concrete texture with subtle panel joints & realistic weathering.
 */
export function createConcreteTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#d5d8dc';
  ctx.fillRect(0, 0, w, h);

  const noise = createNoiseCanvas(256, 256, 128, 45, 2);
  ctx.globalAlpha = 0.24;
  ctx.drawImage(noise, 0, 0, w, h);
  ctx.globalAlpha = 1;

  // Architectural formwork panel seams
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.18)';
  ctx.lineWidth = 2;
  for (let y = 0; y < h; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  for (let x = 0; x < w; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(8, 2);

  const bumpMap = new THREE.CanvasTexture(noise);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(8, 2);

  return { map, bumpMap };
}

/**
 * Aerial satellite-style ground map of the Estadio Akron complex in El Bajío, Zapopan:
 * circular esplanade, radial walkways, asphalt parking lots with painted stalls,
 * avenue ring road with lane dividers, and warm semi-arid Jalisco earth surroundings.
 */
export function createAerialGroundTexture(): THREE.CanvasTexture {
  const size = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  // Natural Jalisco El Bajío terrain base (warm olive-ochre earth)
  ctx.fillStyle = '#9b957d';
  ctx.fillRect(0, 0, size, size);

  // Organic terrain variation patches
  for (let i = 0; i < 450; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 30 + Math.random() * 140;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(118, 128, 86, 0.22)'
        : i % 3 === 1
          ? 'rgba(168, 152, 122, 0.2)'
          : 'rgba(92, 99, 70, 0.16)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer asphalt parking bays (realistic radial lots around Circuito JVC)
  ctx.fillStyle = '#3f454e';
  ctx.beginPath();
  ctx.arc(cx, cy, 670, 0, Math.PI * 2);
  ctx.fill();

  // Subtle asphalt grain
  const asphaltNoise = createNoiseCanvas(256, 256, 128, 55, 2);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 670, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalAlpha = 0.12;
  ctx.drawImage(asphaltNoise, cx - 670, cy - 670, 1340, 1340);
  ctx.restore();

  // Painted parking lot bay lines
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
  ctx.lineWidth = 2;
  for (let ring = 490; ring <= 635; ring += 36) {
    ctx.beginPath();
    ctx.arc(cx, cy, ring, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let a = 0; a < 96; a++) {
    const ang = (a / 96) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * 490, cy + Math.sin(ang) * 490);
    ctx.lineTo(cx + Math.cos(ang) * 635, cy + Math.sin(ang) * 635);
    ctx.stroke();
  }

  // Circuito JVC perimeter avenue (dark asphalt + dashed white lane markers)
  ctx.strokeStyle = '#2d323a';
  ctx.lineWidth = 46;
  ctx.beginPath();
  ctx.arc(cx, cy, 455, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([14, 14]);
  ctx.beginPath();
  ctx.arc(cx, cy, 455, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Access boulevard leading out to the East & South
  ctx.fillStyle = '#2d323a';
  ctx.fillRect(cx + 430, cy - 26, size - cx, 52);
  ctx.fillRect(cx - 26, cy + 430, 52, size - cy);
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([16, 14]);
  ctx.beginPath();
  ctx.moveTo(cx + 455, cy);
  ctx.lineTo(size, cy);
  ctx.moveTo(cx, cy + 455);
  ctx.lineTo(cx, size);
  ctx.stroke();
  ctx.setLineDash([]);

  // Concrete pedestrian esplanade plaza around the volcano base
  ctx.fillStyle = '#cbc7be';
  ctx.beginPath();
  ctx.arc(cx, cy, 422, 0, Math.PI * 2);
  ctx.fill();

  // Architectural paving rings & radial walkways leading into the 8 volcano portals
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.25)';
  ctx.lineWidth = 3;
  for (let r = 340; r <= 410; r += 24) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = '#e5e2db';
  ctx.lineWidth = 18;
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * 260, cy + Math.sin(ang) * 260);
    ctx.lineTo(cx + Math.cos(ang) * 432, cy + Math.sin(ang) * 432);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

export function createLedBoardTexture(): THREE.CanvasTexture {
  const w = 2048;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const panels = [
    { bg: '#c8102e', fg: '#ffffff', text: 'CHIVAS' },
    { bg: '#09162b', fg: '#ffffff', text: 'ESTADIO AKRON' },
    { bg: '#ffffff', fg: '#c8102e', text: 'AKRON' },
    { bg: '#0f172a', fg: '#facc15', text: 'CALIENTE.MX' },
    { bg: '#b91c1c', fg: '#ffffff', text: 'GUADALAJARA' },
    { bg: '#09162b', fg: '#f8fafc', text: 'PUMA' },
    { bg: '#ffffff', fg: '#09162b', text: 'CLUB CHIVAS' },
    { bg: '#991b1b', fg: '#ffffff', text: 'REBAÑO SAGRADO' },
  ];

  const pw = w / panels.length;
  panels.forEach((p, idx) => {
    ctx.fillStyle = p.bg;
    ctx.fillRect(idx * pw, 0, pw, h);
    ctx.fillStyle = p.fg;
    ctx.font = '900 42px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.text, idx * pw + pw / 2, h / 2 + 2);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

export function createScoreboardTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 440;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#071020');
  grad.addColorStop(0.5, '#0f172a');
  grad.addColorStop(1, '#1d0a11');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#c8102e';
  ctx.fillRect(0, 0, w, 62);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 28px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ESTADIO AKRON  •  ZAPOPAN, JALISCO', w / 2, 32);

  ctx.fillStyle = '#c8102e';
  ctx.fillRect(60, 120, 16, 170);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(82, 120, 10, 170);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 62px Inter, Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CHIVAS', 115, 200);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 24px Inter, Arial, sans-serif';
  ctx.fillText('GUADALAJARA', 115, 250);

  ctx.fillStyle = '#090f1d';
  ctx.fillRect(405, 115, 214, 180);
  ctx.strokeStyle = '#c8102e';
  ctx.lineWidth = 4;
  ctx.strokeRect(405, 115, 214, 180);

  ctx.fillStyle = '#facc15';
  ctx.font = '900 94px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('2 - 0', w / 2, 208);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '900 58px Inter, Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('VISITA', w - 95, 200);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 24px Inter, Arial, sans-serif';
  ctx.fillText('LIGA MX', w - 95, 250);

  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.fillRect(0, 345, w, 95);
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(415, 392, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 36px JetBrains Mono, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('68:14   2T', w / 2 + 22, 395);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFasciaSponsorTexture(): THREE.CanvasTexture {
  const w = 2048;
  const h = 160;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#c8102e';
  ctx.fillRect(0, 0, w, 10);
  ctx.fillRect(0, h - 10, w, 10);

  const items = [
    { label: 'AKRON', bg: '#09162b', fg: '#ffffff' },
    { label: 'CLUB CHIVAS', bg: '#c8102e', fg: '#ffffff' },
    { label: 'PALCOS VIP', bg: '#111827', fg: '#facc15' },
    { label: 'PUMA', bg: '#0f172a', fg: '#ffffff' },
    { label: 'ESTADIO AKRON', bg: '#c8102e', fg: '#ffffff' },
    { label: 'GUADALAJARA', bg: '#09162b', fg: '#ffffff' },
  ];

  const slotW = w / items.length;
  items.forEach((item, i) => {
    const x = i * slotW + 22;
    const bw = slotW - 44;
    ctx.fillStyle = item.bg;
    ctx.fillRect(x, 26, bw, 108);
    ctx.fillStyle = item.fg;
    ctx.font = '900 38px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.label, x + bw / 2, 82);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  return tex;
}

/**
 * Architectural stepped concrete riser texture (used as the concrete bowl underneath 3D instanced seats).
 */
export function createSteppedConcreteTexture(rows: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#9ca3af';
  ctx.fillRect(0, 0, w, h);

  const rowH = h / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    // Lit concrete tread
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, y, w, rowH * 0.55);
    // Shaded concrete riser
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, y + rowH * 0.55, w, rowH * 0.45);
    // Crisp step edge shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.fillRect(0, y + rowH * 0.52, w, 2);
  }

  // Left & right architectural stair aisles with safety yellow step nosing
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 18, h);
  ctx.fillRect(w - 18, 0, 18, h);
  ctx.fillStyle = '#eab308';
  for (let r = 0; r < rows * 2; r++) {
    const sy = (r * h) / (rows * 2);
    ctx.fillRect(2, sy, 14, 2.5);
    ctx.fillRect(w - 16, sy, 14, 2.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

/**
 * Woven diamond-mesh goal net texture (FIFA 26 broadcast realism).
 */
export function createGoalNetTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 4;

  const step = 32;
  for (let i = -size; i <= size * 2; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i, size);
    ctx.lineTo(i + size, 0);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 3);
  return tex;
}

/**
 * High-contrast glowing 360-degree LED ribbon board texture (scrolls live in-game!).
 */
export function createLedRibbonTexture(): THREE.CanvasTexture {
  const w = 2048;
  const h = 96;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#c8102e');
  grad.addColorStop(0.25, '#091529');
  grad.addColorStop(0.5, '#dc2626');
  grad.addColorStop(0.75, '#091529');
  grad.addColorStop(1, '#c8102e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Glowing top/bottom accent lines
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, 5);
  ctx.fillRect(0, h - 5, w, 5);

  const items = [
    'CHIVAS GUADALAJARA',
    '★  ESTADIO AKRON  ★',
    'DALE REBAÑO',
    'LIGA BBVA MX',
    'AKRON  •  PUMA',
    'EL VOLCÁN ROJIBLANCO',
  ];
  const slot = w / items.length;
  ctx.font = '900 34px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  items.forEach((txt, i) => {
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#facc15';
    ctx.fillText(txt, i * slot + slot / 2, h / 2 + 2);
  });

  // Subtle LED pixel scanlines
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  for (let y = 0; y < h; y += 4) {
    ctx.fillRect(0, y, w, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(5, 1);
  return tex;
}

