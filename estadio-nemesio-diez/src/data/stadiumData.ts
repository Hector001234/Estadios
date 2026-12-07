export type AppMode =
  | 'overview'
  | 'section'
  | 'seat_view'
  | 'vip_promo'
  | 'palco_select'
  | 'palco_view';

export type StandSide = 'north' | 'south' | 'west' | 'east';
export type TierType = 'lower' | 'upper';

export interface SectionData {
  id: string;
  number: number;
  name: string;
  shortName: string;
  side: StandSide;
  tier: TierType;
  /** Along-stand span in meters (X for north/south, Z for east/west) */
  spanStart: number;
  spanEnd: number;
  price: number;
  gate: string;
  rows: number;
  seatsPerRow: number;
  /** 'mosaic' = red/white/charcoal pixelated seats, 'platea' = all crimson ergonomic seats */
  seatStyle: 'mosaic' | 'platea';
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
  level: 1 | 2;
  side: StandSide;
  spanStart: number;
  spanEnd: number;
  price: number;
  capacity: number;
  access: string;
  available: boolean;
}

/**
 * True rectangular English-style proportions of Estadio Nemesio Diez ("La Bombonera", Toluca).
 * Pitch: 105m (X) x 68m (Z). Tight stands hugging the touchlines + 4 iconic red corner towers.
 */
export const STADIUM_DIMS = {
  pitchLength: 105,
  pitchWidth: 68,

  // Inner stand edges (close to pitch, zero overlap!)
  nsInnerZ: 40.5, // North (-Z) & South (+Z) front wall
  ewInnerX: 58.5, // West (-X) & East (+X) front wall

  // Stand lateral spans (leaving clean corner pockets for the 4 red towers)
  nsHalfSpanX: 54.0, // -54 to +54 (108m)
  ewHalfSpanZ: 36.0, // -36 to +36 (72m)

  // Exterior building envelope
  outerHalfX: 81.0,
  outerHalfZ: 64.0,
  roofBottomY: 27.2,
  roofTopY: 30.4,

  // Stand tier profiles (depth measured outward from inner edge)
  northLower: { startD: 0.4, depth: 12.6, baseY: 1.3, topY: 9.2 },
  southLower: { startD: 0.4, depth: 12.0, baseY: 1.3, topY: 8.8 },
  southUpper: { startD: 11.2, depth: 11.2, baseY: 16.8, topY: 24.8 },
  westLower: { startD: 0.4, depth: 11.0, baseY: 1.3, topY: 8.4 },
  westUpper: { startD: 10.6, depth: 10.4, baseY: 13.4, topY: 22.0 },
  eastLower: { startD: 0.4, depth: 11.0, baseY: 1.3, topY: 8.4 },
  eastUpper: { startD: 10.6, depth: 10.4, baseY: 13.4, topY: 22.0 },

  // Palco levels (South Preferente Palcos Nivel 1 & 2, plus North Sombra & East/West VIP boxes)
  southPalco1Y: 9.4,
  southPalco2Y: 13.0,
  northPalcoY: 9.8,
};

const ROW_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export function getRowLabel(rowIndex: number): string {
  if (rowIndex < ROW_LETTERS.length) return ROW_LETTERS[rowIndex];
  return `A${ROW_LETTERS[rowIndex - ROW_LETTERS.length]}`;
}

export function isSeatOccupied(sectionId: string, row: number, seat: number): boolean {
  let hash = 0;
  const str = `toluca-${sectionId}-${row}-${seat}`;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash % 100) < 22;
}

function buildSections(): SectionData[] {
  const sections: SectionData[] = [];
  const gap = 0.7;

  // 1. NORTH STAND — Tribuna General / Sombra (under the iconic "ORGULLO · TRADICIÓN" mural)
  const northDefs = [
    { number: 101, name: 'Tribuna General Poniente', shortName: 'General Pte.', price: 420, gate: 'Puerta 1' },
    { number: 102, name: 'Tribuna General Centro-Pte', shortName: 'General Centro', price: 480, gate: 'Puerta 2' },
    { number: 103, name: 'Tribuna General Central', shortName: 'General Central', price: 520, gate: 'Puerta 2' },
    { number: 104, name: 'Tribuna General Central', shortName: 'General Central', price: 520, gate: 'Puerta 3' },
    { number: 105, name: 'Tribuna General Centro-Ote', shortName: 'General Centro', price: 480, gate: 'Puerta 3' },
    { number: 106, name: 'Tribuna General Oriente', shortName: 'General Ote.', price: 420, gate: 'Puerta 4' },
  ];
  const nsLen = STADIUM_DIMS.nsHalfSpanX * 2;
  const nStep = nsLen / northDefs.length;
  northDefs.forEach((d, i) => {
    sections.push({
      id: `sec-${d.number}`,
      number: d.number,
      name: d.name,
      shortName: d.shortName,
      side: 'north',
      tier: 'lower',
      spanStart: -STADIUM_DIMS.nsHalfSpanX + i * nStep + gap,
      spanEnd: -STADIUM_DIMS.nsHalfSpanX + (i + 1) * nStep - gap,
      price: d.price,
      gate: d.gate,
      rows: 13,
      seatsPerRow: 20,
      seatStyle: 'mosaic',
    });
  });

  // 2. SOUTH STAND LOWER — Plateas / Preferente Baja (all-red ergonomic seats)
  const southLowerDefs = [
    { number: 111, name: 'Preferente Poniente Baja', shortName: 'Pref. Poniente', price: 780, gate: 'Acceso A1' },
    { number: 112, name: 'Plateas Central Poniente', shortName: 'Plateas Central', price: 1150, gate: 'Acceso A2' },
    { number: 113, name: 'Plateas VIP Central', shortName: 'Plateas VIP', price: 1350, gate: 'Acceso A3' },
    { number: 114, name: 'Plateas VIP Central', shortName: 'Plateas VIP', price: 1350, gate: 'Acceso A3' },
    { number: 115, name: 'Plateas Central Oriente', shortName: 'Plateas Central', price: 1150, gate: 'Acceso A4' },
    { number: 116, name: 'Preferente Oriente Baja', shortName: 'Pref. Oriente', price: 780, gate: 'Acceso A5' },
  ];
  southLowerDefs.forEach((d, i) => {
    sections.push({
      id: `sec-${d.number}`,
      number: d.number,
      name: d.name,
      shortName: d.shortName,
      side: 'south',
      tier: 'lower',
      spanStart: -STADIUM_DIMS.nsHalfSpanX + i * nStep + gap,
      spanEnd: -STADIUM_DIMS.nsHalfSpanX + (i + 1) * nStep - gap,
      price: d.price,
      gate: d.gate,
      rows: 12,
      seatsPerRow: 20,
      seatStyle: 'platea',
    });
  });

  // 3. SOUTH STAND UPPER — Preferente Alta (above Palcos Nivel 1 & 2)
  const southUpperDefs = [
    { number: 211, name: 'Preferente Alta Poniente', shortName: 'Pref. Alta Pte.', price: 540, gate: 'Acceso B1' },
    { number: 212, name: 'Preferente Alta Centro-Pte', shortName: 'Pref. Alta', price: 640, gate: 'Acceso B2' },
    { number: 213, name: 'Preferente Alta Central', shortName: 'Pref. Central', price: 690, gate: 'Acceso B3' },
    { number: 214, name: 'Preferente Alta Central', shortName: 'Pref. Central', price: 690, gate: 'Acceso B3' },
    { number: 215, name: 'Preferente Alta Centro-Ote', shortName: 'Pref. Alta', price: 640, gate: 'Acceso B4' },
    { number: 216, name: 'Preferente Alta Oriente', shortName: 'Pref. Alta Ote.', price: 540, gate: 'Acceso B5' },
  ];
  southUpperDefs.forEach((d, i) => {
    sections.push({
      id: `sec-${d.number}`,
      number: d.number,
      name: d.name,
      shortName: d.shortName,
      side: 'south',
      tier: 'upper',
      spanStart: -STADIUM_DIMS.nsHalfSpanX + i * nStep + gap,
      spanEnd: -STADIUM_DIMS.nsHalfSpanX + (i + 1) * nStep - gap,
      price: d.price,
      gate: d.gate,
      rows: 11,
      seatsPerRow: 20,
      seatStyle: 'mosaic',
    });
  });

  // 4. WEST STAND — Tribuna Diablo ("DIABLOS ROJOS" iconic home end!)
  const ewLen = STADIUM_DIMS.ewHalfSpanZ * 2;
  const ewCount = 4;
  const ewStep = ewLen / ewCount;

  const westLowerDefs = [
    { number: 121, name: 'Tribuna Diablo Norte Baja', shortName: 'Diablo Baja', price: 380, gate: 'Puerta Diablo 1' },
    { number: 122, name: 'Tribuna Diablo Central Baja', shortName: 'Diablo Central', price: 410, gate: 'Puerta Diablo 2' },
    { number: 123, name: 'Tribuna Diablo Central Baja', shortName: 'Diablo Central', price: 410, gate: 'Puerta Diablo 2' },
    { number: 124, name: 'Tribuna Diablo Sur Baja', shortName: 'Diablo Baja', price: 380, gate: 'Puerta Diablo 3' },
  ];
  westLowerDefs.forEach((d, i) => {
    sections.push({
      id: `sec-${d.number}`,
      number: d.number,
      name: d.name,
      shortName: d.shortName,
      side: 'west',
      tier: 'lower',
      spanStart: -STADIUM_DIMS.ewHalfSpanZ + i * ewStep + gap,
      spanEnd: -STADIUM_DIMS.ewHalfSpanZ + (i + 1) * ewStep - gap,
      price: d.price,
      gate: d.gate,
      rows: 11,
      seatsPerRow: 19,
      seatStyle: 'mosaic',
    });
  });

  const westUpperDefs = [
    { number: 221, name: 'Tribuna Diablo Norte Alta', shortName: 'Diablo Alta', price: 320, gate: 'Puerta Diablo 4' },
    { number: 222, name: 'Tribuna Diablo Central Alta', shortName: 'Diablo Alta', price: 350, gate: 'Puerta Diablo 4' },
    { number: 223, name: 'Tribuna Diablo Central Alta', shortName: 'Diablo Alta', price: 350, gate: 'Puerta Diablo 5' },
    { number: 224, name: 'Tribuna Diablo Sur Alta', shortName: 'Diablo Alta', price: 320, gate: 'Puerta Diablo 5' },
  ];
  westUpperDefs.forEach((d, i) => {
    sections.push({
      id: `sec-${d.number}`,
      number: d.number,
      name: d.name,
      shortName: d.shortName,
      side: 'west',
      tier: 'upper',
      spanStart: -STADIUM_DIMS.ewHalfSpanZ + i * ewStep + gap,
      spanEnd: -STADIUM_DIMS.ewHalfSpanZ + (i + 1) * ewStep - gap,
      price: d.price,
      gate: d.gate,
      rows: 10,
      seatsPerRow: 19,
      seatStyle: 'mosaic',
    });
  });

  // 5. EAST STAND — Cabecera Oriente / Visitante
  const eastLowerDefs = [
    { number: 131, name: 'Cabecera Oriente Norte Baja', shortName: 'Oriente Baja', price: 390, gate: 'Puerta 6' },
    { number: 132, name: 'Cabecera Oriente Central Baja', shortName: 'Oriente Central', price: 420, gate: 'Puerta 7' },
    { number: 133, name: 'Cabecera Oriente Central Baja', shortName: 'Oriente Central', price: 420, gate: 'Puerta 7' },
    { number: 134, name: 'Cabecera Oriente Sur Baja', shortName: 'Oriente Baja', price: 390, gate: 'Puerta 8' },
  ];
  eastLowerDefs.forEach((d, i) => {
    sections.push({
      id: `sec-${d.number}`,
      number: d.number,
      name: d.name,
      shortName: d.shortName,
      side: 'east',
      tier: 'lower',
      spanStart: -STADIUM_DIMS.ewHalfSpanZ + i * ewStep + gap,
      spanEnd: -STADIUM_DIMS.ewHalfSpanZ + (i + 1) * ewStep - gap,
      price: d.price,
      gate: d.gate,
      rows: 11,
      seatsPerRow: 19,
      seatStyle: 'mosaic',
    });
  });

  const eastUpperDefs = [
    { number: 231, name: 'Cabecera Oriente Norte Alta', shortName: 'Oriente Alta', price: 330, gate: 'Puerta 9' },
    { number: 232, name: 'Cabecera Oriente Central Alta', shortName: 'Oriente Alta', price: 360, gate: 'Puerta 9' },
    { number: 233, name: 'Cabecera Oriente Central Alta', shortName: 'Oriente Alta', price: 360, gate: 'Puerta 10' },
    { number: 234, name: 'Cabecera Oriente Sur Alta', shortName: 'Oriente Alta', price: 330, gate: 'Puerta 10' },
  ];
  eastUpperDefs.forEach((d, i) => {
    sections.push({
      id: `sec-${d.number}`,
      number: d.number,
      name: d.name,
      shortName: d.shortName,
      side: 'east',
      tier: 'upper',
      spanStart: -STADIUM_DIMS.ewHalfSpanZ + i * ewStep + gap,
      spanEnd: -STADIUM_DIMS.ewHalfSpanZ + (i + 1) * ewStep - gap,
      price: d.price,
      gate: d.gate,
      rows: 10,
      seatsPerRow: 19,
      seatStyle: 'mosaic',
    });
  });

  return sections;
}

function buildPalcos(): PalcoData[] {
  const palcos: PalcoData[] = [];
  const countPerSide = 12;
  const nsLen = STADIUM_DIMS.nsHalfSpanX * 2 - 4; // -52 to +52
  const step = nsLen / countPerSide;

  // South Stand Palcos: Nivel 1 & Nivel 2 (Prime Preferente VIP suites)
  for (const level of [1, 2] as const) {
    for (let i = 0; i < countPerSide; i++) {
      const spanStart = -52 + i * step + 0.22;
      const spanEnd = -52 + (i + 1) * step - 0.22;
      const isCentral = i >= 3 && i <= 8;
      const num = i + 1;

      palcos.push({
        id: `palco-south-n${level}-${num}`,
        number: num,
        level,
        side: 'south',
        spanStart,
        spanEnd,
        price: level === 1 ? (isCentral ? 4400 : 3800) : isCentral ? 3900 : 3400,
        capacity: 12,
        access: 'Acceso Palcos Preferente',
        available: !(num === 5 && level === 1) && !(num === 8 && level === 2),
      });
    }
  }

  // North Stand Palcos: Nivel 1 (under the iconic Orgullo y Tradición mural)
  for (let i = 0; i < countPerSide; i++) {
    const spanStart = -52 + i * step + 0.22;
    const spanEnd = -52 + (i + 1) * step - 0.22;
    const isCentral = i >= 3 && i <= 8;
    const num = 13 + i;

    palcos.push({
      id: `palco-north-n1-${num}`,
      number: num,
      level: 1,
      side: 'north',
      spanStart,
      spanEnd,
      price: isCentral ? 4100 : 3500,
      capacity: 10,
      access: 'Acceso Palcos Sombra',
      available: num !== 18,
    });
  }

  return palcos;
}

export const SECTIONS: SectionData[] = buildSections();
export const PALCOS: PalcoData[] = buildPalcos();
