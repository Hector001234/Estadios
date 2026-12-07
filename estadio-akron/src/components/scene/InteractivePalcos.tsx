import React, { useMemo, useState } from 'react';
import * as THREE from 'three';
import { ThreeEvent } from '@react-three/fiber';
import { AppMode, PalcoData, PALCOS, STADIUM_DIMS } from '../../data/stadiumData';
import {
  createCurvedWallArcGeometry,
  createTierWedgeGeometry,
  getOvalPoint,
} from '../../utils/stadiumMath';
import { createSculptedSeatGeometries } from '../../utils/seatGeometry';

interface InteractivePalcosProps {
  mode: AppMode;
  activePalcoLevel: 1 | 2;
  selectedPalco: PalcoData | null;
  nightFactor: number;
  onHoverPalco: (palco: PalcoData | null, clientX: number, clientY: number) => void;
  onSelectPalco: (palco: PalcoData) => void;
}

/**
 * True Estadio Akron continuous 360-degree CURVED Palco VIP rings (Nivel 1 & Nivel 2).
 * White concrete parapet wall + brushed satin-aluminum stanchions & top rail + clear glass balustrade
 * + sculpted ergonomic VIP leather chairs (matching the real Estadio Akron Palco photo!).
 */
export const InteractivePalcos: React.FC<InteractivePalcosProps> = ({
  mode,
  activePalcoLevel,
  selectedPalco,
  nightFactor,
  onHoverPalco,
  onSelectPalco,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const canPick = mode === 'palco_select';

  const { shellGeo, frameGeo } = useMemo(() => createSculptedSeatGeometries(), []);

  const palcoMeshes = useMemo(() => {
    const inner = STADIUM_DIMS.palcoInnerOffset;
    const outer = STADIUM_DIMS.palcoOuterOffset;
    const suiteH = 3.7;

    return PALCOS.map((palco) => {
      const y = palco.level === 1 ? STADIUM_DIMS.palco1Y : STADIUM_DIMS.palco2Y;

      const floorGeo = createTierWedgeGeometry(palco.angleStart, palco.angleEnd, inner, outer, y, y, 2, 8);
      const ceilingGeo = createTierWedgeGeometry(
        palco.angleStart,
        palco.angleEnd,
        inner - 0.15,
        outer,
        y + suiteH,
        y + suiteH,
        2,
        8
      );

      // Gleaming white concrete parapet wall (matches foreground of real Palco photo!)
      const fasciaGeo = createCurvedWallArcGeometry(
        palco.angleStart,
        palco.angleEnd,
        inner - 0.12,
        y - 0.55,
        y + 0.58,
        8
      );

      // Clear tempered glass balustrade
      const railGlassGeo = createCurvedWallArcGeometry(
        palco.angleStart,
        palco.angleEnd,
        inner - 0.08,
        y + 0.58,
        y + 1.24,
        8
      );

      // Brushed satin-aluminum top handrail bar
      const topRailGeo = createCurvedWallArcGeometry(
        palco.angleStart,
        palco.angleEnd,
        inner - 0.06,
        y + 1.22,
        y + 1.31,
        8
      );

      // Curved dark reflective glass facade of VIP suite interior
      const suiteGlassGeo = createCurvedWallArcGeometry(
        palco.angleStart,
        palco.angleEnd,
        inner + 2.4,
        y + 0.1,
        y + suiteH - 0.1,
        8
      );

      const backdropGeo = createCurvedWallArcGeometry(
        palco.angleStart,
        palco.angleEnd,
        outer - 0.25,
        y + 0.1,
        y + suiteH - 0.1,
        8
      );

      // Satin-aluminum vertical rail stanchion posts (4 per palco)
      const postPositions = [0.1, 0.37, 0.63, 0.9].map((t) => {
        const ang = THREE.MathUtils.lerp(palco.angleStart, palco.angleEnd, t);
        return getOvalPoint(ang, inner - 0.08, y + 0.92);
      });

      // Sculpted VIP balcony chairs following the exact curve
      const seatCount = 6;
      const seatTransforms = Array.from({ length: seatCount }, (_, idx) => {
        const t = (idx + 0.5) / seatCount;
        const ang = THREE.MathUtils.lerp(palco.angleStart + 0.015, palco.angleEnd - 0.015, t);
        const pos = getOvalPoint(ang, inner + 1.15, y + 0.08);
        return { pos, rotY: -ang - Math.PI / 2 };
      });

      return {
        palco,
        floorGeo,
        ceilingGeo,
        fasciaGeo,
        railGlassGeo,
        topRailGeo,
        suiteGlassGeo,
        backdropGeo,
        postPositions,
        seatTransforms,
      };
    });
  }, []);

  return (
    <group>
      {palcoMeshes.map(
        ({
          palco,
          floorGeo,
          ceilingGeo,
          fasciaGeo,
          railGlassGeo,
          topRailGeo,
          suiteGlassGeo,
          backdropGeo,
          postPositions,
          seatTransforms,
        }) => {
          const isLevelFocused = mode === 'palco_select' && palco.level === activePalcoLevel;
          const isHovered = canPick && hoveredId === palco.id;
          const isSelected = selectedPalco?.id === palco.id && mode === 'palco_view';

          return (
            <group
              key={palco.id}
              onPointerMove={(e: ThreeEvent<PointerEvent>) => {
                if (!canPick) return;
                e.stopPropagation();
                setHoveredId(palco.id);
                document.body.style.cursor = palco.available ? 'pointer' : 'not-allowed';
                onHoverPalco(palco, e.clientX, e.clientY);
              }}
              onPointerOut={(e: ThreeEvent<PointerEvent>) => {
                if (!canPick) return;
                e.stopPropagation();
                setHoveredId(null);
                document.body.style.cursor = 'auto';
                onHoverPalco(null, 0, 0);
              }}
              onClick={(e: ThreeEvent<MouseEvent>) => {
                if (!canPick || !palco.available) return;
                e.stopPropagation();
                document.body.style.cursor = 'auto';
                onHoverPalco(null, 0, 0);
                onSelectPalco(palco);
              }}
            >
              <mesh geometry={floorGeo} receiveShadow>
                <meshStandardMaterial color="#cbd5e1" roughness={0.62} side={THREE.DoubleSide} />
              </mesh>
              <mesh geometry={ceilingGeo}>
                <meshStandardMaterial color="#f1f5f9" roughness={0.55} side={THREE.DoubleSide} />
              </mesh>

              {/* Gleaming white concrete parapet wall */}
              <mesh geometry={fasciaGeo} castShadow receiveShadow>
                <meshStandardMaterial
                  color={isHovered ? '#facc15' : '#f4f6f8'}
                  emissive={isHovered ? '#eab308' : isLevelFocused && palco.available ? '#38bdf8' : '#000000'}
                  emissiveIntensity={isHovered ? 0.5 : isLevelFocused ? 0.08 : 0}
                  roughness={0.35}
                  metalness={0.08}
                  side={THREE.DoubleSide}
                />
              </mesh>

              {/* Crystal-clear tempered glass balustrade */}
              <mesh geometry={railGlassGeo}>
                <meshPhysicalMaterial
                  color={isHovered ? '#fef08a' : '#e0f2fe'}
                  transparent
                  opacity={isHovered ? 0.65 : 0.28}
                  roughness={0.06}
                  metalness={0.18}
                  side={THREE.DoubleSide}
                />
              </mesh>

              {/* Satin-aluminum horizontal top rail */}
              <mesh geometry={topRailGeo}>
                <meshStandardMaterial
                  color={isHovered || isSelected ? '#facc15' : '#cbd5e1'}
                  metalness={0.85}
                  roughness={0.22}
                  side={THREE.DoubleSide}
                />
              </mesh>

              {/* Satin-aluminum square stanchion posts */}
              {postPositions.map((p, idx) => (
                <mesh key={`post-${idx}`} position={p}>
                  <boxGeometry args={[0.075, 0.72, 0.075]} />
                  <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
                </mesh>
              ))}

              {/* Curved dark reflective glass suite wall */}
              <mesh geometry={suiteGlassGeo}>
                <meshPhysicalMaterial
                  color="#0f172a"
                  transparent
                  opacity={0.58}
                  roughness={0.06}
                  metalness={0.28}
                  reflectivity={0.95}
                  side={THREE.DoubleSide}
                />
              </mesh>

              {/* Warm VIP interior lounge lighting backdrop */}
              <mesh geometry={backdropGeo}>
                <meshStandardMaterial
                  color={isHovered || isSelected ? '#fef08a' : '#1c1917'}
                  emissive={isHovered || isSelected ? '#facc15' : '#f59e0b'}
                  emissiveIntensity={
                    isHovered || isSelected
                      ? 0.9
                      : isLevelFocused
                        ? 0.34 + nightFactor * 0.5
                        : 0.16 + nightFactor * 0.48
                  }
                  roughness={0.45}
                  side={THREE.DoubleSide}
                />
              </mesh>

              {/* Sculpted ergonomic VIP leather chairs following the curve */}
              {seatTransforms.map((st, idx) => (
                <group key={idx} position={st.pos} rotation={[0, st.rotY, 0]} scale={[1.02, 1.02, 1.02]}>
                  <mesh geometry={shellGeo}>
                    <meshPhysicalMaterial color="#1f2937" roughness={0.32} clearcoat={0.25} />
                  </mesh>
                  <mesh geometry={frameGeo}>
                    <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.25} />
                  </mesh>
                </group>
              ))}
            </group>
          );
        }
      )}
    </group>
  );
};
