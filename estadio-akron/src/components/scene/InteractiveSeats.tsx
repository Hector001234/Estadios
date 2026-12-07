import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ThreeEvent } from '@react-three/fiber';
import {
  AppMode,
  getRowLabel,
  isSeatOccupied,
  SeatSelection,
  SectionData,
} from '../../data/stadiumData';
import { getSeatTransform } from '../../utils/stadiumMath';
import { createSculptedSeatGeometries } from '../../utils/seatGeometry';

interface InteractiveSeatsProps {
  section: SectionData;
  mode: AppMode;
  selectedSeat: SeatSelection | null;
  reservedKeys: Set<string>;
  onHoverSeat: (
    info: { section: SectionData; rowLabel: string; seatNumber: number; occupied: boolean; price: number } | null,
    clientX: number,
    clientY: number
  ) => void;
  onSelectSeat: (seat: SeatSelection) => void;
}

interface SeatRecord {
  index: number;
  rowIndex: number;
  rowLabel: string;
  seatNumber: number;
  position: [number, number, number];
  lookAt: [number, number, number];
  angle: number;
  occupied: boolean;
  key: string;
}

const COLOR_AVAILABLE = new THREE.Color('#d1112e');
const COLOR_OCCUPIED = new THREE.Color('#475569');
const COLOR_HOVER = new THREE.Color('#facc15');
const COLOR_SELECTED = new THREE.Color('#f59e0b');

export const InteractiveSeats: React.FC<InteractiveSeatsProps> = ({
  section,
  mode,
  selectedSeat,
  reservedKeys,
  onHoverSeat,
  onSelectSeat,
}) => {
  const shellRef = useRef<THREE.InstancedMesh>(null);
  const frameRef = useRef<THREE.InstancedMesh>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const { shellGeo, frameGeo } = useMemo(() => createSculptedSeatGeometries(), []);

  const seats = useMemo<SeatRecord[]>(() => {
    const list: SeatRecord[] = [];
    let idx = 0;
    for (let r = 0; r < section.rows; r++) {
      const rowLabel = getRowLabel(r);
      for (let s = 0; s < section.seatsPerRow; s++) {
        const seatNumber = s + 1;
        const { position, lookAt, angle } = getSeatTransform(section, r, s);
        const key = `${section.id}-${rowLabel}-${seatNumber}`;
        const occupied = isSeatOccupied(section.id, r, s) || reservedKeys.has(key);
        list.push({
          index: idx++,
          rowIndex: r,
          rowLabel,
          seatNumber,
          position,
          lookAt,
          angle,
          occupied,
          key,
        });
      }
    }
    return list;
  }, [section, reservedKeys]);

  useEffect(() => {
    const shell = shellRef.current;
    const frame = frameRef.current;
    if (!shell || !frame) return;

    const dummy = new THREE.Object3D();
    const targetVec = new THREE.Vector3();

    seats.forEach((seat, i) => {
      const isSelected =
        selectedSeat?.section.id === section.id &&
        selectedSeat?.rowLabel === seat.rowLabel &&
        selectedSeat?.seatNumber === seat.seatNumber;
      const isHovered = hoveredIdx === i && !seat.occupied && mode === 'section';

      const boost = isHovered || isSelected ? 1.18 : 1.0;
      const yLift = isHovered || isSelected ? 0.14 : 0;

      dummy.position.set(seat.position[0], seat.position[1] + yLift, seat.position[2]);
      targetVec.set(seat.lookAt[0], seat.position[1] + yLift, seat.lookAt[2]);
      dummy.lookAt(targetVec);
      dummy.scale.set(1.18 * boost, 1.08 * boost, 1.08 * boost);
      dummy.updateMatrix();
      shell.setMatrixAt(i, dummy.matrix);
      frame.setMatrixAt(i, dummy.matrix);

      const color = isSelected
        ? COLOR_SELECTED
        : isHovered
          ? COLOR_HOVER
          : seat.occupied
            ? COLOR_OCCUPIED
            : COLOR_AVAILABLE;
      shell.setColorAt(i, color);
    });

    shell.instanceMatrix.needsUpdate = true;
    frame.instanceMatrix.needsUpdate = true;
    if (shell.instanceColor) shell.instanceColor.needsUpdate = true;
  }, [seats, hoveredIdx, selectedSeat, section.id, mode]);

  const canPick = mode === 'section';

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!canPick || e.instanceId === undefined) return;
    e.stopPropagation();
    const seat = seats[e.instanceId];
    if (!seat) return;
    setHoveredIdx(e.instanceId);
    document.body.style.cursor = seat.occupied ? 'not-allowed' : 'pointer';
    onHoverSeat(
      {
        section,
        rowLabel: seat.rowLabel,
        seatNumber: seat.seatNumber,
        occupied: seat.occupied,
        price: section.price,
      },
      e.clientX,
      e.clientY
    );
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    if (!canPick) return;
    e.stopPropagation();
    setHoveredIdx(null);
    document.body.style.cursor = 'auto';
    onHoverSeat(null, 0, 0);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!canPick || e.instanceId === undefined) return;
    e.stopPropagation();
    const seat = seats[e.instanceId];
    if (!seat || seat.occupied) return;
    document.body.style.cursor = 'auto';
    onHoverSeat(null, 0, 0);
    onSelectSeat({
      section,
      rowIndex: seat.rowIndex,
      rowLabel: seat.rowLabel,
      seatNumber: seat.seatNumber,
      position: seat.position,
      lookAt: seat.lookAt,
      price: section.price,
    });
  };

  return (
    <group>
      <instancedMesh
        ref={shellRef}
        args={[shellGeo, undefined, seats.length]}
        castShadow
        receiveShadow
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <meshPhysicalMaterial roughness={0.26} metalness={0.05} clearcoat={0.42} clearcoatRoughness={0.22} />
      </instancedMesh>

      <instancedMesh
        ref={frameRef}
        args={[frameGeo, undefined, seats.length]}
        receiveShadow
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <meshStandardMaterial color="#1e293b" roughness={0.38} metalness={0.75} />
      </instancedMesh>
    </group>
  );
};
