import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { STADIUM_DIMS } from '../../data/stadiumData';
import { getOvalPoint } from '../../utils/stadiumMath';
import { createLedRibbonTexture } from '../../utils/proceduralTextures';

interface MatchdayAtmosphereProps {
  nightFactor: number;
}

/**
 * 360-degree distant Sierra de la Primavera / Zapopan mountain silhouette ring
 * visible through the open sky band under Estadio Akron's floating cloud roof.
 */
function createMountainHorizonGeometry(): THREE.BufferGeometry {
  const segs = 128;
  const radius = 580;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const x = Math.cos(a) * radius;
    const z = Math.sin(a) * radius;
    // Layered organic mountain ridge heights
    const h =
      26 +
      Math.sin(a * 3 + 0.5) * 18 +
      Math.sin(a * 7 + 1.8) * 11 +
      Math.cos(a * 13 - 0.4) * 6 +
      Math.sin(a * 23) * 2.5;

    positions.push(x, -4, z);
    positions.push(x, Math.max(10, h), z);
  }

  for (let i = 0; i < segs; i++) {
    const b0 = i * 2;
    const t0 = b0 + 1;
    const b1 = b0 + 2;
    const t1 = b0 + 3;
    indices.push(b0, b1, t0);
    indices.push(t0, b1, t1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createLedRibbonRingGeometry(): THREE.BufferGeometry {
  const segs = 128;
  const offset = STADIUM_DIMS.palcoInnerOffset - 0.16;
  const bottomY = STADIUM_DIMS.upperBaseY - 1.05;
  const topY = STADIUM_DIMS.upperBaseY - 0.18;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const angle = t * Math.PI * 2;
    const [bx, by, bz] = getOvalPoint(angle, offset, bottomY);
    const [tx, ty, tz] = getOvalPoint(angle, offset, topY);
    positions.push(bx, by, bz);
    uvs.push(t, 0);
    positions.push(tx, ty, tz);
    uvs.push(t, 1);
  }

  for (let i = 0; i < segs; i++) {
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

const CornerFlag: React.FC<{ x: number; z: number; phase: number }> = ({ x, z, phase }) => {
  const flagRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (flagRef.current) {
      flagRef.current.rotation.y = Math.sin(clock.elapsedTime * 3.8 + phase) * 0.28 + 0.4;
    }
  });
  return (
    <group position={[x, 0.06, z]}>
      <mesh position={[0, 0.78, 0]} castShadow>
        <cylinderGeometry args={[0.025, 0.025, 1.56, 8]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.3} />
      </mesh>
      <mesh ref={flagRef} position={[0.24, 1.38, 0]}>
        <planeGeometry args={[0.48, 0.34]} />
        <meshStandardMaterial color="#dc2626" side={THREE.DoubleSide} roughness={0.5} />
      </mesh>
    </group>
  );
};

const BroadcastCamera: React.FC<{ pos: [number, number, number]; rotY: number }> = ({ pos, rotY }) => (
  <group position={pos} rotation={[0, rotY, 0]}>
    {/* Tripod legs */}
    <mesh position={[0, 0.65, 0]}>
      <cylinderGeometry args={[0.04, 0.28, 1.3, 6]} />
      <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.35} />
    </mesh>
    {/* Broadcast camera body */}
    <mesh position={[0, 1.42, 0]} castShadow>
      <boxGeometry args={[0.36, 0.32, 0.72]} />
      <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.3} />
    </mesh>
    {/* Telephoto lens */}
    <mesh position={[0, 1.42, 0.46]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.1, 0.12, 0.35, 10]} />
      <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.2} />
    </mesh>
    {/* Red tally light */}
    <mesh position={[0, 1.62, 0.2]}>
      <sphereGeometry args={[0.04, 8, 8]} />
      <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={3} toneMapped={false} />
    </mesh>
  </group>
);

export const MatchdayAtmosphere: React.FC<MatchdayAtmosphereProps> = ({ nightFactor }) => {
  const mountainGeo = useMemo(() => createMountainHorizonGeometry(), []);
  const ribbonGeo = useMemo(() => createLedRibbonRingGeometry(), []);
  const ribbonTex = useMemo(() => createLedRibbonTexture(), []);

  // Animate 360-degree LED ribbon live like a FIFA 26 matchday broadcast!
  useFrame((_, delta) => {
    ribbonTex.offset.x = (ribbonTex.offset.x + delta * 0.025) % 1;
  });

  // Volumetric light beams streaming from inner oculus floodlights toward pitch
  const lightBeams = useMemo(() => {
    const count = 12;
    const list: Array<{ pos: [number, number, number]; rot: [number, number, number]; len: number }> = [];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.PI / 12;
      const wave = 1.2 * Math.cos(angle * 2);
      const start = new THREE.Vector3(
        ...getOvalPoint(angle, STADIUM_DIMS.roofInnerOffset - 0.1, STADIUM_DIMS.roofBottomY + 0.2 + wave)
      );
      const end = new THREE.Vector3(Math.cos(angle) * 26, 2, Math.sin(angle) * 16);
      const mid = start.clone().add(end).multiplyScalar(0.5);
      const dir = end.clone().sub(start);
      const len = dir.length();
      const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize());
      const euler = new THREE.Euler().setFromQuaternion(quat);
      list.push({ pos: [mid.x, mid.y, mid.z], rot: [euler.x, euler.y, euler.z], len });
    }
    return list;
  }, []);

  // Hanging curved PA Speaker arrays along the inner oculus (seen in Image 2!)
  const speakerArrays = useMemo(() => {
    const count = 8;
    return Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2 + Math.PI / 8;
      const wave = 1.2 * Math.cos(angle * 2);
      const pos = getOvalPoint(angle, STADIUM_DIMS.roofInnerOffset - 0.6, STADIUM_DIMS.roofBottomY - 1.15 + wave);
      return { pos, angle };
    });
  }, []);

  // Iconic Estadio Akron alternating RED & WHITE LED uplights washing the underside of the white Cloud Roof!
  const roofUplights = useMemo(() => {
    const count = 16;
    return Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2 + Math.PI / 16;
      const wave = 1.2 * Math.cos(angle * 2);
      const pos = getOvalPoint(angle, STADIUM_DIMS.bermInnerOffset - 5.5, STADIUM_DIMS.roofBottomY - 0.6 + wave);
      const isRed = i % 2 === 0;
      return { pos, isRed };
    });
  }, []);

  const halfL = STADIUM_DIMS.pitchLength / 2 - 0.1;
  const halfW = STADIUM_DIMS.pitchWidth / 2 - 0.1;

  const mountainColor = useMemo(() => {
    const day = new THREE.Color('#6f859e');
    const night = new THREE.Color('#0c1528');
    return day.lerp(night, nightFactor);
  }, [nightFactor]);

  return (
    <group>
      {/* Distant Sierra de la Primavera / Zapopan Mountain Range Silhouette */}
      <mesh geometry={mountainGeo}>
        <meshBasicMaterial color={mountainColor} side={THREE.DoubleSide} fog />
      </mesh>

      {/* 360° Animated Glowing LED Fascia Ribbon (FIFA 26 broadcast glow!) */}
      <mesh geometry={ribbonGeo}>
        <meshStandardMaterial
          map={ribbonTex}
          emissive="#ffffff"
          emissiveMap={ribbonTex}
          emissiveIntensity={0.65 + nightFactor * 1.15}
          toneMapped={false}
          roughness={0.2}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Hanging PA Speaker Arrays under inner oculus */}
      {speakerArrays.map((sp, i) => (
        <group key={`pa-${i}`} position={sp.pos} rotation={[0, -sp.angle - Math.PI / 2, 0.28]}>
          <mesh>
            <boxGeometry args={[1.6, 2.2, 0.9]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.6} />
          </mesh>
        </group>
      ))}

      {/* Iconic Estadio Akron RED & WHITE LED Roof Uplights (matching real dusk/night photo!) */}
      {nightFactor > 0.08 &&
        roofUplights.map((ul, i) => (
          <group key={`uplight-${i}`} position={ul.pos}>
            {/* Glowing LED wash lens on roof underside */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <circleGeometry args={[3.4, 16]} />
              <meshBasicMaterial
                color={ul.isRed ? '#ff2442' : '#ffffff'}
                transparent
                opacity={nightFactor * (ul.isRed ? 0.62 : 0.45)}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
            {/* Accent red/white light pools every 2nd bay for real roof bounce */}
            {i % 2 === 0 && (
              <pointLight
                color="#ff1f3d"
                intensity={nightFactor * 420}
                distance={58}
                decay={2}
              />
            )}
          </group>
        ))}

      {/* Volumetric Stadium Floodlight Cones (visible during golden hour & night matches) */}
      {nightFactor > 0.08 &&
        lightBeams.map((b, i) => (
          <mesh key={`beam-${i}`} position={b.pos} rotation={b.rot}>
            <coneGeometry args={[14, b.len, 16, 1, true]} />
            <meshBasicMaterial
              color="#fff8dc"
              transparent
              opacity={nightFactor * 0.042}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}

      {/* 4 Fluttering Chivas Corner Flags */}
      <CornerFlag x={-halfL} z={-halfW} phase={0} />
      <CornerFlag x={halfL} z={-halfW} phase={1.2} />
      <CornerFlag x={halfL} z={halfW} phase={2.4} />
      <CornerFlag x={-halfL} z={halfW} phase={3.6} />

      {/* Match Ball on the Center Spot */}
      <mesh position={[0, 0.26, 0]} castShadow>
        <sphereGeometry args={[0.2, 16, 16]} />
        <meshStandardMaterial color="#ffffff" roughness={0.25} metalness={0.05} />
      </mesh>

      {/* Pitchside Broadcast TV Cameras */}
      <BroadcastCamera pos={[-56.5, 0.05, 8]} rotY={Math.PI / 2} />
      <BroadcastCamera pos={[56.5, 0.05, -8]} rotY={-Math.PI / 2} />
      <BroadcastCamera pos={[0, 0.05, 37.5]} rotY={Math.PI} />
      <BroadcastCamera pos={[0, 0.05, -37.5]} rotY={0} />
    </group>
  );
};
