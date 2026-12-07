import { PalcoData, SectionData, STADIUM_DIMS, StandSide, TierType } from '../data/stadiumData';

export interface TierProfile {
  startD: number;
  depth: number;
  baseY: number;
  topY: number;
}

export function getTierProfile(side: StandSide, tier: TierType): TierProfile {
  if (side === 'north') return STADIUM_DIMS.northLower;
  if (side === 'south') return tier === 'lower' ? STADIUM_DIMS.southLower : STADIUM_DIMS.southUpper;
  if (side === 'west') return tier === 'lower' ? STADIUM_DIMS.westLower : STADIUM_DIMS.westUpper;
  return tier === 'lower' ? STADIUM_DIMS.eastLower : STADIUM_DIMS.eastUpper;
}

/**
 * Converts a local (side, span, outwardDepth, y) coordinate into 3D world (x, y, z).
 * - north: stand is at -Z, extends further into -Z; span is X
 * - south: stand is at +Z, extends further into +Z; span is X
 * - west:  stand is at -X, extends further into -X; span is Z
 * - east:  stand is at +X, extends further into +X; span is Z
 */
export function standToWorld(
  side: StandSide,
  span: number,
  outwardDepth: number,
  y: number
): [number, number, number] {
  if (side === 'north') {
    return [span, y, -(STADIUM_DIMS.nsInnerZ + outwardDepth)];
  }
  if (side === 'south') {
    return [span, y, STADIUM_DIMS.nsInnerZ + outwardDepth];
  }
  if (side === 'west') {
    return [-(STADIUM_DIMS.ewInnerX + outwardDepth), y, span];
  }
  return [STADIUM_DIMS.ewInnerX + outwardDepth, y, span];
}

/** Inward-facing unit normal for each stand (pointing toward the pitch) */
export function getStandInwardNormal(side: StandSide): [number, number, number] {
  if (side === 'north') return [0, 0, 1];
  if (side === 'south') return [0, 0, -1];
  if (side === 'west') return [1, 0, 0];
  return [-1, 0, 0];
}

export function getSeatTransform(
  section: SectionData,
  rowIndex: number,
  seatIndex: number
): {
  position: [number, number, number];
  lookAt: [number, number, number];
} {
  const profile = getTierProfile(section.side, section.tier);
  const tRow = section.rows > 1 ? rowIndex / (section.rows - 1) : 0.5;
  const tSeat = section.seatsPerRow > 1 ? seatIndex / (section.seatsPerRow - 1) : 0.5;

  const pad = 0.55;
  const span = section.spanStart + pad + (section.spanEnd - section.spanStart - pad * 2) * tSeat;
  const d = profile.startD + 0.55 + (profile.depth - 1.1) * tRow;
  const y = profile.baseY + (profile.topY - profile.baseY) * tRow;

  const position = standToWorld(section.side, span, d, y);
  // Look straight across toward the pitch center (slightly biased toward the seat's span)
  const lookAt: [number, number, number] =
    section.side === 'north' || section.side === 'south'
      ? [span * 0.25, 0.5, 0]
      : [0, 0.5, span * 0.25];

  return { position, lookAt };
}

export function getSectionCameraPose(section: SectionData): {
  position: [number, number, number];
  target: [number, number, number];
} {
  const profile = getTierProfile(section.side, section.tier);
  const midSpan = (section.spanStart + section.spanEnd) * 0.5;
  const midD = profile.startD + profile.depth * 0.5;
  const midY = (profile.baseY + profile.topY) * 0.5;

  const target = standToWorld(section.side, midSpan, midD, midY + 0.5);
  const [nx, , nz] = getStandInwardNormal(section.side);

  // Pull camera inward toward the pitch & slightly elevated so all seats in the section are crystal clear
  const distInward = section.tier === 'lower' ? 23 : 26;
  const liftY = section.tier === 'lower' ? 11.5 : 8.5;

  const position: [number, number, number] = [
    target[0] + nx * distInward,
    target[1] + liftY,
    target[2] + nz * distInward,
  ];

  return { position, target };
}

export function getSeatFirstPersonPose(seatPos: [number, number, number]): {
  position: [number, number, number];
  target: [number, number, number];
} {
  const eyePos: [number, number, number] = [seatPos[0], seatPos[1] + 1.38, seatPos[2]];
  // Look toward center of pitch from eye level
  const dx = -eyePos[0];
  const dz = -eyePos[2];
  const dist = Math.hypot(dx, dz) || 1;
  const lookDist = Math.min(dist, 42);
  const target: [number, number, number] = [
    eyePos[0] + (dx / dist) * lookDist,
    Math.max(0.8, eyePos[1] - 4.2),
    eyePos[2] + (dz / dist) * lookDist,
  ];

  return { position: eyePos, target };
}

export function getPalcoTransform(palco: PalcoData): {
  center: [number, number, number];
  width: number;
  rotationY: number;
  balconyPos: [number, number, number];
  lookAt: [number, number, number];
} {
  const midSpan = (palco.spanStart + palco.spanEnd) * 0.5;
  const width = palco.spanEnd - palco.spanStart;

  const isSouth = palco.side === 'south';
  const y = isSouth
    ? palco.level === 1
      ? STADIUM_DIMS.southPalco1Y
      : STADIUM_DIMS.southPalco2Y
    : STADIUM_DIMS.northPalcoY;

  const d = isSouth ? 13.8 : 14.2;
  const center = standToWorld(palco.side, midSpan, d, y);
  const [nx, , nz] = getStandInwardNormal(palco.side);

  // Balcony camera position right at the glass railing of the suite
  const balconyPos: [number, number, number] = [
    center[0] + nx * 1.4,
    y + 1.55,
    center[2] + nz * 1.4,
  ];

  const lookAt: [number, number, number] = [midSpan * 0.2, 0.8, 0];
  const rotationY = isSouth ? Math.PI : 0;

  return { center, width, rotationY, balconyPos, lookAt };
}

export function getPalcoSelectCameraPose(level: 1 | 2): {
  position: [number, number, number];
  target: [number, number, number];
} {
  const y = level === 1 ? STADIUM_DIMS.southPalco1Y + 1.5 : STADIUM_DIMS.southPalco2Y + 1.5;
  return {
    position: [0, y + 12, -16],
    target: [0, y, STADIUM_DIMS.nsInnerZ + 12],
  };
}
