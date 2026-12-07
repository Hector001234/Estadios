import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { AppMode, PalcoData, SeatSelection, SectionData } from '../../data/stadiumData';
import { NemesioDiezArchitecture } from './NemesioDiezArchitecture';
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
    if (timeOfDay <= 17.5) return 0;
    if (timeOfDay >= 20.0) return 1;
    return (timeOfDay - 17.5) / 2.5;
  }, [timeOfDay]);

  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 2]}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.04,
      }}
      camera={{ position: [106, 90, 134], fov: 44, near: 0.35, far: 1600 }}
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

      <NemesioDiezArchitecture nightFactor={nightFactor} />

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
    </Canvas>
  );
};
