import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Environment, Lightformer, Sky } from '@react-three/drei';

interface StadiumLightingProps {
  timeOfDay: number; // 6.5 to 21.5
  nightFactor: number; // 0 = day, 1 = night
}

export const StadiumLighting: React.FC<StadiumLightingProps> = ({ timeOfDay, nightFactor }) => {
  const { sunPos, sunColor, sunIntensity, fogColor, ambientIntensity, envIntensity } = useMemo(() => {
    // Map 6:00 -> 0 rad, 13:00 -> PI/2, 20:00 -> PI
    const norm = THREE.MathUtils.clamp((timeOfDay - 6) / 14, 0, 1);
    const angle = norm * Math.PI;
    const elev = Math.sin(angle);
    const horiz = Math.cos(angle);

    const sx = -horiz * 220;
    const sy = Math.max(-8, elev * 210);
    const sz = 115;

    const golden = 1 - Math.min(1, Math.abs(Math.max(0, elev)) * 2.4);

    const dayFog = new THREE.Color('#c8ddf2');
    const sunsetFog = new THREE.Color('#e8b288');
    const nightFog = new THREE.Color('#091020');

    const fog = dayFog.clone().lerp(sunsetFog, golden * 0.65).lerp(nightFog, nightFactor);
    const sunCol = new THREE.Color('#fffaf0').lerp(new THREE.Color('#ff9a52'), golden * 0.85);

    const sIntensity = THREE.MathUtils.lerp(2.9, 0.14, nightFactor);
    const ambIntensity = THREE.MathUtils.lerp(0.42, 0.18, nightFactor);
    const eIntensity = THREE.MathUtils.lerp(0.85, 0.25, nightFactor);

    return {
      sunPos: [sx, Math.max(12, sy), sz] as [number, number, number],
      sunColor: sunCol,
      sunIntensity: sIntensity,
      fogColor: fog,
      ambientIntensity: ambIntensity,
      envIntensity: eIntensity,
    };
  }, [timeOfDay, nightFactor]);

  return (
    <>
      <color attach="background" args={[fogColor]} />
      <fog attach="fog" args={[fogColor, 320, 860]} />

      {/* Physically-based atmospheric sky (visible during day & golden hour) */}
      {nightFactor < 0.88 && (
        <Sky
          distance={450000}
          sunPosition={sunPos}
          inclination={0}
          azimuth={0.25}
          turbidity={nightFactor > 0.3 ? 10 : 4.2}
          rayleigh={nightFactor > 0.3 ? 2.6 : 1.35}
          mieCoefficient={0.0045}
          mieDirectionalG={0.82}
        />
      )}

      {/* Procedural Image-Based Lighting (IBL) for realistic glass, steel, roof & seat reflections */}
      <Environment resolution={256} frames={1} environmentIntensity={envIntensity}>
        <Lightformer
          form="ring"
          intensity={1.8}
          color={nightFactor > 0.5 ? '#93c5fd' : '#ffffff'}
          scale={18}
          position={[0, 12, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          color={nightFactor > 0.5 ? '#1e3a8a' : '#fff7ed'}
          scale={[22, 8, 1]}
          position={[14, 7, 10]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.1}
          color="#bae6fd"
          scale={[24, 6, 1]}
          position={[-16, 6, -12]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.5}
          color="#a3a089"
          scale={[40, 40, 1]}
          position={[0, -10, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      </Environment>

      <hemisphereLight
        args={[
          nightFactor > 0.5 ? '#334155' : '#cfe4ff',
          nightFactor > 0.5 ? '#111827' : '#7c7560',
          ambientIntensity,
        ]}
      />

      {/* Primary Sun Key Light with high-res soft shadows */}
      <directionalLight
        position={sunPos}
        intensity={sunIntensity}
        color={sunColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-185}
        shadow-camera-right={185}
        shadow-camera-top={185}
        shadow-camera-bottom={-185}
        shadow-camera-near={10}
        shadow-camera-far={580}
        shadow-bias={-0.00035}
        shadow-normalBias={0.04}
      />

      {/* Cool sky bounce fill light */}
      <directionalLight
        position={[-120, 75, -110]}
        intensity={0.55 * (1 - nightFactor * 0.55)}
        color="#c7dcf7"
      />

      {/* Stadium Night Floodlights illuminating the pitch & bowl */}
      {nightFactor > 0.04 && (
        <>
          <pointLight
            position={[0, 50, 0]}
            intensity={nightFactor * 5200}
            distance={260}
            decay={2}
            color="#fffdf2"
          />
          <pointLight
            position={[-48, 43, 34]}
            intensity={nightFactor * 2200}
            distance={185}
            decay={2}
            color="#f8fafc"
          />
          <pointLight
            position={[48, 43, -34]}
            intensity={nightFactor * 2200}
            distance={185}
            decay={2}
            color="#f8fafc"
          />
        </>
      )}
    </>
  );
};
