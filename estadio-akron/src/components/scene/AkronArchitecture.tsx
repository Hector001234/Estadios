import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { STADIUM_DIMS } from '../../data/stadiumData';
import { getOvalPoint } from '../../utils/stadiumMath';
import {
  createAerialGroundTexture,
  createConcreteTexture,
  createGoalNetTexture,
  createLedBoardTexture,
  createPitchTexture,
  createPtfeRoofTexture,
  createScoreboardTexture,
  createVolcanoGrassTexture,
} from '../../utils/proceduralTextures';

interface AkronArchitectureProps {
  nightFactor: number;
}

/**
 * Sweeps a closed 3D rounded airfoil cross-section around the superellipse to build
 * Estadio Akron's iconic thick pillowy white "Cloud" roof ("La Nube") — matching real architectural photos!
 */
function createSculpturalCloudRoofGeometry(angularSegs = 144, profileSegs = 28): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const innerOff = STADIUM_DIMS.roofInnerOffset;
  const outerOff = STADIUM_DIMS.roofOuterOffset;
  const midOff = (innerOff + outerOff) / 2;
  const halfSpan = (outerOff - innerOff) / 2;

  const midY = (STADIUM_DIMS.roofBottomY + STADIUM_DIMS.roofTopY) / 2;
  const halfThick = (STADIUM_DIMS.roofTopY - STADIUM_DIMS.roofBottomY) / 2;

  for (let a = 0; a <= angularSegs; a++) {
    const ta = a / angularSegs;
    const angle = ta * Math.PI * 2;
    // Gentle organic cloud undulation around the perimeter
    const wave = 1.2 * Math.cos(angle * 2);

    for (let p = 0; p <= profileSegs; p++) {
      const tp = p / profileSegs;
      const phi = tp * Math.PI * 2; // 0 -> outer edge, PI/2 -> top, PI -> inner oculus, 3PI/2 -> underside

      // Superellipse-like pillowy airfoil cross-section: thick rounded outer lip, sleek tapered inner oculus
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);

      const radialOffset = midOff + cosP * halfSpan;
      // Slightly thicker toward the outer edge, sleek rolled collar on inner oculus
      const localThick = halfThick * (0.72 + 0.34 * ((cosP + 1) * 0.5));
      // Slight downward tilt toward the outer lip like the real Akron roof
      const camber = -1.1 * ((cosP + 1) * 0.5);
      const y = midY + sinP * localThick + camber + wave;

      const [x, py, z] = getOvalPoint(angle, radialOffset, y);
      positions.push(x, py, z);
      uvs.push(ta, tp);
    }
  }

  const stride = profileSegs + 1;
  for (let a = 0; a < angularSegs; a++) {
    for (let p = 0; p < profileSegs; p++) {
      const i0 = a * stride + p;
      const i1 = i0 + 1;
      const i2 = i0 + stride;
      const i3 = i2 + 1;
      indices.push(i0, i1, i2);
      indices.push(i1, i3, i2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createCurvedOvalLoft(
  innerOffset: number,
  outerOffset: number,
  profileFn: (tRadial: number, angle: number) => number,
  radialSegs = 14,
  angularSegs = 128
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= radialSegs; r++) {
    const tr = r / radialSegs;
    const offset = THREE.MathUtils.lerp(innerOffset, outerOffset, tr);
    for (let a = 0; a <= angularSegs; a++) {
      const ta = a / angularSegs;
      const angle = ta * Math.PI * 2;
      const y = profileFn(tr, angle);
      const [x, py, z] = getOvalPoint(angle, offset, y);
      positions.push(x, py, z);
      uvs.push(ta, tr);
    }
  }

  const stride = angularSegs + 1;
  for (let r = 0; r < radialSegs; r++) {
    for (let a = 0; a < angularSegs; a++) {
      const i0 = r * stride + a;
      const i1 = i0 + 1;
      const i2 = i0 + stride;
      const i3 = i2 + 1;
      indices.push(i0, i2, i1);
      indices.push(i1, i2, i3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createOvalWallGeometry(
  radialOffset: number,
  bottomY: number,
  topY: number,
  segments = 128
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const angle = t * Math.PI * 2;
    const [bx, by, bz] = getOvalPoint(angle, radialOffset, bottomY);
    const [tx, ty, tz] = getOvalPoint(angle, radialOffset, topY);
    positions.push(bx, by, bz);
    uvs.push(t, 0);
    positions.push(tx, ty, tz);
    uvs.push(t, 1);
  }

  for (let i = 0; i < segments; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c);
    indices.push(b, d, c);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates the iconic "Estadio Akron" exterior facade sign texture (matching Image 4).
 */
function createExteriorSignTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Subtle white outline backing for crisp architectural 3D letters
  ctx.font = '900 112px Inter, Arial, sans-serif';
  ctx.textBaseline = 'middle';

  ctx.lineWidth = 14;
  ctx.strokeStyle = '#ffffff';
  ctx.strokeText('Estadio', 48, 132);
  ctx.fillStyle = '#d61c2e';
  ctx.fillText('Estadio', 48, 132);

  ctx.font = 'italic 900 124px Inter, Arial, sans-serif';
  ctx.strokeText('AKRON', 508, 132);
  ctx.fillStyle = '#0056b3';
  ctx.fillText('AKRON', 508, 132);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Painted "AKRON" turf apron logo (seen right next to the pitch in Image 2!).
 */
function createApronLogoTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.font = 'italic 900 74px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('AKRON', w / 2, h / 2);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const GoalMesh: React.FC<{ x: number; dir: 1 | -1; netTex: THREE.CanvasTexture }> = ({ x, dir, netTex }) => {
  const w = 7.32;
  const h = 2.44;
  const d = 2.2;
  return (
    <group position={[x, 0, 0]}>
      <mesh position={[0, h / 2, -w / 2]} castShadow>
        <cylinderGeometry args={[0.075, 0.075, h, 12]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.18} metalness={0.55} />
      </mesh>
      <mesh position={[0, h / 2, w / 2]} castShadow>
        <cylinderGeometry args={[0.075, 0.075, h, 12]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.18} metalness={0.55} />
      </mesh>
      <mesh position={[0, h, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.075, w, 12]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.18} metalness={0.55} />
      </mesh>
      {/* Back tension stanchions (Chivas red/silver) */}
      <mesh position={[dir * (d + 0.35), h / 2, -w / 2]}>
        <cylinderGeometry args={[0.045, 0.045, h + 0.15, 8]} />
        <meshStandardMaterial color="#c8102e" metalness={0.5} roughness={0.3} />
      </mesh>
      <mesh position={[dir * (d + 0.35), h / 2, w / 2]}>
        <cylinderGeometry args={[0.045, 0.045, h + 0.15, 8]} />
        <meshStandardMaterial color="#c8102e" metalness={0.5} roughness={0.3} />
      </mesh>
      {/* Woven diamond-mesh goal nets */}
      <mesh position={[dir * d, h / 2, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={netTex} transparent opacity={0.85} alphaTest={0.08} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[dir * (d / 2), h, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[d, w]} />
        <meshStandardMaterial map={netTex} transparent opacity={0.85} alphaTest={0.08} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[dir * (d / 2), h / 2, -w / 2]}>
        <planeGeometry args={[d, h]} />
        <meshStandardMaterial map={netTex} transparent opacity={0.85} alphaTest={0.08} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[dir * (d / 2), h / 2, w / 2]}>
        <planeGeometry args={[d, h]} />
        <meshStandardMaterial map={netTex} transparent opacity={0.85} alphaTest={0.08} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

/**
 * Sleek, realistic curved polycarbonate player dugout shelter (matching Image 2 — no chunky red boxes!).
 */
const PlayerDugout: React.FC<{ x: number; z: number }> = ({ x, z }) => {
  return (
    <group position={[x, 0.06, z]}>
      {/* Low concrete step base */}
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[9.6, 0.16, 2.2]} />
        <meshStandardMaterial color="#334155" roughness={0.7} />
      </mesh>
      {/* Curved smoked polycarbonate canopy shell */}
      <mesh position={[0, 1.05, -0.15]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[1.15, 1.15, 9.4, 16, 1, true, Math.PI * 0.12, Math.PI * 0.58]} />
        <meshPhysicalMaterial
          color="#cbd5e1"
          transparent
          opacity={0.42}
          roughness={0.1}
          metalness={0.15}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Slim dark aluminum end frames */}
      {[-4.7, 0, 4.7].map((fx, i) => (
        <mesh key={i} position={[fx, 1.05, -0.15]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[1.17, 1.17, 0.08, 16, 1, true, Math.PI * 0.12, Math.PI * 0.58]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.25} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {/* Row of 10 compact dark racing-style team seats inside */}
      {Array.from({ length: 10 }, (_, idx) => {
        const sx = -4.05 + idx * 0.9;
        return (
          <group key={idx} position={[sx, 0.52, -0.25]}>
            <mesh>
              <boxGeometry args={[0.48, 0.68, 0.12]} />
              <meshStandardMaterial color="#1f2937" roughness={0.45} />
            </mesh>
            <mesh position={[0, -0.22, 0.22]}>
              <boxGeometry args={[0.48, 0.12, 0.42]} />
              <meshStandardMaterial color="#111827" roughness={0.5} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

const LandscapingTrees: React.FC = () => {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const canopyARef = useRef<THREE.InstancedMesh>(null);
  const canopyBRef = useRef<THREE.InstancedMesh>(null);

  const treeData = useMemo(() => {
    const list: Array<{ x: number; z: number; scale: number; rot: number; tint: number }> = [];
    for (let i = 0; i < 110; i++) {
      const angle = (i / 110) * Math.PI * 2 + (i % 3) * 0.02;
      const dist = STADIUM_DIMS.bermOuterOffset + 14 + (i % 5) * 9.5;
      const [x, , z] = getOvalPoint(angle, dist, 0);
      if (x < -125 && z > -78 && z < 88) continue;
      if (Math.abs(z) < 16 && x > 115) continue;
      if (Math.abs(x) < 16 && z > 115) continue;
      list.push({
        x,
        z,
        scale: 0.75 + ((i * 37) % 10) * 0.06,
        rot: (i * 1.7) % (Math.PI * 2),
        tint: i % 3,
      });
    }
    return list;
  }, []);

  useEffect(() => {
    const tMesh = trunkRef.current;
    const aMesh = canopyARef.current;
    const bMesh = canopyBRef.current;
    if (!tMesh || !aMesh || !bMesh) return;

    const dummy = new THREE.Object3D();
    const paletteA = [new THREE.Color('#3b6230'), new THREE.Color('#476e37'), new THREE.Color('#2f5228')];
    const paletteB = [new THREE.Color('#4e7a3d'), new THREE.Color('#5a8644'), new THREE.Color('#3e6832')];

    treeData.forEach((t, i) => {
      dummy.position.set(t.x, 1.5 * t.scale, t.z);
      dummy.rotation.set(0, t.rot, 0);
      dummy.scale.set(t.scale, t.scale, t.scale);
      dummy.updateMatrix();
      tMesh.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, 3.8 * t.scale, t.z);
      dummy.scale.set(1.25 * t.scale, 0.88 * t.scale, 1.25 * t.scale);
      dummy.updateMatrix();
      aMesh.setMatrixAt(i, dummy.matrix);
      aMesh.setColorAt(i, paletteA[t.tint]);

      dummy.position.set(
        t.x + Math.cos(t.rot) * 0.75 * t.scale,
        4.9 * t.scale,
        t.z + Math.sin(t.rot) * 0.75 * t.scale
      );
      dummy.scale.set(0.95 * t.scale, 0.78 * t.scale, 0.95 * t.scale);
      dummy.updateMatrix();
      bMesh.setMatrixAt(i, dummy.matrix);
      bMesh.setColorAt(i, paletteB[t.tint]);
    });

    tMesh.instanceMatrix.needsUpdate = true;
    aMesh.instanceMatrix.needsUpdate = true;
    bMesh.instanceMatrix.needsUpdate = true;
    if (aMesh.instanceColor) aMesh.instanceColor.needsUpdate = true;
    if (bMesh.instanceColor) bMesh.instanceColor.needsUpdate = true;
  }, [treeData]);

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, treeData.length]} castShadow>
        <cylinderGeometry args={[0.24, 0.42, 3.0, 8]} />
        <meshStandardMaterial color="#5c4738" roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={canopyARef} args={[undefined, undefined, treeData.length]} castShadow receiveShadow>
        <sphereGeometry args={[2.1, 14, 12]} />
        <meshStandardMaterial roughness={0.86} />
      </instancedMesh>
      <instancedMesh ref={canopyBRef} args={[undefined, undefined, treeData.length]} castShadow receiveShadow>
        <sphereGeometry args={[1.65, 14, 12]} />
        <meshStandardMaterial roughness={0.84} />
      </instancedMesh>
    </group>
  );
};

export const AkronArchitecture: React.FC<AkronArchitectureProps> = ({ nightFactor }) => {
  const pitch = useMemo(() => createPitchTexture(), []);
  const volcanoGrass = useMemo(() => createVolcanoGrassTexture(), []);
  const ptfeRoof = useMemo(() => createPtfeRoofTexture(), []);
  const concrete = useMemo(() => createConcreteTexture(), []);
  const aerialGround = useMemo(() => createAerialGroundTexture(), []);
  const ledTex = useMemo(() => createLedBoardTexture(), []);
  const netTex = useMemo(() => createGoalNetTexture(), []);
  const scoreboardTex = useMemo(() => createScoreboardTexture(), []);
  const exteriorSignTex = useMemo(() => createExteriorSignTexture(), []);
  const apronLogoTex = useMemo(() => createApronLogoTexture(), []);

  // Scroll pitchside LED ad boards live like a FIFA 26 broadcast
  useFrame((_, delta) => {
    ledTex.offset.x = (ledTex.offset.x + delta * 0.032) % 1;
  });

  const geometries = useMemo(() => {
    // Inner green apron floor matching exact superellipse bowl edge
    const apronFloor = createCurvedOvalLoft(
      -52,
      STADIUM_DIMS.lowerStartOffset + 0.2,
      () => 0.02,
      2,
      112
    );

    const frontWall = createOvalWallGeometry(
      STADIUM_DIMS.lowerStartOffset - 0.1,
      0,
      STADIUM_DIMS.lowerBaseY + 0.15,
      128
    );

    // Mid concourse deck supporting the two continuous curved Palco rings
    const midConcourse = createCurvedOvalLoft(
      STADIUM_DIMS.lowerDepth - 0.3,
      STADIUM_DIMS.palcoOuterOffset + 0.5,
      () => STADIUM_DIMS.lowerTopY,
      2,
      128
    );

    // Back wall of upper bowl rising to crater rim (leaving the iconic open sky band under the cloud!)
    const upperBackWall = createOvalWallGeometry(
      STADIUM_DIMS.upperStartOffset + STADIUM_DIMS.upperDepth + 0.3,
      STADIUM_DIMS.bermTopY - 2,
      STADIUM_DIMS.upperTopY + 1.0,
      128
    );

    // Smooth steep organic green Volcano slope ("El Volcán" — Image 5!)
    const volcanoSlope = createCurvedOvalLoft(
      STADIUM_DIMS.bermInnerOffset,
      STADIUM_DIMS.bermOuterOffset,
      (tr) => {
        // Steep clean volcanic berm slope with gentle shoulder at top
        const curve = Math.pow(1 - tr, 1.08);
        return curve * STADIUM_DIMS.bermTopY;
      },
      16,
      144
    );

    const volcanoRim = createCurvedOvalLoft(
      STADIUM_DIMS.upperStartOffset + STADIUM_DIMS.upperDepth,
      STADIUM_DIMS.bermInnerOffset + 0.6,
      (tr) => THREE.MathUtils.lerp(STADIUM_DIMS.upperTopY + 0.2, STADIUM_DIMS.bermTopY, tr),
      2,
      128
    );

    // Thick pillowy sculptural 3D Cloud Roof ("La Nube" — Images 2, 3, 4, 5!)
    const cloudRoof = createSculpturalCloudRoofGeometry(144, 28);

    // Inner steel tension catwalk ring inside the oculus (visible in Image 2!)
    const innerCatwalk = createOvalWallGeometry(
      STADIUM_DIMS.roofInnerOffset - 0.2,
      STADIUM_DIMS.roofBottomY + 0.2,
      STADIUM_DIMS.roofBottomY + 1.15,
      128
    );

    // Solid continuous concrete under-slabs beneath lower & upper bowls (prevents any green sliver between sections!)
    const lowerUnderSlab = createCurvedOvalLoft(
      STADIUM_DIMS.lowerStartOffset,
      STADIUM_DIMS.lowerStartOffset + STADIUM_DIMS.lowerDepth,
      (tr) => THREE.MathUtils.lerp(STADIUM_DIMS.lowerBaseY - 0.18, STADIUM_DIMS.lowerTopY - 0.18, tr),
      4,
      128
    );

    const upperUnderSlab = createCurvedOvalLoft(
      STADIUM_DIMS.upperStartOffset,
      STADIUM_DIMS.upperStartOffset + STADIUM_DIMS.upperDepth,
      (tr) => THREE.MathUtils.lerp(STADIUM_DIMS.upperBaseY - 0.18, STADIUM_DIMS.upperTopY - 0.18, tr),
      4,
      128
    );

    return {
      apronFloor,
      frontWall,
      midConcourse,
      upperBackWall,
      volcanoSlope,
      volcanoRim,
      cloudRoof,
      innerCatwalk,
      lowerUnderSlab,
      upperUnderSlab,
    };
  }, []);

  // 16 Monumental thick cylindrical silver-concrete pillars cleanly BEHIND the upper bowl wall (zero seat overlap!)
  const cloudPillars = useMemo(() => {
    const count = 16;
    const list: Array<{ pos: [number, number, number]; height: number }> = [];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.PI / 16;
      const wave = 1.2 * Math.cos(angle * 2);
      const baseY = STADIUM_DIMS.bermTopY - 0.5;
      const topY = STADIUM_DIMS.roofBottomY + 1.2 + wave;
      const height = topY - baseY;
      const [x, , z] = getOvalPoint(angle, STADIUM_DIMS.bermInnerOffset + 2.2, baseY);
      list.push({ pos: [x, baseY + height / 2, z], height });
    }
    return list;
  }, []);

  // Floodlight arrays tucked neatly along the inner oculus catwalk
  const floodlights = useMemo(() => {
    const count = 28;
    return Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2;
      const wave = 1.2 * Math.cos(angle * 2);
      const pos = getOvalPoint(angle, STADIUM_DIMS.roofInnerOffset - 0.1, STADIUM_DIMS.roofBottomY + 0.35 + wave);
      return { pos, angle };
    });
  }, []);

  // 8 Clean white architectural recessed access portals cut into the base of the green volcano (Images 3 & 5!)
  const portals = useMemo(() => {
    return Array.from({ length: 8 }, (_, i) => {
      const angle = (i / 8) * Math.PI * 2;
      const pos = getOvalPoint(angle, STADIUM_DIMS.bermOuterOffset - 3.5, 2.2);
      return { pos, angle };
    });
  }, []);

  // Exterior "Estadio AKRON" sign position on the South-East volcano slope
  const signPos = useMemo(() => {
    const angle = Math.PI * 0.5;
    return getOvalPoint(angle, STADIUM_DIMS.bermOuterOffset - 15, 11.5);
  }, []);

  return (
    <group>
      {/* ==================== AERIAL SATELLITE GROUND (EL BAJÍO / ZAPOPAN) ==================== */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, 0]} receiveShadow>
        <planeGeometry args={[920, 920]} />
        <meshStandardMaterial map={aerialGround} roughness={0.92} metalness={0.02} />
      </mesh>

      {/* Adjacent Training Complex Pitches */}
      {[-34, 34].map((tz, i) => (
        <group key={i} position={[-212, 0.04, tz]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[82, 54]} />
            <meshStandardMaterial map={pitch.map} roughness={0.86} />
          </mesh>
        </group>
      ))}

      <LandscapingTrees />

      {/* ==================== OFFICIAL FIFA PITCH & GENEROUS GREEN APRON ==================== */}
      {/* Full dark-emerald technical apron filling the superellipse floor (zero overlap!) */}
      <mesh geometry={geometries.apronFloor} receiveShadow>
        <meshStandardMaterial color="#165028" roughness={0.9} />
      </mesh>

      {/* Painted "AKRON" turf logos on the apron (just like Image 2!) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-32, 0.05, STADIUM_DIMS.pitchWidth / 2 + 5.2]}>
        <planeGeometry args={[14, 3.5]} />
        <meshBasicMaterial map={apronLogoTex} transparent opacity={0.88} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, Math.PI]} position={[32, 0.05, -STADIUM_DIMS.pitchWidth / 2 - 5.2]}>
        <planeGeometry args={[14, 3.5]} />
        <meshBasicMaterial map={apronLogoTex} transparent opacity={0.88} />
      </mesh>

      {/* Official 105m x 68m FIFA Football Pitch */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} receiveShadow>
        <planeGeometry args={[STADIUM_DIMS.pitchLength + 4, STADIUM_DIMS.pitchWidth + 4]} />
        <meshStandardMaterial map={pitch.map} bumpMap={pitch.bumpMap} bumpScale={0.07} roughness={0.84} />
      </mesh>

      <GoalMesh x={-STADIUM_DIMS.pitchLength / 2 + 1.8} dir={-1} netTex={netTex} />
      <GoalMesh x={STADIUM_DIMS.pitchLength / 2 - 1.8} dir={1} netTex={netTex} />

      {/* Perimeter LED Advertising Boards (cleanly outside the touchlines & goals) */}
      {[
        { pos: [0, 0.56, STADIUM_DIMS.pitchWidth / 2 + 7.2] as [number, number, number], size: [112, 1.05, 0.28] as [number, number, number], rotY: 0 },
        { pos: [0, 0.56, -STADIUM_DIMS.pitchWidth / 2 - 7.2] as [number, number, number], size: [112, 1.05, 0.28] as [number, number, number], rotY: 0 },
        { pos: [STADIUM_DIMS.pitchLength / 2 + 8.5, 0.56, 0] as [number, number, number], size: [74, 1.05, 0.28] as [number, number, number], rotY: Math.PI / 2 },
        { pos: [-STADIUM_DIMS.pitchLength / 2 - 8.5, 0.56, 0] as [number, number, number], size: [74, 1.05, 0.28] as [number, number, number], rotY: Math.PI / 2 },
      ].map((b, i) => (
        <mesh key={i} position={b.pos} rotation={[0, b.rotY, 0]}>
          <boxGeometry args={b.size} />
          <meshStandardMaterial
            map={ledTex}
            emissive="#ffffff"
            emissiveMap={ledTex}
            emissiveIntensity={0.25 + nightFactor * 0.72}
            roughness={0.25}
          />
        </mesh>
      ))}

      {/* Sleek Curved Polycarbonate Player Dugouts (cleanly on the green apron outside the touchline!) */}
      <PlayerDugout x={-16} z={-STADIUM_DIMS.pitchWidth / 2 - 4.4} />
      <PlayerDugout x={16} z={-STADIUM_DIMS.pitchWidth / 2 - 4.4} />

      {/* ==================== BOWL ARCHITECTURAL SHELL ==================== */}
      <mesh geometry={geometries.frontWall} receiveShadow>
        <meshStandardMaterial map={concrete.map} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>

      <mesh geometry={geometries.midConcourse} receiveShadow>
        <meshStandardMaterial map={concrete.map} roughness={0.82} side={THREE.DoubleSide} />
      </mesh>

      <mesh geometry={geometries.upperBackWall} castShadow receiveShadow>
        <meshStandardMaterial map={concrete.map} roughness={0.82} side={THREE.DoubleSide} />
      </mesh>

      {/* Continuous concrete under-slabs beneath lower & upper bowls so zero gaps ever show */}
      <mesh geometry={geometries.lowerUnderSlab} receiveShadow>
        <meshStandardMaterial color="#64748b" roughness={0.92} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geometries.upperUnderSlab} receiveShadow>
        <meshStandardMaterial color="#64748b" roughness={0.92} side={THREE.DoubleSide} />
      </mesh>

      {/* ==================== ICONIC AKRON GREEN "VOLCANO" BERM ==================== */}
      <mesh geometry={geometries.volcanoSlope} receiveShadow castShadow>
        <meshStandardMaterial
          map={volcanoGrass.map}
          bumpMap={volcanoGrass.bumpMap}
          bumpScale={0.2}
          roughness={0.9}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh geometry={geometries.volcanoRim} receiveShadow>
        <meshStandardMaterial map={concrete.map} roughness={0.82} side={THREE.DoubleSide} />
      </mesh>

      {/* Iconic "Estadio AKRON" architectural facade lettering on the green volcano */}
      <mesh position={[signPos[0], signPos[1], signPos[2] + 1.2]} rotation={[-0.52, 0, 0]}>
        <planeGeometry args={[34, 8.5]} />
        <meshBasicMaterial map={exteriorSignTex} transparent />
      </mesh>

      {/* Clean White Recessed Concrete Access Portals (matching Image 3 & 5!) */}
      {portals.map((p, idx) => (
        <group key={idx} position={p.pos} rotation={[0, -p.angle + Math.PI / 2, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[11.5, 4.6, 8.5]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.65} />
          </mesh>
          <mesh position={[0, -0.35, 4.3]}>
            <planeGeometry args={[8.6, 3.5]} />
            <meshStandardMaterial
              color="#0f172a"
              emissive="#fbbf24"
              emissiveIntensity={0.22 + nightFactor * 0.85}
              roughness={0.2}
              metalness={0.5}
            />
          </mesh>
        </group>
      ))}

      {/* ==================== SCULPTURAL FLOATING WHITE "CLOUD" ROOF ("LA NUBE") ==================== */}
      <mesh geometry={geometries.cloudRoof} castShadow receiveShadow>
        <meshPhysicalMaterial
          map={ptfeRoof.map}
          bumpMap={ptfeRoof.bumpMap}
          bumpScale={0.07}
          color="#ffffff"
          roughness={0.34}
          metalness={0.05}
          clearcoat={0.22}
          clearcoatRoughness={0.42}
          emissive="#f1f5f9"
          emissiveIntensity={nightFactor * 0.14}
        />
      </mesh>

      {/* Dark Steel Inner Oculus Catwalk Ring */}
      <mesh geometry={geometries.innerCatwalk}>
        <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.72} side={THREE.DoubleSide} />
      </mesh>

      {/* 16 Monumental Thick Cylindrical Silver-Concrete Pillars (Images 2, 4, 5!) */}
      {cloudPillars.map((p, i) => (
        <mesh key={`pillar-${i}`} position={p.pos} castShadow receiveShadow>
          <cylinderGeometry args={[1.45, 1.65, p.height, 18]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.35} metalness={0.32} />
        </mesh>
      ))}

      {/* Stadium LED Floodlight Ring */}
      {floodlights.map((fl, idx) => (
        <group key={`fl-${idx}`} position={fl.pos} rotation={[0, -fl.angle, 0]}>
          <mesh>
            <boxGeometry args={[1.0, 0.65, 3.2]} />
            <meshStandardMaterial
              color="#ffffff"
              emissive="#fffbeb"
              emissiveIntensity={0.25 + nightFactor * 5.2}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* ==================== INTEGRATED GIANT VIDEO SCOREBOARDS ==================== */}
      {[
        { pos: [STADIUM_DIMS.innerRx + 44, 37.8, 0] as [number, number, number], rotY: -Math.PI / 2 },
        { pos: [-(STADIUM_DIMS.innerRx + 44), 37.8, 0] as [number, number, number], rotY: Math.PI / 2 },
      ].map((sb, i) => (
        <group key={`sb-${i}`} position={sb.pos} rotation={[0, sb.rotY, 0]}>
          <mesh castShadow>
            <boxGeometry args={[21, 8.8, 1.1]} />
            <meshStandardMaterial color="#0b1120" roughness={0.35} metalness={0.65} />
          </mesh>
          <mesh position={[0, 0, 0.58]}>
            <planeGeometry args={[19.8, 7.8]} />
            <meshStandardMaterial
              map={scoreboardTex}
              emissive="#ffffff"
              emissiveMap={scoreboardTex}
              emissiveIntensity={0.48 + nightFactor * 0.78}
              roughness={0.18}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
};
