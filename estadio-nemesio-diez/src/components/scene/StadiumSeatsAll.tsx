import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { AppMode, SectionData, SECTIONS } from '../../data/stadiumData';
import { getSeatTransform } from '../../utils/stadiumMath';

interface StadiumSeatsAllProps {
  mode: AppMode;
  hoveredSectionId: string | null;
  selectedSection: SectionData | null;
}

interface BackgroundSeat {
  sectionId: string;
  position: [number, number, number];
  lookAt: [number, number, number];
  colorHex: string;
}

const COLOR_HOVER_GOLD = new THREE.Color('#facc15');

/**
 * Computes the authentic Estadio Nemesio Diez pixelated red / white / charcoal mosaic
 * (visible in Photos 1 & 4) or rich all-crimson ergonomic Plateas seats (Photo 5).
 */
function pickSeatColor(sec: SectionData, r: number, s: number): string {
  if (sec.seatStyle === 'platea') {
    const shades = ['#cc001f', '#b8001b', '#d90429'];
    return shades[(r * 3 + s * 5) % 3];
  }
  // Deterministic pixelated mosaic pattern: ~58% Toluca red, ~30% crisp white, ~12% charcoal
  const h = Math.abs((sec.number * 17 + r * 31 + s * 13 + ((r * s) % 7)) % 100);
  if (h < 58) return '#cc001f';
  if (h < 88) return '#f1f5f9';
  return '#272c35';
}

export const StadiumSeatsAll: React.FC<StadiumSeatsAllProps> = ({
  mode,
  hoveredSectionId,
  selectedSection,
}) => {
  const cushionRef = useRef<THREE.InstancedMesh>(null);
  const backRef = useRef<THREE.InstancedMesh>(null);

  const allSeats = useMemo<BackgroundSeat[]>(() => {
    const list: BackgroundSeat[] = [];
    for (const sec of SECTIONS) {
      for (let r = 0; r < sec.rows; r++) {
        for (let s = 0; s < sec.seatsPerRow; s++) {
          const { position, lookAt } = getSeatTransform(sec, r, s);
          list.push({
            sectionId: sec.id,
            position,
            lookAt,
            colorHex: pickSeatColor(sec, r, s),
          });
        }
      }
    }
    return list;
  }, []);

  useEffect(() => {
    const cushion = cushionRef.current;
    const back = backRef.current;
    if (!cushion || !back) return;

    const dummy = new THREE.Object3D();
    const targetVec = new THREE.Vector3();
    const activeInteractiveId =
      selectedSection && (mode === 'section' || mode === 'seat_view' || mode === 'vip_promo')
        ? selectedSection.id
        : null;

    allSeats.forEach((seat, i) => {
      if (seat.sectionId === activeInteractiveId) {
        dummy.position.set(0, -500, 0);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        cushion.setMatrixAt(i, dummy.matrix);
        back.setMatrixAt(i, dummy.matrix);
        return;
      }

      dummy.position.set(seat.position[0], seat.position[1] + 0.16, seat.position[2]);
      targetVec.set(seat.lookAt[0], seat.position[1] + 0.16, seat.lookAt[2]);
      dummy.lookAt(targetVec);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      cushion.setMatrixAt(i, dummy.matrix);

      const backDir = new THREE.Vector3(0, 0, -0.22).applyQuaternion(dummy.quaternion);
      dummy.position.set(
        seat.position[0] + backDir.x,
        seat.position[1] + 0.48,
        seat.position[2] + backDir.z
      );
      dummy.rotation.x -= 0.15;
      dummy.updateMatrix();
      back.setMatrixAt(i, dummy.matrix);
    });

    cushion.instanceMatrix.needsUpdate = true;
    back.instanceMatrix.needsUpdate = true;
  }, [allSeats, selectedSection, mode]);

  useEffect(() => {
    const cushion = cushionRef.current;
    const back = backRef.current;
    if (!cushion || !back) return;

    const canHover = mode === 'overview';
    const tmp = new THREE.Color();

    allSeats.forEach((seat, i) => {
      const isHovered = canHover && hoveredSectionId === seat.sectionId;
      if (isHovered) {
        cushion.setColorAt(i, COLOR_HOVER_GOLD);
        back.setColorAt(i, COLOR_HOVER_GOLD);
      } else {
        tmp.set(seat.colorHex);
        cushion.setColorAt(i, tmp);
        back.setColorAt(i, tmp);
      }
    });

    if (cushion.instanceColor) cushion.instanceColor.needsUpdate = true;
    if (back.instanceColor) back.instanceColor.needsUpdate = true;
  }, [allSeats, hoveredSectionId, mode]);

  return (
    <group>
      <instancedMesh ref={cushionRef} args={[undefined, undefined, allSeats.length]} receiveShadow>
        <boxGeometry args={[0.62, 0.12, 0.48]} />
        <meshStandardMaterial roughness={0.28} metalness={0.08} />
      </instancedMesh>
      <instancedMesh ref={backRef} args={[undefined, undefined, allSeats.length]} castShadow receiveShadow>
        <boxGeometry args={[0.62, 0.56, 0.1]} />
        <meshStandardMaterial roughness={0.26} metalness={0.08} />
      </instancedMesh>
    </group>
  );
};
