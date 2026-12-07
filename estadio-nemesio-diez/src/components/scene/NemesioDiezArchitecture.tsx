import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Text } from '@react-three/drei';
import { STADIUM_DIMS } from '../../data/stadiumData';
import {
  createConcreteTexture,
  createCornerScoreboardTexture,
  createDiablosRojosFasciaTexture,
  createDiamondFacadeTextures,
  createGroundPlinthTexture,
  createLedRibbonTexture,
  createOrgulloMuralTexture,
  createPitchTexture,
  createRedCornerCladdingTexture,
} from '../../utils/proceduralTextures';

interface NemesioDiezArchitectureProps {
  nightFactor: number;
}

/**
 * Builds a clean rectangular stepped concrete tier geometry along a stand's span.
 */
function buildSteppedTierMesh(
  length: number,
  depth: number,
  baseY: number,
  topY: number,
  steps: number
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(depth, 0);
  shape.lineTo(depth, topY - baseY);

  const stepD = depth / steps;
  const stepH = (topY - baseY) / steps;

  for (let i = steps - 1; i >= 0; i--) {
    shape.lineTo((i + 1) * stepD, i * stepH);
    shape.lineTo(i * stepD, i * stepH);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: false,
    steps: 1,
  });
  // Center extrusion along Z, then caller rotates/positions
  geo.translate(0, 0, -length / 2);
  geo.computeVertexNormals();
  return geo;
}

const FootballGoal: React.FC<{ position: [number, number, number]; rotationY: number }> = ({
  position,
  rotationY,
}) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {/* Crossbar & two posts */}
    <mesh position={[0, 2.44, 0]} castShadow>
      <cylinderGeometry args={[0.065, 0.065, 7.45, 12]} />
      <meshStandardMaterial color="#ffffff" roughness={0.25} metalness={0.35} />
    </mesh>
    <mesh position={[-3.66, 1.22, 0]} castShadow>
      <cylinderGeometry args={[0.065, 0.065, 2.44, 12]} />
      <meshStandardMaterial color="#ffffff" roughness={0.25} metalness={0.35} />
    </mesh>
    <mesh position={[3.66, 1.22, 0]} castShadow>
      <cylinderGeometry args={[0.065, 0.065, 2.44, 12]} />
      <meshStandardMaterial color="#ffffff" roughness={0.25} metalness={0.35} />
    </mesh>

    {/* Back net support stanchions */}
    <mesh position={[-3.66, 1.22, -1.8]}>
      <cylinderGeometry args={[0.04, 0.04, 2.44, 8]} />
      <meshStandardMaterial color="#cbd5e1" roughness={0.4} metalness={0.5} />
    </mesh>
    <mesh position={[3.66, 1.22, -1.8]}>
      <cylinderGeometry args={[0.04, 0.04, 2.44, 8]} />
      <meshStandardMaterial color="#cbd5e1" roughness={0.4} metalness={0.5} />
    </mesh>

    {/* Translucent goal net box */}
    <mesh position={[0, 1.22, -0.9]}>
      <boxGeometry args={[7.3, 2.4, 1.8]} />
      <meshStandardMaterial
        color="#f8fafc"
        transparent
        opacity={0.26}
        roughness={0.9}
        wireframe={false}
        side={THREE.DoubleSide}
      />
    </mesh>
    <mesh position={[0, 1.22, -0.9]}>
      <boxGeometry args={[7.32, 2.42, 1.82]} />
      <meshBasicMaterial color="#e2e8f0" wireframe transparent opacity={0.35} />
    </mesh>
  </group>
);

const CornerTower: React.FC<{
  xSign: 1 | -1;
  zSign: 1 | -1;
  redCladdingTex: THREE.CanvasTexture;
  scoreboardTex: THREE.CanvasTexture;
  nightFactor: number;
}> = ({ xSign, zSign, redCladdingTex, scoreboardTex, nightFactor }) => {
  // Corner pocket spans |X| in [54, 81] (width 27) and |Z| in [36, 64] (depth 28)
  const cx = xSign * 67.5;
  const cz = zSign * 50.0;

  // Angle for the inward chamfered face looking directly at pitch center (0,0,0)
  const inwardRotY = Math.atan2(-cx, -cz);
  const innerCornerX = xSign * 56.8;
  const innerCornerZ = zSign * 39.2;

  return (
    <group>
      {/* Main exterior crimson corner tower mass */}
      <mesh position={[cx, 15.2, cz]} castShadow receiveShadow>
        <boxGeometry args={[27.2, 30.4, 28.2]} />
        <meshStandardMaterial
          map={redCladdingTex}
          color="#cc001f"
          roughness={0.42}
          metalness={0.28}
          emissive="#ef112a"
          emissiveIntensity={nightFactor * 0.72}
        />
      </mesh>

      {/* Dark architectural roof cap on corner tower */}
      <mesh position={[cx, 30.65, cz]} receiveShadow>
        <boxGeometry args={[27.6, 0.5, 28.6]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.5} metalness={0.2} />
      </mesh>

      {/* Interior pitch-facing chamfered hospitality & scoreboard facade */}
      <group position={[innerCornerX, 0, innerCornerZ]} rotation={[0, inwardRotY, 0]}>
        {/* Crimson chamfered backing wall */}
        <mesh position={[0, 14.4, -1.8]} castShadow receiveShadow>
          <boxGeometry args={[18.5, 28.8, 3.6]} />
          <meshStandardMaterial
            color="#d40020"
            roughness={0.38}
            metalness={0.18}
            emissive="#b91c1c"
            emissiveIntensity={nightFactor * 0.25}
          />
        </mesh>

        {/* 4 Stacked VIP Corner Balcony Levels (matching Photos 1, 4, 5!) */}
        {[4.2, 8.2, 12.2, 16.2].map((by, idx) => (
          <group key={idx} position={[0, by, 0.2]}>
            {/* Recessed dark interior suite glass */}
            <mesh position={[0, 1.5, -0.5]}>
              <boxGeometry args={[11.2, 2.7, 0.4]} />
              <meshStandardMaterial
                color="#1e293b"
                roughness={0.15}
                metalness={0.65}
                emissive="#fde68a"
                emissiveIntensity={0.22 + nightFactor * 0.65}
              />
            </mesh>
            {/* Concrete balcony slab */}
            <mesh position={[0, 0, 0.35]} castShadow>
              <boxGeometry args={[12.4, 0.42, 1.9]} />
              <meshStandardMaterial color="#b91c1c" roughness={0.4} />
            </mesh>
            {/* Balcony railing */}
            <mesh position={[0, 0.72, 1.2]}>
              <boxGeometry args={[12.2, 0.7, 0.08]} />
              <meshStandardMaterial color="#f1f5f9" transparent opacity={0.42} roughness={0.1} metalness={0.5} />
            </mesh>
            {/* Side red structural fins framing the balconies */}
            <mesh position={[-6.4, 1.5, 0.2]}>
              <boxGeometry args={[1.1, 3.8, 2.1]} />
              <meshStandardMaterial color="#c8001e" roughness={0.35} />
            </mesh>
            <mesh position={[6.4, 1.5, 0.2]}>
              <boxGeometry args={[1.1, 3.8, 2.1]} />
              <meshStandardMaterial color="#c8001e" roughness={0.35} />
            </mesh>
          </group>
        ))}

        {/* Giant Corner LED Video Scoreboard (near top of tower, Photos 1 & 4) */}
        <mesh position={[0, 22.8, 0.25]}>
          <boxGeometry args={[11.6, 6.2, 0.6]} />
          <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.5} />
        </mesh>
        <mesh position={[0, 22.8, 0.6]}>
          <planeGeometry args={[10.8, 5.5]} />
          <meshStandardMaterial
            map={scoreboardTex}
            emissiveMap={scoreboardTex}
            emissive="#ffffff"
            emissiveIntensity={0.65 + nightFactor * 0.85}
            roughness={0.2}
          />
        </mesh>
      </group>
    </group>
  );
};

/**
 * Exposed Crimson-Red 3D Steel Roof Truss + White Canopy + Floodlight Banks
 */
const RoofStructure: React.FC<{ nightFactor: number }> = ({ nightFactor }) => {
  const { roofBottomY, roofTopY, outerHalfX, outerHalfZ } = STADIUM_DIMS;
  const trussH = roofTopY - roofBottomY - 0.3;
  const trussY = roofBottomY + trussH / 2;

  // Generate truss ribs along North/South and East/West
  const nsRibs = useMemo(() => {
    const arr: number[] = [];
    for (let x = -54; x <= 54; x += 6) arr.push(x);
    return arr;
  }, []);

  const ewRibs = useMemo(() => {
    const arr: number[] = [];
    for (let z = -36; z <= 36; z += 6) arr.push(z);
    return arr;
  }, []);

  const redSteelMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#b80c20',
        roughness: 0.38,
        metalness: 0.62,
      }),
    []
  );

  const whiteRoofMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#f1f5f9',
        roughness: 0.42,
        metalness: 0.18,
      }),
    []
  );

  const floodlightEmissive = 0.4 + nightFactor * 2.4;

  return (
    <group>
      {/* ==================== NORTH ROOF (above Mural Stand) ==================== */}
      <group>
        {/* Solid white outer canopy deck */}
        <mesh position={[0, roofTopY, -51.5]} castShadow receiveShadow material={whiteRoofMat}>
          <boxGeometry args={[112, 0.45, 25.5]} />
        </mesh>
        {/* Front crimson fascia girder */}
        <mesh position={[0, trussY, -38.8]} castShadow material={redSteelMat}>
          <boxGeometry args={[112, trussH * 0.65, 0.6]} />
        </mesh>
        {/* Exposed red steel transverse truss ribs */}
        {nsRibs.map((x) => (
          <group key={`n-rib-${x}`} position={[x, trussY, -51.5]}>
            <mesh position={[0, -trussH * 0.42, 0]} material={redSteelMat}>
              <boxGeometry args={[0.36, 0.36, 25.2]} />
            </mesh>
            <mesh position={[0, trussH * 0.35, 0]} material={redSteelMat}>
              <boxGeometry args={[0.36, 0.36, 25.2]} />
            </mesh>
            {/* Vertical truss struts */}
            {[-9, -3, 3, 9].map((zOff) => (
              <mesh key={zOff} position={[0, 0, zOff]} material={redSteelMat}>
                <boxGeometry args={[0.26, trussH * 0.8, 0.26]} />
              </mesh>
            ))}
          </group>
        ))}
        {/* Longitudinal red purlins */}
        {[-43, -49, -55, -61].map((z) => (
          <mesh key={`n-p-${z}`} position={[0, roofBottomY + 0.3, z]} material={redSteelMat}>
            <boxGeometry args={[112, 0.28, 0.28]} />
          </mesh>
        ))}
        {/* North Floodlight LED Bank */}
        <mesh position={[0, roofBottomY - 0.15, -39.0]}>
          <boxGeometry args={[92, 0.65, 0.55]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#fffef2"
            emissiveIntensity={floodlightEmissive}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* ==================== SOUTH ROOF (Iconic Ribbed/Slotted Bays - Photo 3!) ==================== */}
      <group>
        {/* Outer perimeter white frame */}
        <mesh position={[0, roofTopY, 60.5]} castShadow receiveShadow material={whiteRoofMat}>
          <boxGeometry args={[112, 0.45, 7.5]} />
        </mesh>
        {/* Iconic alternating ribbed white roof panels creating striped afternoon pitch shadows! */}
        {nsRibs.slice(0, -1).map((x, idx) => (
          <mesh
            key={`s-bay-${x}`}
            position={[x + 3, roofTopY + 0.05, 48.0]}
            castShadow
            receiveShadow
            material={whiteRoofMat}
          >
            <boxGeometry args={[idx % 2 === 0 ? 4.3 : 3.2, 0.35, 19.2]} />
          </mesh>
        ))}
        {/* Front crimson fascia girder */}
        <mesh position={[0, trussY, 38.8]} castShadow material={redSteelMat}>
          <boxGeometry args={[112, trussH * 0.65, 0.6]} />
        </mesh>
        {nsRibs.map((x) => (
          <group key={`s-rib-${x}`} position={[x, trussY, 51.5]}>
            <mesh position={[0, -trussH * 0.42, 0]} material={redSteelMat}>
              <boxGeometry args={[0.36, 0.36, 25.2]} />
            </mesh>
            <mesh position={[0, trussH * 0.35, 0]} material={redSteelMat}>
              <boxGeometry args={[0.36, 0.36, 25.2]} />
            </mesh>
            {[-9, -3, 3, 9].map((zOff) => (
              <mesh key={zOff} position={[0, 0, zOff]} material={redSteelMat}>
                <boxGeometry args={[0.26, trussH * 0.8, 0.26]} />
              </mesh>
            ))}
          </group>
        ))}
        {[43, 49, 55, 61].map((z) => (
          <mesh key={`s-p-${z}`} position={[0, roofBottomY + 0.3, z]} material={redSteelMat}>
            <boxGeometry args={[112, 0.28, 0.28]} />
          </mesh>
        ))}
        {/* South Floodlight LED Bank */}
        <mesh position={[0, roofBottomY - 0.15, 39.0]}>
          <boxGeometry args={[92, 0.65, 0.55]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#fffef2"
            emissiveIntensity={floodlightEmissive}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* ==================== WEST & EAST ROOFS ==================== */}
      {([-1, 1] as const).map((xSign) => (
        <group key={`ew-roof-${xSign}`}>
          <mesh position={[xSign * 68.8, roofTopY, 0]} castShadow receiveShadow material={whiteRoofMat}>
            <boxGeometry args={[24.8, 0.45, 76]} />
          </mesh>
          <mesh position={[xSign * 56.6, trussY, 0]} castShadow material={redSteelMat}>
            <boxGeometry args={[0.6, trussH * 0.65, 76]} />
          </mesh>
          {ewRibs.map((z) => (
            <group key={`ew-rib-${xSign}-${z}`} position={[xSign * 68.8, trussY, z]}>
              <mesh position={[0, -trussH * 0.42, 0]} material={redSteelMat}>
                <boxGeometry args={[24.4, 0.36, 0.36]} />
              </mesh>
              <mesh position={[0, trussH * 0.35, 0]} material={redSteelMat}>
                <boxGeometry args={[24.4, 0.36, 0.36]} />
              </mesh>
              {[-8, 0, 8].map((xOff) => (
                <mesh key={xOff} position={[xOff, 0, 0]} material={redSteelMat}>
                  <boxGeometry args={[0.26, trussH * 0.8, 0.26]} />
                </mesh>
              ))}
            </group>
          ))}
          {[61, 67, 73, 78].map((xAbs) => (
            <mesh key={`ew-p-${xSign}-${xAbs}`} position={[xSign * xAbs, roofBottomY + 0.3, 0]} material={redSteelMat}>
              <boxGeometry args={[0.28, 0.28, 76]} />
            </mesh>
          ))}
          {/* End-stand floodlight strip */}
          <mesh position={[xSign * 56.8, roofBottomY - 0.15, 0]}>
            <boxGeometry args={[0.55, 0.65, 58]} />
            <meshStandardMaterial
              color="#ffffff"
              emissive="#fffef2"
              emissiveIntensity={floodlightEmissive}
              roughness={0.2}
            />
          </mesh>
        </group>
      ))}

      {/* Crisp white outer cornice cap around the full stadium roof */}
      <mesh position={[0, roofTopY + 0.2, outerHalfZ - 0.5]} material={whiteRoofMat}>
        <boxGeometry args={[outerHalfX * 2 + 0.6, 0.4, 1.2]} />
      </mesh>
      <mesh position={[0, roofTopY + 0.2, -outerHalfZ + 0.5]} material={whiteRoofMat}>
        <boxGeometry args={[outerHalfX * 2 + 0.6, 0.4, 1.2]} />
      </mesh>
    </group>
  );
};

/**
 * Surrounding Toluca urban neighborhood (Photos 3 & 4):
 * Streets, sidewalks, colorful Mexican city blocks, trees, and the famous parking building with rooftop pitch!
 */
const TolucaUrbanContext: React.FC<{ nightFactor: number }> = ({ nightFactor }) => {
  const bldgRef = useRef<THREE.InstancedMesh>(null);
  const windowRef = useRef<THREE.InstancedMesh>(null);
  const treeRef = useRef<THREE.InstancedMesh>(null);

  const { buildings, trees } = useMemo(() => {
    const bList: Array<{ x: number; z: number; w: number; h: number; d: number; color: string }> = [];
    const tList: Array<{ x: number; z: number; s: number }> = [];

    const palette = [
      '#d8c3a5',
      '#e2d5c3',
      '#c97a63',
      '#d9a066',
      '#cbd5e1',
      '#b8a99a',
      '#e6ccb2',
      '#a89f91',
      '#c79a82',
      '#dfe4ea',
    ];

    // Deterministic pseudo-random helper
    let seed = 4217;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    // Place dense Toluca urban blocks outside the stadium street perimeter (|X| > 98 or |Z| > 80)
    for (let gx = -320; gx <= 320; gx += 26) {
      for (let gz = -280; gz <= 280; gz += 24) {
        // Keep clear of the stadium + surrounding avenues
        if (Math.abs(gx) < 102 && Math.abs(gz) < 84) continue;
        // Keep clear of the multi-story parking building pocket (NW corner: x in [-165, -108], z in [-72, -16])
        if (gx > -172 && gx < -104 && gz > -78 && gz < -12) continue;
        // Leave avenue corridors along X=±96 and Z=±76
        if (Math.abs(gx) < 110 && Math.abs(gx) > 88) continue;
        if (Math.abs(gz) < 88 && Math.abs(gz) > 68) continue;

        const dist = Math.hypot(gx, gz);
        if (dist > 340) continue;

        const w = 12 + rand() * 11;
        const d = 11 + rand() * 10;
        const h = 5.5 + rand() * 11 + (rand() > 0.82 ? 7 : 0);
        const color = palette[Math.floor(rand() * palette.length)];
        bList.push({
          x: gx + (rand() - 0.5) * 4,
          z: gz + (rand() - 0.5) * 4,
          w,
          h,
          d,
          color,
        });

        if (rand() > 0.65) {
          tList.push({
            x: gx + (rand() - 0.5) * 14,
            z: gz + (rand() - 0.5) * 14,
            s: 2.2 + rand() * 2.4,
          });
        }
      }
    }

    // Street trees along the stadium avenues
    for (let x = -84; x <= 84; x += 16) {
      tList.push({ x, z: 78, s: 2.8 });
      tList.push({ x, z: -78, s: 2.8 });
    }
    for (let z = -66; z <= 66; z += 16) {
      tList.push({ x: 96, z, s: 2.8 });
      tList.push({ x: -96, z, s: 2.8 });
    }

    return { buildings: bList, trees: tList };
  }, []);

  useEffect(() => {
    const bMesh = bldgRef.current;
    const wMesh = windowRef.current;
    const tMesh = treeRef.current;
    if (!bMesh || !wMesh || !tMesh) return;

    const dummy = new THREE.Object3D();
    const col = new THREE.Color();

    buildings.forEach((b, i) => {
      dummy.position.set(b.x, b.h / 2, b.z);
      dummy.scale.set(b.w, b.h, b.d);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      bMesh.setMatrixAt(i, dummy.matrix);
      col.set(b.color);
      bMesh.setColorAt(i, col);

      // Subtle glowing window band for night realism
      dummy.position.set(b.x, b.h * 0.62, b.z);
      dummy.scale.set(b.w + 0.25, Math.min(2.2, b.h * 0.28), b.d + 0.25);
      dummy.updateMatrix();
      wMesh.setMatrixAt(i, dummy.matrix);
    });

    trees.forEach((t, i) => {
      dummy.position.set(t.x, t.s * 1.15, t.z);
      dummy.scale.set(t.s, t.s * 1.1, t.s);
      dummy.updateMatrix();
      tMesh.setMatrixAt(i, dummy.matrix);
    });

    bMesh.instanceMatrix.needsUpdate = true;
    if (bMesh.instanceColor) bMesh.instanceColor.needsUpdate = true;
    wMesh.instanceMatrix.needsUpdate = true;
    tMesh.instanceMatrix.needsUpdate = true;
  }, [buildings, trees]);

  return (
    <group>
      {/* Vast Toluca valley ground plane */}
      <mesh position={[0, -0.25, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[1200, 1200]} />
        <meshStandardMaterial color={nightFactor > 0.5 ? '#181c24' : '#8b8d87'} roughness={0.95} />
      </mesh>

      {/* Stadium concrete plaza & sidewalks */}
      <mesh position={[0, -0.08, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[174, 140]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
      </mesh>

      {/* Surrounding Asphalt Avenues (Av. Constituyentes, Morelos, Aurelio Venegas) */}
      {/* South Avenue */}
      <mesh position={[0, -0.12, 74]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[460, 14]} />
        <meshStandardMaterial color="#2b303a" roughness={0.88} />
      </mesh>
      {/* North Avenue */}
      <mesh position={[0, -0.12, -74]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[460, 14]} />
        <meshStandardMaterial color="#2b303a" roughness={0.88} />
      </mesh>
      {/* West Avenue */}
      <mesh position={[-92, -0.12, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 380]} />
        <meshStandardMaterial color="#2b303a" roughness={0.88} />
      </mesh>
      {/* East Avenue */}
      <mesh position={[92, -0.12, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 380]} />
        <meshStandardMaterial color="#2b303a" roughness={0.88} />
      </mesh>

      {/* Iconic Estadio Nemesio Diez Multi-Story Parking Garage with Rooftop Mini-Pitch (Photo 3 top-left!) */}
      <group position={[-138, 0, -44]}>
        <mesh position={[0, 8.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[46, 17, 36]} />
          <meshStandardMaterial color="#d4d8df" roughness={0.7} />
        </mesh>
        {/* Horizontal parking deck stripes */}
        {[3.2, 6.4, 9.6, 12.8].map((py) => (
          <mesh key={py} position={[0, py, 0]}>
            <boxGeometry args={[46.4, 0.9, 36.4]} />
            <meshStandardMaterial color="#334155" roughness={0.8} />
          </mesh>
        ))}
        {/* Crimson Toluca branding tower on parking corner */}
        <mesh position={[20, 9.5, 16]} castShadow>
          <boxGeometry args={[7, 19, 5]} />
          <meshStandardMaterial
            color="#cc001f"
            roughness={0.4}
            emissive="#cc001f"
            emissiveIntensity={nightFactor * 0.45}
          />
        </mesh>
        {/* Green rooftop mini football pitch! */}
        <mesh position={[0, 17.15, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[34, 22]} />
          <meshStandardMaterial color="#3d9938" roughness={0.8} />
        </mesh>
      </group>

      {/* Instanced Toluca City Blocks */}
      <instancedMesh ref={bldgRef} args={[undefined, undefined, buildings.length]} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.86} metalness={0.04} />
      </instancedMesh>

      {/* Nighttime glowing city window bands */}
      <instancedMesh ref={windowRef} args={[undefined, undefined, buildings.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color="#1e293b"
          emissive="#fbbf24"
          emissiveIntensity={nightFactor * 1.15}
          roughness={0.4}
          transparent
          opacity={nightFactor > 0.1 ? 0.85 : 0}
        />
      </instancedMesh>

      {/* Urban Trees */}
      <instancedMesh ref={treeRef} args={[undefined, undefined, trees.length]} castShadow>
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#2f6631" roughness={0.9} />
      </instancedMesh>
    </group>
  );
};

export const NemesioDiezArchitecture: React.FC<NemesioDiezArchitectureProps> = ({ nightFactor }) => {
  const {
    nsInnerZ,
    ewInnerX,
    nsHalfSpanX,
    ewHalfSpanZ,
    outerHalfX,
    outerHalfZ,
    northLower,
    southLower,
    southUpper,
    westLower,
    westUpper,
    eastLower,
    eastUpper,
  } = STADIUM_DIMS;

  const textures = useMemo(() => {
    const pitch = createPitchTexture();
    const diamond = createDiamondFacadeTextures();
    // Repeat diamond tiles crisply along long N/S walls and shorter E/W walls
    const diamondNS = {
      map: diamond.map.clone(),
      bumpMap: diamond.bumpMap.clone(),
      emissiveMap: diamond.emissiveMap.clone(),
    };
    diamondNS.map.needsUpdate = true;
    diamondNS.bumpMap.needsUpdate = true;
    diamondNS.emissiveMap.needsUpdate = true;
    diamondNS.map.repeat.set(9.5, 2.2);
    diamondNS.bumpMap.repeat.set(9.5, 2.2);
    diamondNS.emissiveMap.repeat.set(9.5, 2.2);

    const diamondEW = {
      map: diamond.map.clone(),
      bumpMap: diamond.bumpMap.clone(),
      emissiveMap: diamond.emissiveMap.clone(),
    };
    diamondEW.map.needsUpdate = true;
    diamondEW.bumpMap.needsUpdate = true;
    diamondEW.emissiveMap.needsUpdate = true;
    diamondEW.map.repeat.set(6.5, 2.2);
    diamondEW.bumpMap.repeat.set(6.5, 2.2);
    diamondEW.emissiveMap.repeat.set(6.5, 2.2);

    return {
      pitch,
      diamondNS,
      diamondEW,
      redCladding: createRedCornerCladdingTexture(),
      mural: createOrgulloMuralTexture(),
      diablosFascia: createDiablosRojosFasciaTexture(),
      scoreboard: createCornerScoreboardTexture(),
      ledRibbon: createLedRibbonTexture(),
      groundPlinth: createGroundPlinthTexture(),
      concrete: createConcreteTexture(),
    };
  }, []);

  // Prebuilt stepped concrete tier geometries
  const tierGeos = useMemo(() => {
    const nsLen = nsHalfSpanX * 2;
    const ewLen = ewHalfSpanZ * 2;
    return {
      northLower: buildSteppedTierMesh(nsLen, northLower.depth, northLower.baseY, northLower.topY, 13),
      southLower: buildSteppedTierMesh(nsLen, southLower.depth, southLower.baseY, southLower.topY, 12),
      southUpper: buildSteppedTierMesh(nsLen, southUpper.depth, southUpper.baseY, southUpper.topY, 11),
      westLower: buildSteppedTierMesh(ewLen, westLower.depth, westLower.baseY, westLower.topY, 11),
      westUpper: buildSteppedTierMesh(ewLen, westUpper.depth, westUpper.baseY, westUpper.topY, 10),
      eastLower: buildSteppedTierMesh(ewLen, eastLower.depth, eastLower.baseY, eastLower.topY, 11),
      eastUpper: buildSteppedTierMesh(ewLen, eastUpper.depth, eastUpper.baseY, eastUpper.topY, 10),
    };
  }, [nsHalfSpanX, ewHalfSpanZ, northLower, southLower, southUpper, westLower, westUpper, eastLower, eastUpper]);

  const concreteMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: textures.concrete,
        color: '#b8bec6',
        roughness: 0.82,
        metalness: 0.05,
      }),
    [textures.concrete]
  );

  return (
    <group>
      {/* ==================== 1. PITCH, APRON, GOALS & DUGOUTS ==================== */}
      {/* Dark green synthetic technical apron */}
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[124, 86]} />
        <meshStandardMaterial color="#1f4d26" roughness={0.9} />
      </mesh>

      {/* Regulation 105m x 68m FIFA mowed pitch */}
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[109, 72]} />
        <meshStandardMaterial
          map={textures.pitch.map}
          bumpMap={textures.pitch.bumpMap}
          bumpScale={0.04}
          roughness={0.84}
          metalness={0.02}
        />
      </mesh>

      {/* Goals at West (-52.5) and East (+52.5) */}
      <FootballGoal position={[-52.5, 0, 0]} rotationY={Math.PI / 2} />
      <FootballGoal position={[52.5, 0, 0]} rotationY={-Math.PI / 2} />

      {/* Team Dugouts on South touchline */}
      {[-18, 18].map((dx) => (
        <group key={`dugout-${dx}`} position={[dx, 0.85, 37.6]}>
          <mesh castShadow>
            <boxGeometry args={[9.5, 1.7, 1.8]} />
            <meshStandardMaterial color="#cc001f" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.3, -0.8]}>
            <boxGeometry args={[9.0, 1.1, 0.2]} />
            <meshStandardMaterial color="#0f172a" transparent opacity={0.55} roughness={0.1} metalness={0.5} />
          </mesh>
        </group>
      ))}

      {/* Pitchside LED Advertising Ribbon Boards */}
      <mesh position={[0, 0.55, -39.4]}>
        <boxGeometry args={[108, 1.05, 0.35]} />
        <meshStandardMaterial
          map={textures.ledRibbon}
          emissiveMap={textures.ledRibbon}
          emissive="#ffffff"
          emissiveIntensity={0.38 + nightFactor * 0.65}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[0, 0.55, 39.4]}>
        <boxGeometry args={[108, 1.05, 0.35]} />
        <meshStandardMaterial
          map={textures.ledRibbon}
          emissiveMap={textures.ledRibbon}
          emissive="#ffffff"
          emissiveIntensity={0.38 + nightFactor * 0.65}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[-57.4, 0.55, 0]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[72, 1.05, 0.35]} />
        <meshStandardMaterial
          map={textures.ledRibbon}
          emissiveMap={textures.ledRibbon}
          emissive="#ffffff"
          emissiveIntensity={0.38 + nightFactor * 0.65}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[57.4, 0.55, 0]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[72, 1.05, 0.35]} />
        <meshStandardMaterial
          map={textures.ledRibbon}
          emissiveMap={textures.ledRibbon}
          emissive="#ffffff"
          emissiveIntensity={0.38 + nightFactor * 0.65}
          roughness={0.3}
        />
      </mesh>

      {/* ==================== 2. CONCRETE STAND BOWLS ==================== */}
      {/* NORTH LOWER (Tribuna General / Sombra) */}
      <mesh
        geometry={tierGeos.northLower}
        material={concreteMat}
        position={[0, northLower.baseY, -(nsInnerZ + northLower.startD)]}
        rotation={[0, Math.PI / 2, 0]}
        castShadow
        receiveShadow
      />
      {/* North front crimson wall */}
      <mesh position={[0, 0.65, -nsInnerZ]} receiveShadow>
        <boxGeometry args={[108, 1.3, 0.8]} />
        <meshStandardMaterial color="#b91c1c" roughness={0.45} />
      </mesh>
      {/* North mid-level dark palco/media band */}
      <mesh position={[0, 11.4, -(nsInnerZ + 14.8)]} receiveShadow>
        <boxGeometry args={[108, 3.6, 3.8]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.3} />
      </mesh>
      {/* ICONIC NORTH STAND "ORGULLO · TRADICIÓN" MURAL WALL (Photos 1, 4, 5!) */}
      <mesh position={[0, 20.1, -(nsInnerZ + 17.5)]} receiveShadow>
        <planeGeometry args={[108, 13.6]} />
        <meshStandardMaterial
          map={textures.mural}
          roughness={0.52}
          metalness={0.08}
          emissiveMap={textures.mural}
          emissive="#ffffff"
          emissiveIntensity={nightFactor * 0.32}
        />
      </mesh>
      {/* Concrete backing behind mural */}
      <mesh position={[0, 14.5, -(outerHalfZ - 2.6)]} receiveShadow>
        <boxGeometry args={[108, 29, 4.8]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.8} />
      </mesh>

      {/* SOUTH LOWER (Plateas / Preferente Baja) */}
      <mesh
        geometry={tierGeos.southLower}
        material={concreteMat}
        position={[0, southLower.baseY, nsInnerZ + southLower.startD]}
        rotation={[0, -Math.PI / 2, 0]}
        castShadow
        receiveShadow
      />
      {/* South front crimson parapet */}
      <mesh position={[0, 0.65, nsInnerZ]} receiveShadow>
        <boxGeometry args={[108, 1.3, 0.8]} />
        <meshStandardMaterial color="#b91c1c" roughness={0.45} />
      </mesh>
      {/* South Palcos Structural Slabs (Nivel 1 & Nivel 2) */}
      <mesh position={[0, 9.2, nsInnerZ + 14.2]} receiveShadow>
        <boxGeometry args={[108, 0.45, 5.4]} />
        <meshStandardMaterial color="#cc001f" roughness={0.4} />
      </mesh>
      <mesh position={[0, 12.8, nsInnerZ + 14.2]} receiveShadow>
        <boxGeometry args={[108, 0.45, 5.4]} />
        <meshStandardMaterial color="#cc001f" roughness={0.4} />
      </mesh>
      {/* SOUTH UPPER (Preferente Alta) */}
      <mesh
        geometry={tierGeos.southUpper}
        material={concreteMat}
        position={[0, southUpper.baseY, nsInnerZ + southUpper.startD]}
        rotation={[0, -Math.PI / 2, 0]}
        castShadow
        receiveShadow
      />
      {/* South upper crimson fascia */}
      <mesh position={[0, 16.5, nsInnerZ + southUpper.startD - 0.1]}>
        <boxGeometry args={[108, 1.1, 0.5]} />
        <meshStandardMaterial color="#b91c1c" roughness={0.38} />
      </mesh>

      {/* WEST LOWER & UPPER (Tribuna Diablo — "DIABLOS ROJOS") */}
      <mesh
        geometry={tierGeos.westLower}
        material={concreteMat}
        position={[-(ewInnerX + westLower.startD), westLower.baseY, 0]}
        rotation={[0, Math.PI, 0]}
        castShadow
        receiveShadow
      />
      <mesh position={[-ewInnerX, 0.65, 0]} receiveShadow>
        <boxGeometry args={[0.8, 1.3, 72]} />
        <meshStandardMaterial color="#b91c1c" roughness={0.45} />
      </mesh>
      {/* Iconic angled crimson "DIABLOS ROJOS" fascia (Photo 1 bottom & Photo 5!) */}
      <mesh position={[-(ewInnerX + 11.4), 10.9, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[72, 4.2]} />
        <meshStandardMaterial
          map={textures.diablosFascia}
          roughness={0.36}
          emissiveMap={textures.diablosFascia}
          emissive="#ffffff"
          emissiveIntensity={nightFactor * 0.28}
        />
      </mesh>
      <mesh
        geometry={tierGeos.westUpper}
        material={concreteMat}
        position={[-(ewInnerX + westUpper.startD), westUpper.baseY, 0]}
        rotation={[0, Math.PI, 0]}
        castShadow
        receiveShadow
      />

      {/* EAST LOWER & UPPER (Cabecera Oriente / Visitante) */}
      <mesh
        geometry={tierGeos.eastLower}
        material={concreteMat}
        position={[ewInnerX + eastLower.startD, eastLower.baseY, 0]}
        rotation={[0, 0, 0]}
        castShadow
        receiveShadow
      />
      <mesh position={[ewInnerX, 0.65, 0]} receiveShadow>
        <boxGeometry args={[0.8, 1.3, 72]} />
        <meshStandardMaterial color="#b91c1c" roughness={0.45} />
      </mesh>
      <mesh position={[ewInnerX + 11.4, 10.9, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[72, 4.2]} />
        <meshStandardMaterial color="#b91c1c" roughness={0.4} />
      </mesh>
      <mesh
        geometry={tierGeos.eastUpper}
        material={concreteMat}
        position={[ewInnerX + eastUpper.startD, eastUpper.baseY, 0]}
        rotation={[0, 0, 0]}
        castShadow
        receiveShadow
      />

      {/* ==================== 3. FOUR ICONIC RED CORNER TOWERS ==================== */}
      <CornerTower
        xSign={-1}
        zSign={-1}
        redCladdingTex={textures.redCladding}
        scoreboardTex={textures.scoreboard}
        nightFactor={nightFactor}
      />
      <CornerTower
        xSign={1}
        zSign={-1}
        redCladdingTex={textures.redCladding}
        scoreboardTex={textures.scoreboard}
        nightFactor={nightFactor}
      />
      <CornerTower
        xSign={-1}
        zSign={1}
        redCladdingTex={textures.redCladding}
        scoreboardTex={textures.scoreboard}
        nightFactor={nightFactor}
      />
      <CornerTower
        xSign={1}
        zSign={1}
        redCladdingTex={textures.redCladding}
        scoreboardTex={textures.scoreboard}
        nightFactor={nightFactor}
      />

      {/* ==================== 4. EXPOSED RED STEEL ROOF & FLOODLIGHTS ==================== */}
      <RoofStructure nightFactor={nightFactor} />

      {/* ==================== 5. ICONIC 3D DIAMOND-QUILTED EXTERIOR FACADE ==================== */}
      {/* South Main Street Facade (+Z) */}
      <group position={[0, 0, outerHalfZ]}>
        {/* Street-level white concrete plinth with vents & gates (Photo 2) */}
        <mesh position={[0, 2.6, -0.8]} receiveShadow>
          <boxGeometry args={[108.4, 5.2, 1.6]} />
          <meshStandardMaterial map={textures.groundPlinth} roughness={0.78} />
        </mesh>
        {/* Cantilevered dark soffit transition under diamond facade */}
        <mesh position={[0, 5.2, -0.4]}>
          <boxGeometry args={[108.8, 0.7, 2.2]} />
          <meshStandardMaterial color="#272d35" roughness={0.65} />
        </mesh>
        {/* Sculptural 3D Diamond-Quilted Silver Cladding (Y=5.4 to 30.0) */}
        <mesh position={[0, 17.7, 0.25]} castShadow receiveShadow>
          <boxGeometry args={[108.4, 24.8, 0.9]} />
          <meshStandardMaterial
            map={textures.diamondNS.map}
            bumpMap={textures.diamondNS.bumpMap}
            bumpScale={0.55}
            emissiveMap={textures.diamondNS.emissiveMap}
            emissive="#c7d2fe"
            emissiveIntensity={nightFactor * 0.95}
            roughness={0.34}
            metalness={0.52}
          />
        </mesh>

        {/* GIANT 3D RED "ESTADIO NEMESIO DIEZ" EXTRUDED SIGNAGE (Photos 2, 3, 4!) */}
        {/* Layered 3D depth extrusion for realistic architectural signage */}
        {[0.82, 0.94, 1.06, 1.18].map((zOff, i) => (
          <group key={i} position={[0, 18.2, zOff]}>
            <Text
              position={[-16.5, 4.4, 0]}
              fontSize={3.6}
              letterSpacing={0.08}
              color={i === 3 ? '#d90429' : '#7f0012'}
              anchorX="left"
              anchorY="middle"
              fontWeight={900}
            >
              ESTADIO
              <meshStandardMaterial
                color={i === 3 ? '#d90429' : '#7f0012'}
                roughness={0.28}
                metalness={0.22}
                emissive={i === 3 ? '#f59e0b' : '#dc2626'}
                emissiveIntensity={nightFactor * (i === 3 ? 1.35 : 0.6)}
              />
            </Text>
            <Text
              position={[-16.8, -0.4, 0]}
              fontSize={5.4}
              letterSpacing={0.04}
              color={i === 3 ? '#d90429' : '#7f0012'}
              anchorX="left"
              anchorY="middle"
              fontWeight={900}
            >
              NEMESIO DIEZ
              <meshStandardMaterial
                color={i === 3 ? '#d90429' : '#7f0012'}
                roughness={0.28}
                metalness={0.22}
                emissive={i === 3 ? '#f59e0b' : '#dc2626'}
                emissiveIntensity={nightFactor * (i === 3 ? 1.35 : 0.6)}
              />
            </Text>
          </group>
        ))}
      </group>

      {/* North Exterior Diamond Facade (-Z) */}
      <group position={[0, 0, -outerHalfZ]} rotation={[0, Math.PI, 0]}>
        <mesh position={[0, 2.6, -0.8]} receiveShadow>
          <boxGeometry args={[108.4, 5.2, 1.6]} />
          <meshStandardMaterial map={textures.groundPlinth} roughness={0.78} />
        </mesh>
        <mesh position={[0, 17.7, 0.25]} castShadow receiveShadow>
          <boxGeometry args={[108.4, 24.8, 0.9]} />
          <meshStandardMaterial
            map={textures.diamondNS.map}
            bumpMap={textures.diamondNS.bumpMap}
            bumpScale={0.55}
            emissiveMap={textures.diamondNS.emissiveMap}
            emissive="#c7d2fe"
            emissiveIntensity={nightFactor * 0.95}
            roughness={0.34}
            metalness={0.52}
          />
        </mesh>
      </group>

      {/* West & East Exterior Diamond Facades (±X) */}
      {([-1, 1] as const).map((xSign) => (
        <group
          key={`ew-ext-${xSign}`}
          position={[xSign * outerHalfX, 0, 0]}
          rotation={[0, xSign === 1 ? Math.PI / 2 : -Math.PI / 2, 0]}
        >
          <mesh position={[0, 2.6, -0.8]} receiveShadow>
            <boxGeometry args={[72.4, 5.2, 1.6]} />
            <meshStandardMaterial map={textures.groundPlinth} roughness={0.78} />
          </mesh>
          <mesh position={[0, 17.7, 0.25]} castShadow receiveShadow>
            <boxGeometry args={[72.4, 24.8, 0.9]} />
            <meshStandardMaterial
              map={textures.diamondEW.map}
              bumpMap={textures.diamondEW.bumpMap}
              bumpScale={0.55}
              emissiveMap={textures.diamondEW.emissiveMap}
              emissive="#c7d2fe"
              emissiveIntensity={nightFactor * 0.95}
              roughness={0.34}
              metalness={0.52}
            />
          </mesh>
        </group>
      ))}

      {/* ==================== 6. TOLUCA URBAN SURROUNDINGS ==================== */}
      <TolucaUrbanContext nightFactor={nightFactor} />
    </group>
  );
};
