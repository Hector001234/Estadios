import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { AppMode, SectionData, SECTIONS } from '../../data/stadiumData';
import { getSeatTransform } from '../../utils/stadiumMath';
import { createSculptedSeatGeometries } from '../../utils/seatGeometry';

interface StadiumSeatsAllProps {
  mode: AppMode;
  hoveredSectionId: string | null;
  selectedSection: SectionData | null;
}

interface BackgroundSeat {
  sectionId: string;
  position: [number, number, number];
  lookAt: [number, number, number];
  shade: number;
  isWhiteMosaic: boolean;
}

const COLOR_CHIVAS_RED_A = new THREE.Color('#cf102d');
const COLOR_CHIVAS_RED_B = new THREE.Color('#b40d26');
const COLOR_CHIVAS_RED_C = new THREE.Color('#dc1835');
const COLOR_CHIVAS_WHITE = new THREE.Color('#f1f5f9');
const COLOR_HOVER_GOLD = new THREE.Color('#facc15');

const GLYPHS: Record<string, string[]> = {
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  A: ['00100', '01010', '10001', '11111', '10001', '10001', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
};

function isChivasMosaicSeat(sectionNumber: number, row: number, seat: number): boolean {
  if (sectionNumber !== 204 && sectionNumber !== 205) return false;
  const rLocal = 10 - row;
  if (rLocal < 0 || rLocal >= 7) return false;
  const col = sectionNumber === 204 ? seat : seat + 26;
  const rel = col - 8;
  if (rel < 0 || rel >= 36) return false;
  const letterIdx = Math.floor(rel / 6);
  const charCol = rel % 6;
  if (charCol >= 5) return false;
  const glyph = GLYPHS['CHIVAS'[letterIdx]];
  return glyph ? glyph[rLocal][charCol] === '1' : false;
}

export const StadiumSeatsAll: React.FC<StadiumSeatsAllProps> = ({
  mode,
  hoveredSectionId,
  selectedSection,
}) => {
  const shellRef = useRef<THREE.InstancedMesh>(null);
  const frameRef = useRef<THREE.InstancedMesh>(null);

  const { shellGeo, frameGeo } = useMemo(() => createSculptedSeatGeometries(), []);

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
            shade: (r * 7 + s * 13) % 3,
            isWhiteMosaic: isChivasMosaicSeat(sec.number, r, s),
          });
        }
      }
    }
    return list;
  }, []);

  useEffect(() => {
    const shell = shellRef.current;
    const frame = frameRef.current;
    if (!shell || !frame) return;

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
        shell.setMatrixAt(i, dummy.matrix);
        frame.setMatrixAt(i, dummy.matrix);
        return;
      }

      dummy.position.set(seat.position[0], seat.position[1], seat.position[2]);
      targetVec.set(seat.lookAt[0], seat.position[1], seat.lookAt[2]);
      dummy.lookAt(targetVec);
      dummy.scale.set(1.18, 1.08, 1.08);
      dummy.updateMatrix();
      shell.setMatrixAt(i, dummy.matrix);
      frame.setMatrixAt(i, dummy.matrix);
    });

    shell.instanceMatrix.needsUpdate = true;
    frame.instanceMatrix.needsUpdate = true;
  }, [allSeats, selectedSection, mode]);

  useEffect(() => {
    const shell = shellRef.current;
    if (!shell) return;

    const canHover = mode === 'overview';
    allSeats.forEach((seat, i) => {
      const isHovered = canHover && hoveredSectionId === seat.sectionId;
      const col = isHovered
        ? COLOR_HOVER_GOLD
        : seat.isWhiteMosaic
          ? COLOR_CHIVAS_WHITE
          : seat.shade === 0
            ? COLOR_CHIVAS_RED_A
            : seat.shade === 1
              ? COLOR_CHIVAS_RED_B
              : COLOR_CHIVAS_RED_C;
      shell.setColorAt(i, col);
    });

    if (shell.instanceColor) shell.instanceColor.needsUpdate = true;
  }, [allSeats, hoveredSectionId, mode]);

  return (
    <group>
      {/* Molded Ergonomic Polypropylene Bucket Shells */}
      <instancedMesh
        ref={shellRef}
        args={[shellGeo, undefined, allSeats.length]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial roughness={0.28} metalness={0.04} clearcoat={0.35} clearcoatRoughness={0.28} />
      </instancedMesh>

      {/* Dark Steel Pedestals & Armrest Frames */}
      <instancedMesh ref={frameRef} args={[frameGeo, undefined, allSeats.length]} receiveShadow>
        <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.72} />
      </instancedMesh>
    </group>
  );
};
