import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { AppMode, PalcoData, SeatSelection, SectionData } from '../../data/stadiumData';
import {
  getPalcoSelectCameraPose,
  getPalcoTransform,
  getSeatFirstPersonPose,
  getSectionCameraPose,
} from '../../utils/stadiumMath';

interface CameraRigProps {
  mode: AppMode;
  selectedSection: SectionData | null;
  selectedSeat: SeatSelection | null;
  activePalcoLevel: 1 | 2;
  selectedPalco: PalcoData | null;
}

// Hero 3/4 aerial drone angle showing the diamond facade, "ESTADIO NEMESIO DIEZ" sign,
// red corner towers, ribbed roof, lush pitch, and the "ORGULLO · TRADICIÓN" mural inside!
const OVERVIEW_POS = new THREE.Vector3(106, 90, 134);
const OVERVIEW_TARGET = new THREE.Vector3(0, 11, 0);

export const CameraRig: React.FC<CameraRigProps> = ({
  mode,
  selectedSection,
  selectedSeat,
  activePalcoLevel,
  selectedPalco,
}) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  const desiredPos = useRef(OVERVIEW_POS.clone());
  const desiredTarget = useRef(OVERVIEW_TARGET.clone());
  const isTransitioning = useRef(false);

  useEffect(() => {
    if (mode === 'overview') {
      desiredPos.current.copy(OVERVIEW_POS);
      desiredTarget.current.copy(OVERVIEW_TARGET);
      isTransitioning.current = true;
    } else if (mode === 'section' && selectedSection) {
      const pose = getSectionCameraPose(selectedSection);
      desiredPos.current.set(...pose.position);
      desiredTarget.current.set(...pose.target);
      isTransitioning.current = true;
    } else if ((mode === 'seat_view' || mode === 'vip_promo') && selectedSeat) {
      const pose = getSeatFirstPersonPose(selectedSeat.position);
      desiredPos.current.set(...pose.position);
      desiredTarget.current.set(...pose.target);
      isTransitioning.current = true;
    } else if (mode === 'palco_select') {
      const pose = getPalcoSelectCameraPose(activePalcoLevel);
      desiredPos.current.set(...pose.position);
      desiredTarget.current.set(...pose.target);
      isTransitioning.current = true;
    } else if (mode === 'palco_view' && selectedPalco) {
      const { balconyPos, lookAt } = getPalcoTransform(selectedPalco);
      desiredPos.current.set(...balconyPos);
      desiredTarget.current.set(...lookAt);
      isTransitioning.current = true;
    }
  }, [mode, selectedSection, selectedSeat, activePalcoLevel, selectedPalco]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (isTransitioning.current) {
      const alpha = 1 - Math.exp(-4.8 * Math.min(delta, 0.05));
      camera.position.lerp(desiredPos.current, alpha);
      controls.target.lerp(desiredTarget.current, alpha);
      controls.update();

      const posDist = camera.position.distanceTo(desiredPos.current);
      const tgtDist = controls.target.distanceTo(desiredTarget.current);
      if (posDist < 0.18 && tgtDist < 0.18) {
        camera.position.copy(desiredPos.current);
        controls.target.copy(desiredTarget.current);
        controls.update();
        isTransitioning.current = false;
      }
    }
  });

  const isFirstPerson = mode === 'seat_view' || mode === 'palco_view' || mode === 'vip_promo';

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      enablePan={!isFirstPerson}
      enableZoom={!isFirstPerson}
      minDistance={isFirstPerson ? 0.5 : 18}
      maxDistance={isFirstPerson ? 120 : 380}
      maxPolarAngle={isFirstPerson ? Math.PI * 0.62 : Math.PI * 0.47}
      minPolarAngle={isFirstPerson ? Math.PI * 0.25 : 0.14}
      onStart={() => {
        isTransitioning.current = false;
      }}
    />
  );
};
