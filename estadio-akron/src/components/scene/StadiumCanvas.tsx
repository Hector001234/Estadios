import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { AppMode, PalcoData, SeatSelection, SectionData } from '../../data/stadiumData';
import { AkronArchitecture } from './AkronArchitecture';
import { MatchdayAtmosphere } from './MatchdayAtmosphere';
import { InteractiveSections } from './InteractiveSections';
import { StadiumSeatsAll } from './StadiumSeatsAll';
import { InteractiveSeats } from './InteractiveSeats';
import { InteractivePalcos } from './InteractivePalcos';
import { CameraRig } from './CameraRig';
import { StadiumLighting } from './StadiumLighting';

interface StadiumCanvasProps {
  mode: AppMode;
  timeOfDay: number;
  hoveredSectionId: string | null;
  selectedSection: SectionData | null;
  selectedSeat: SeatSelection | null;
  activePalcoLevel: 1 | 2;
  selectedPalco: PalcoData | null;
  reservedKeys: Set<string>;
  onHoverSection: (section: SectionData | null, clientX: number, clientY: number) => void;
  onSelectSection: (section: SectionData) => void;
  onHoverSeat: (
    info: { section: SectionData; rowLabel: string; seatNumber: number; occupied: boolean; price: number } | null,
    clientX: number,
    clientY: number
  ) => void;
  onSelectSeat: (seat: SeatSelection) => void;
  onHoverPalco: (palco: PalcoData | null, clientX: number, clientY: number) => void;
  onSelectPalco: (palco: PalcoData) => void;
}

export const StadiumCanvas: React.FC<StadiumCanvasProps> = ({
  mode,
  timeOfDay,
  hoveredSectionId,
  selectedSection,
  selectedSeat,
  activePalcoLevel,
  selectedPalco,
  reservedKeys,
  onHoverSection,
  onSelectSection,
  onHoverSeat,
  onSelectSeat,
  onHoverPalco,
  onSelectPalco,
}) => {
  const nightFactor = useMemo(() => {
    if (timeOfDay <= 17.0) return 0;
    if (timeOfDay >= 19.8) return 1;
    return (timeOfDay - 17.0) / 2.8;
  }, [timeOfDay]);

  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 2]}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.06,
      }}
      camera={{ position: [24, 132, 212], fov: 44, near: 0.35, far: 1600 }}
      style={{ width: '100vw', height: '100vh', display: 'block' }}
    >
      <StadiumLighting timeOfDay={timeOfDay} nightFactor={nightFactor} />

      <CameraRig
        mode={mode}
        selectedSection={selectedSection}
        selectedSeat={selectedSeat}
        activePalcoLevel={activePalcoLevel}
        selectedPalco={selectedPalco}
      />

      <AkronArchitecture nightFactor={nightFactor} />
      <MatchdayAtmosphere nightFactor={nightFactor} />

      <InteractiveSections
        mode={mode}
        hoveredSectionId={hoveredSectionId}
        selectedSection={selectedSection}
        onHoverSection={onHoverSection}
        onSelectSection={onSelectSection}
      />

      <StadiumSeatsAll
        mode={mode}
        hoveredSectionId={hoveredSectionId}
        selectedSection={selectedSection}
      />

      {selectedSection && (mode === 'section' || mode === 'seat_view' || mode === 'vip_promo') && (
        <InteractiveSeats
          section={selectedSection}
          mode={mode}
          selectedSeat={selectedSeat}
          reservedKeys={reservedKeys}
          onHoverSeat={onHoverSeat}
          onSelectSeat={onSelectSeat}
        />
      )}

      <InteractivePalcos
        mode={mode}
        activePalcoLevel={activePalcoLevel}
        selectedPalco={selectedPalco}
        nightFactor={nightFactor}
        onHoverPalco={onHoverPalco}
        onSelectPalco={onSelectPalco}
      />

      {/* FIFA 26 / EA Sports FC Cinema Post-Processing (Bloom + Subtle Broadcast Vignette) */}
      <EffectComposer multisampling={4}>
        <Bloom
          mipmapBlur
          luminanceThreshold={1.0}
          intensity={0.55 + nightFactor * 0.65}
          radius={0.64}
        />
        <Vignette eskil={false} offset={0.2} darkness={0.38} />
      </EffectComposer>
    </Canvas>
  );
};
