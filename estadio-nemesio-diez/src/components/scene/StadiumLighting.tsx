import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Environment, Lightformer, Sky } from '@react-three/drei';

interface StadiumLightingProps {
  timeOfDay: number;
  nightFactor: number;
}

export const StadiumLighting: React.FC<StadiumLightingProps> = ({ timeOfDay, nightFactor }) => {
  const { sunPos, sunColor, sunIntensity, fogColor, ambientIntensity, envIntensity } = useMemo(() => {
    const norm = THREE.MathUtils.clamp((timeOfDay - 6) / 14, 0, 1);
    const angle = norm * Math.PI;
    const elev = Math.sin(angle);
    const horiz = Math.cos(angle);

    // High-altitude crisp Toluca sunlight (2,660m elevation!)
    const sx = -horiz * 210;
    const sy = Math.max(-8, elev * 205);
    const sz = 125;

    const golden = 1 - Math.min(1, Math.abs(Math.max(0, elev)) * 2.4);

    const dayFog = new THREE.Color('#c8dff5');
    const sunsetFog = new THREE.Color('#e6a87c');
    const nightFog = new THREE.Color('#080c18');

    const fog = dayFog.clone().lerp(sunsetFog, golden * 0.65).lerp(nightFog, nightFactor);
    const sunCol = new THREE.Color('#fffcf2').lerp(new THREE.Color('#ff944d'), golden * 0.85);

    const sIntensity = THREE.MathUtils.lerp(3.1, 0.14, nightFactor);
    const ambIntensity = THREE.MathUtils.lerp(0.45, 0.18, nightFactor);
    const eIntensity = THREE.MathUtils.lerp(0.88, 0.28, nightFactor);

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
      <fog attach="fog" args={[fogColor, 310, 820]} />

      {nightFactor < 0.88 && (
        <Sky
          distance={450000}
          sunPosition={sunPos}
          inclination={0}
          azimuth={0.25}
          turbidity={nightFactor > 0.3 ? 9.5 : 3.6}
          rayleigh={nightFactor > 0.3 ? 2.5 : 1.25}
          mieCoefficient={0.004}
          mieDirectionalG={0.82}
        />
      )}

      {/* Procedural IBL for realistic metallic diamond facade, glass palcos, and red steel reflections */}
      <Environment resolution={256} frames={1} environmentIntensity={envIntensity}>
        <Lightformer
          form="ring"
          intensity={1.9}
          color={nightFactor > 0.5 ? '#a5b4fc' : '#ffffff'}
          scale={18}
          position={[0, 14, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          color={nightFactor > 0.5 ? '#ef4444' : '#fff7ed'}
          scale={[24, 8, 1]}
          position={[14, 7, 12]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.2}
          color="#bae6fd"
          scale={[24, 6, 1]}
          position={[-16, 6, -12]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.5}
          color="#8f8d84"
          scale={[40, 40, 1]}
          position={[0, -10, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      </Environment>

      <hemisphereLight
        args={[
          nightFactor > 0.5 ? '#334155' : '#d0e6ff',
          nightFactor > 0.5 ? '#111827' : '#787266',
          ambientIntensity,
        ]}
      />

      {/* Primary Sun Key Light with sharp soft shadows across the pitch & ribbed roof */}
      <directionalLight
        position={sunPos}
        intensity={sunIntensity}
        color={sunColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-180}
        shadow-camera-right={180}
        shadow-camera-top={180}
        shadow-camera-bottom={-180}
        shadow-camera-near={10}
        shadow-camera-far={580}
        shadow-bias={-0.00035}
        shadow-normalBias={0.04}
      />

      {/* Cool sky bounce fill light */}
      <directionalLight
        position={[-120, 75, -110]}
        intensity={0.58 * (1 - nightFactor * 0.55)}
        color="#c7dcf7"
      />

      {/* Night Match Floodlights & Exterior Architectural Facade Uplights (Photo 4!) */}
      {nightFactor > 0.04 && (
        <>
          {/* Bright stadium interior pitch floodlights */}
          <pointLight
            position={[0, 36, 0]}
            intensity={nightFactor * 4800}
            distance={230}
            decay={2}
            color="#fffef5"
          />
          <pointLight
            position={[-38, 30, 0]}
            intensity={nightFactor * 2200}
            distance={165}
            decay={2}
            color="#f8fafc"
          />
          <pointLight
            position={[38, 30, 0]}
            intensity={nightFactor * 2200}
            distance={165}
            decay={2}
            color="#f8fafc"
          />
          {/* Dramatic crimson night glow around exterior corner towers */}
          <pointLight
            position={[76, 18, 60]}
            intensity={nightFactor * 1600}
            distance={90}
            decay={2}
            color="#ff1a35"
          />
          <pointLight
            position={[-76, 18, 60]}
            intensity={nightFactor * 1600}
            distance={90}
            decay={2}
            color="#ff1a35"
          />
        </>
      )}
    </>
  );
};
