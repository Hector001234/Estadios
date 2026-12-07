export type AppMode =
  | 'overview'
  | 'section'
  | 'seat_view'
  | 'vip_promo'
  | 'palco_select'
  | 'palco_view';

export type TierType = 'lower' | 'upper';

export interface SectionData {
  id: string;
  number: number;
  name: string;
  shortName: string;
  tier: TierType;
  angleStart: number;
  angleEnd: number;
  price: number;
  gate: string;
  rows: number;
  seatsPerRow: number;
  color: string;
  accentColor: string;
}

export interface SeatSelection {
  section: SectionData;
  rowIndex: number;
  rowLabel: string;
  seatNumber: number;
  position: [number, number, number];
  lookAt: [number, number, number];
  price: number;
}

export interface PalcoData {
  id: string;
  number: number;
  level: 1 | 2; // 1 = Palcos bajos, 2 = Palcos altos
  side: 'oriente' | 'poniente';
  angleStart: number;
  angleEnd: number;
  angle: number;
  price: number;
  capacity: number;
  access: string;
  available: boolean;
}

// True Superellipse Estadio Akron dimensions (zero pitch overlap!)
// Pitch is 105m (X) x 68m (Z) -> half-size 52.5 x 34.0
// With superellipse exponent n=2.9 and innerRx=71, innerRz=52:
// At 45 deg corner: x = 71 * 0.788 = 55.95 (> 52.5), z = 52 * 0.788 = 40.98 (> 34.0)
// Generous green technical apron all around the pitch!
export const STADIUM_DIMS = {
  pitchLength: 105,
  pitchWidth: 68,
  superellipseN: 2.9,
  // Inner bowl retaining wall (outside the green pitch apron)
  innerRx: 71,
  innerRz: 52,
  // Lower bowl (steep, continuous red Akron lower tier)
  lowerStartOffset: 0,
  lowerDepth: 23,
  lowerBaseY: 1.5,
  lowerTopY: 14.2,
  // Two sleek continuous curved Palco rings (Nivel 1 & Nivel 2)
  palcoInnerOffset: 23.0,
  palcoOuterOffset: 28.5,
  palco1Y: 14.6,
  palco2Y: 18.6,
  // Upper bowl (above palcos, open to sky gap under floating cloud roof)
  upperStartOffset: 27.5,
  upperDepth: 19.5,
  upperBaseY: 22.8,
  upperTopY: 33.8,
  // Exterior green volcano berm ("El Volcán")
  bermInnerOffset: 47.0,
  bermOuterOffset: 86.0,
  bermTopY: 29.5,
  // Iconic floating sculptural white "Cloud" roof ("La Nube")
  roofInnerOffset: 16.0,
  roofOuterOffset: 64.0,
  roofBottomY: 42.5,
  roofTopY: 48.2,
};

const ROW_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export function getRowLabel(rowIndex: number): string {
  if (rowIndex < ROW_LETTERS.length) return ROW_LETTERS[rowIndex];
  return `A${ROW_LETTERS[rowIndex - ROW_LETTERS.length]}`;
}

export function isSeatOccupied(sectionId: string, row: number, seat: number): boolean {
  let hash = 0;
  const str = `${sectionId}-${row}-${seat}`;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash % 100) < 20;
}

function buildSections(): SectionData[] {
  const sections: SectionData[] = [];

  const lowerDefs: Array<{
    number: number;
    name: string;
    shortName: string;
    price: number;
    gate: string;
    color: string;
  }> = [
    { number: 101, name: 'Cabecera Sur Baja', shortName: 'Cabecera Sur', price: 520, gate: 'Puerta 1', color: '#c8102e' },
    { number: 102, name: 'Esquina Suroriente', shortName: 'Esq. Suroriente', price: 580, gate: 'Puerta 2', color: '#c8102e' },
    { number: 103, name: 'Lateral Oriente Baja', shortName: 'Oriente Baja', price: 980, gate: 'Puerta 3', color: '#c8102e' },
    { number: 104, name: 'Club Chivas Oriente', shortName: 'Club Oriente', price: 1450, gate: 'Puerta 4', color: '#b91c1c' },
    { number: 105, name: 'Club Chivas Oriente', shortName: 'Club Oriente', price: 1450, gate: 'Puerta 4', color: '#b91c1c' },
    { number: 106, name: 'Lateral Oriente Baja', shortName: 'Oriente Baja', price: 980, gate: 'Puerta 5', color: '#c8102e' },
    { number: 107, name: 'Esquina Nororiente', shortName: 'Esq. Nororiente', price: 580, gate: 'Puerta 6', color: '#c8102e' },
    { number: 108, name: 'Cabecera Norte Baja', shortName: 'Cabecera Norte', price: 490, gate: 'Puerta 7', color: '#c8102e' },
    { number: 109, name: 'Cabecera Norte Baja', shortName: 'Cabecera Norte', price: 490, gate: 'Puerta 7', color: '#c8102e' },
    { number: 110, name: 'Esquina Norponiente', shortName: 'Esq. Norponiente', price: 580, gate: 'Puerta 8', color: '#c8102e' },
    { number: 111, name: 'Lateral Poniente Baja', shortName: 'Poniente Baja', price: 1120, gate: 'Puerta 9', color: '#c8102e' },
    { number: 112, name: 'Premier Poniente', shortName: 'Premier Poniente', price: 1650, gate: 'Puerta 10', color: '#b91c1c' },
    { number: 113, name: 'Premier Poniente', shortName: 'Premier Poniente', price: 1650, gate: 'Puerta 10', color: '#b91c1c' },
    { number: 114, name: 'Lateral Poniente Baja', shortName: 'Poniente Baja', price: 1120, gate: 'Puerta 11', color: '#c8102e' },
    { number: 115, name: 'Esquina Surponiente', shortName: 'Esq. Surponiente', price: 580, gate: 'Puerta 12', color: '#c8102e' },
    { number: 116, name: 'Cabecera Sur Baja', shortName: 'Cabecera Sur', price: 520, gate: 'Puerta 1', color: '#c8102e' },
  ];

  const count = lowerDefs.length;
  const step = (Math.PI * 2) / count;
  // Seamless section boundaries (zero green gap between sections!)
  const gap = 0.0004;

  lowerDefs.forEach((def, idx) => {
    const start = idx * step - step / 2 + gap;
    const end = (idx + 1) * step - step / 2 - gap;
    sections.push({
      id: `sec-${def.number}`,
      number: def.number,
      name: def.name,
      shortName: def.shortName,
      tier: 'lower',
      angleStart: start,
      angleEnd: end,
      price: def.price,
      gate: def.gate,
      rows: 18,
      seatsPerRow: 24,
      color: def.color,
      accentColor: '#ffffff',
    });
  });

  const upperDefs: Array<{
    number: number;
    name: string;
    shortName: string;
    price: number;
    gate: string;
  }> = [
    { number: 201, name: 'Cabecera Sur Alta', shortName: 'Sur Alta', price: 360, gate: 'Acceso 1A' },
    { number: 202, name: 'Esquina Suroriente Alta', shortName: 'Esq. Suroriente', price: 390, gate: 'Acceso 2A' },
    { number: 203, name: 'Lateral Oriente Alta', shortName: 'Oriente Alta', price: 540, gate: 'Acceso 3A' },
    { number: 204, name: 'Lateral Oriente Alta', shortName: 'Oriente Alta', price: 620, gate: 'Acceso 4A' },
    { number: 205, name: 'Lateral Oriente Alta', shortName: 'Oriente Alta', price: 620, gate: 'Acceso 4A' },
    { number: 206, name: 'Lateral Oriente Alta', shortName: 'Oriente Alta', price: 540, gate: 'Acceso 5A' },
    { number: 207, name: 'Esquina Nororiente Alta', shortName: 'Esq. Nororiente', price: 390, gate: 'Acceso 6A' },
    { number: 208, name: 'Cabecera Norte Alta', shortName: 'Norte Alta', price: 340, gate: 'Acceso 7A' },
    { number: 209, name: 'Cabecera Norte Alta', shortName: 'Norte Alta', price: 340, gate: 'Acceso 7A' },
    { number: 210, name: 'Esquina Norponiente Alta', shortName: 'Esq. Norponiente', price: 390, gate: 'Acceso 8A' },
    { number: 211, name: 'Lateral Poniente Alta', shortName: 'Poniente Alta', price: 590, gate: 'Acceso 9A' },
    { number: 212, name: 'Lateral Poniente Alta', shortName: 'Poniente Alta', price: 680, gate: 'Acceso 10A' },
    { number: 213, name: 'Lateral Poniente Alta', shortName: 'Poniente Alta', price: 680, gate: 'Acceso 10A' },
    { number: 214, name: 'Lateral Poniente Alta', shortName: 'Poniente Alta', price: 590, gate: 'Acceso 11A' },
    { number: 215, name: 'Esquina Surponiente Alta', shortName: 'Esq. Surponiente', price: 390, gate: 'Acceso 12A' },
    { number: 216, name: 'Cabecera Sur Alta', shortName: 'Sur Alta', price: 360, gate: 'Acceso 1A' },
  ];

  upperDefs.forEach((def, idx) => {
    const start = idx * step - step / 2 + gap;
    const end = (idx + 1) * step - step / 2 - gap;
    sections.push({
      id: `sec-${def.number}`,
      number: def.number,
      name: def.name,
      shortName: def.shortName,
      tier: 'upper',
      angleStart: start,
      angleEnd: end,
      price: def.price,
      gate: def.gate,
      rows: 14,
      seatsPerRow: 26,
      color: '#dc2626',
      accentColor: '#f8fafc',
    });
  });

  return sections;
}

function buildPalcos(): PalcoData[] {
  const palcos: PalcoData[] = [];
  const totalCount = 24; // Continuous 360-degree curved Palco ring (just like Estadio Akron!)
  const step = (Math.PI * 2) / totalCount;

  for (const level of [1, 2] as const) {
    for (let i = 0; i < totalCount; i++) {
      const angleStart = i * step;
      const angleEnd = (i + 1) * step;
      const angle = (angleStart + angleEnd) / 2;
      const isOriente = Math.sin(angle) >= 0;
      const isMidfield = Math.abs(Math.sin(angle)) > 0.65;
      const num = i + 1;

      palcos.push({
        id: `palco-n${level}-${num}`,
        number: num,
        level,
        side: isOriente ? 'oriente' : 'poniente',
        angleStart,
        angleEnd,
        angle,
        price: level === 2 ? (isMidfield ? 4900 : 4200) : isMidfield ? 5400 : 4600,
        capacity: 12,
        access: isOriente ? 'Acceso Club Oriente' : 'Acceso Club Poniente',
        available: !(num === 4 && level === 1) && !(num === 15 && level === 2),
      });
    }
  }

  return palcos;
}

export const SECTIONS: SectionData[] = buildSections();
export const PALCOS: PalcoData[] = buildPalcos();
