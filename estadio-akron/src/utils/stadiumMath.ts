import * as THREE from 'three';
import { PalcoData, SectionData, STADIUM_DIMS } from '../data/stadiumData';

/**
 * True Superellipse (rounded-rectangle) stadium curve matching Estadio Akron's real planform.
 * Keeps straight sidelines and rounded corners well outside the rectangular 105x68m FIFA pitch.
 */
export function getOvalPoint(
  angle: number,
  radialOffset: number,
  y: number
): [number, number, number] {
  const rx = STADIUM_DIMS.innerRx + radialOffset;
  const rz = STADIUM_DIMS.innerRz + radialOffset;
  const exp = 2 / STADIUM_DIMS.superellipseN; // ~0.6897

  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const x = Math.sign(c) * Math.pow(Math.abs(c), exp) * rx;
  const z = Math.sign(s) * Math.pow(Math.abs(s), exp) * rz;
  return [x, y, z];
}

/**
 * Returns exact 3D position and lookAt target for a seat inside a section.
 */
export function getSeatTransform(
  section: SectionData,
  rowIndex: number,
  seatIndex: number
): {
  position: [number, number, number];
  lookAt: [number, number, number];
  angle: number;
} {
  const tRow = (rowIndex + 0.5) / section.rows;
  const tSeat = (seatIndex + 0.5) / section.seatsPerRow;

  const angle = THREE.MathUtils.lerp(section.angleStart + 0.008, section.angleEnd - 0.008, tSeat);

  const startOffset =
    section.tier === 'lower' ? STADIUM_DIMS.lowerStartOffset + 0.8 : STADIUM_DIMS.upperStartOffset + 0.8;
  const depth = section.tier === 'lower' ? STADIUM_DIMS.lowerDepth - 1.6 : STADIUM_DIMS.upperDepth - 1.6;
  const baseY = section.tier === 'lower' ? STADIUM_DIMS.lowerBaseY + 0.35 : STADIUM_DIMS.upperBaseY + 0.35;
  const topY = section.tier === 'lower' ? STADIUM_DIMS.lowerTopY - 0.3 : STADIUM_DIMS.upperTopY - 0.4;

  const radialOffset = startOffset + tRow * depth;
  const y = baseY + tRow * (topY - baseY);

  const position = getOvalPoint(angle, radialOffset, y);
  const lookAt: [number, number, number] = [0, 1.0, 0];

  return { position, lookAt, angle };
}

export function getSectionCameraPose(section: SectionData): {
  position: [number, number, number];
  target: [number, number, number];
} {
  const midAngle = (section.angleStart + section.angleEnd) / 2;
  const isLower = section.tier === 'lower';

  const targetOffset = isLower
    ? STADIUM_DIMS.lowerStartOffset + STADIUM_DIMS.lowerDepth * 0.52
    : STADIUM_DIMS.upperStartOffset + STADIUM_DIMS.upperDepth * 0.5;
  const targetY = isLower
    ? (STADIUM_DIMS.lowerBaseY + STADIUM_DIMS.lowerTopY) * 0.52
    : (STADIUM_DIMS.upperBaseY + STADIUM_DIMS.upperTopY) * 0.52;

  const camOffset = isLower ? -20 : -6;
  const camY = isLower ? 23 : 39;

  return {
    position: getOvalPoint(midAngle, camOffset, camY),
    target: getOvalPoint(midAngle, targetOffset, targetY),
  };
}

export function getSeatFirstPersonPose(
  seatPos: [number, number, number]
): {
  position: [number, number, number];
  target: [number, number, number];
} {
  return {
    position: [seatPos[0], seatPos[1] + 1.35, seatPos[2]],
    target: [0, 1.4, 0],
  };
}

export function getPalcoTransform(palco: PalcoData): {
  position: [number, number, number];
  balconyPos: [number, number, number];
  lookAt: [number, number, number];
} {
  const y = palco.level === 1 ? STADIUM_DIMS.palco1Y : STADIUM_DIMS.palco2Y;
  const position = getOvalPoint(palco.angle, STADIUM_DIMS.palcoInnerOffset + 2.2, y);
  const balconyPos = getOvalPoint(palco.angle, STADIUM_DIMS.palcoInnerOffset + 0.7, y + 1.85);
  return {
    position,
    balconyPos,
    lookAt: [0, 1.5, 0],
  };
}

export function getPalcoSelectCameraPose(level: 1 | 2): {
  position: [number, number, number];
  target: [number, number, number];
} {
  const centerAngle = Math.PI / 2;
  const y = level === 1 ? STADIUM_DIMS.palco1Y + 2.2 : STADIUM_DIMS.palco2Y + 2.6;
  return {
    position: getOvalPoint(centerAngle, -26, y + 5),
    target: getOvalPoint(centerAngle, STADIUM_DIMS.palcoInnerOffset + 1.5, y),
  };
}

/**
 * Builds a curved superellipse wedge surface (used for tiered bowls, continuous curved palco floors, glass arcs, etc.).
 */
export function createTierWedgeGeometry(
  angleStart: number,
  angleEnd: number,
  innerOffset: number,
  outerOffset: number,
  baseY: number,
  topY: number,
  radialSteps = 12,
  angularSteps = 16
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= radialSteps; r++) {
    const tr = r / radialSteps;
    const offset = THREE.MathUtils.lerp(innerOffset, outerOffset, tr);
    const y = THREE.MathUtils.lerp(baseY, topY, tr);

    for (let a = 0; a <= angularSteps; a++) {
      const ta = a / angularSteps;
      const angle = THREE.MathUtils.lerp(angleStart, angleEnd, ta);
      const [x, py, z] = getOvalPoint(angle, offset, y);
      positions.push(x, py, z);
      uvs.push(ta, tr);
    }
  }

  const stride = angularSteps + 1;
  for (let r = 0; r < radialSteps; r++) {
    for (let a = 0; a < angularSteps; a++) {
      const i0 = r * stride + a;
      const i1 = i0 + 1;
      const i2 = i0 + stride;
      const i3 = i2 + 1;
      indices.push(i0, i2, i1);
      indices.push(i1, i2, i3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a curved vertical wall arc along the superellipse curve (for curved palco glass, curved balconies, handrails).
 */
export function createCurvedWallArcGeometry(
  angleStart: number,
  angleEnd: number,
  radialOffset: number,
  bottomY: number,
  topY: number,
  angularSteps = 14
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let a = 0; a <= angularSteps; a++) {
    const ta = a / angularSteps;
    const angle = THREE.MathUtils.lerp(angleStart, angleEnd, ta);
    const [bx, by, bz] = getOvalPoint(angle, radialOffset, bottomY);
    const [tx, ty, tz] = getOvalPoint(angle, radialOffset, topY);
    positions.push(bx, by, bz);
    uvs.push(ta, 0);
    positions.push(tx, ty, tz);
    uvs.push(ta, 1);
  }

  for (let a = 0; a < angularSteps; a++) {
    const i0 = a * 2;
    const i1 = i0 + 1;
    const i2 = i0 + 2;
    const i3 = i0 + 3;
    indices.push(i0, i1, i2);
    indices.push(i1, i3, i2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
