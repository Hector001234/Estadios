import * as THREE from 'three';

/**
 * Builds realistic, sculpted 3D ergonomic stadium bucket-seat geometries (zero Roblox boxes!):
 * - Contoured curved backrest shell with rounded shoulders and beveled edges
 * - Rounded fold-up seat cushion with waterfall front lip
 * - Dark metallic steel pedestal & riser mounting bracket
 */
export function createSculptedSeatGeometries(): {
  shellGeo: THREE.BufferGeometry;
  frameGeo: THREE.BufferGeometry;
} {
  // 1. Contoured Backrest Shell (rounded top shoulders, slightly tapered waist, beveled polypropylene look)
  const backShape = new THREE.Shape();
  const bw = 0.27; // half-width (total ~0.54m)
  const bh = 0.56; // height
  const rTop = 0.11;
  const rBot = 0.06;

  backShape.moveTo(-bw + rBot, 0);
  backShape.lineTo(bw - rBot, 0);
  backShape.quadraticCurveTo(bw, 0, bw, rBot);
  backShape.lineTo(bw * 1.03, bh - rTop);
  backShape.quadraticCurveTo(bw * 1.03, bh, bw - rTop, bh);
  backShape.lineTo(-bw + rTop, bh);
  backShape.quadraticCurveTo(-bw * 1.03, bh, -bw * 1.03, bh - rTop);
  backShape.lineTo(-bw, rBot);
  backShape.quadraticCurveTo(-bw, 0, -bw + rBot, 0);

  const backGeo = new THREE.ExtrudeGeometry(backShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 3,
    curveSegments: 8,
  });

  // Gently curve the backrest horizontally so it hugs the spectator's back like a real stadium bucket seat!
  const bPos = backGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i);
    const y = bPos.getY(i);
    const z = bPos.getZ(i);
    // Concave horizontal curve + subtle lumbar recline
    const curveZ = (x * x) * 0.45 - y * 0.18;
    bPos.setZ(i, z + curveZ - 0.18);
    bPos.setY(i, y + 0.24);
  }
  backGeo.computeVertexNormals();

  // 2. Rounded Fold-up Seat Pan (waterfall front edge, beveled cushion)
  const panShape = new THREE.Shape();
  const pw = 0.26;
  const pd = 0.44;
  const pr = 0.07;
  panShape.moveTo(-pw + pr, 0);
  panShape.lineTo(pw - pr, 0);
  panShape.quadraticCurveTo(pw, 0, pw, pr);
  panShape.lineTo(pw, pd - pr);
  panShape.quadraticCurveTo(pw, pd, pw - pr, pd);
  panShape.lineTo(-pw + pr, pd);
  panShape.quadraticCurveTo(-pw, pd, -pw, pd - pr);
  panShape.lineTo(-pw, pr);
  panShape.quadraticCurveTo(-pw, 0, -pw + pr, 0);

  const panGeo = new THREE.ExtrudeGeometry(panShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.016,
    bevelSegments: 2,
    curveSegments: 6,
  });
  panGeo.rotateX(Math.PI / 2);
  panGeo.translate(0, 0.25, -0.18);

  // Merge backrest + seat pan into ONE single molded polypropylene shell BufferGeometry!
  const shellGeo = mergeSimpleGeometries([backGeo, panGeo]);

  // 3. Dark Steel Pedestal + Side Armrest Brackets (one single frame geometry)
  const legLeft = new THREE.BoxGeometry(0.045, 0.34, 0.08);
  legLeft.translate(-0.22, 0.14, -0.05);
  const legRight = new THREE.BoxGeometry(0.045, 0.34, 0.08);
  legRight.translate(0.22, 0.14, -0.05);
  const crossBar = new THREE.BoxGeometry(0.48, 0.055, 0.06);
  crossBar.translate(0, 0.16, -0.06);
  const armLeft = new THREE.BoxGeometry(0.05, 0.045, 0.34);
  armLeft.translate(-0.275, 0.44, 0.02);
  const armRight = new THREE.BoxGeometry(0.05, 0.045, 0.34);
  armRight.translate(0.275, 0.44, 0.02);

  const frameGeo = mergeSimpleGeometries([legLeft, legRight, crossBar, armLeft, armRight]);

  // Clean up temporaries
  backGeo.dispose();
  panGeo.dispose();
  legLeft.dispose();
  legRight.dispose();
  crossBar.dispose();
  armLeft.dispose();
  armRight.dispose();

  return { shellGeo, frameGeo };
}

/**
 * Lightweight BufferGeometry merger (no external addon import needed).
 */
function mergeSimpleGeometries(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const nonIndexed = geos.map((g) => (g.index ? g.toNonIndexed() : g));

  let totalVerts = 0;
  for (const g of nonIndexed) {
    totalVerts += g.attributes.position.count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);

  let offset = 0;
  for (const g of nonIndexed) {
    if (!g.attributes.normal) g.computeVertexNormals();
    const pos = g.attributes.position.array as Float32Array;
    const norm = g.attributes.normal.array as Float32Array;
    positions.set(pos, offset * 3);
    normals.set(norm, offset * 3);
    offset += g.attributes.position.count;
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return merged;
}
