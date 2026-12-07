import React, { useMemo, useState } from 'react';
import { ThreeEvent } from '@react-three/fiber';
import { AppMode, PalcoData, PALCOS } from '../../data/stadiumData';
import { getPalcoTransform } from '../../utils/stadiumMath';

interface InteractivePalcosProps {
  mode: AppMode;
  activePalcoLevel: 1 | 2;
  selectedPalco: PalcoData | null;
  nightFactor: number;
  onHoverPalco: (palco: PalcoData | null, clientX: number, clientY: number) => void;
  onSelectPalco: (palco: PalcoData) => void;
}

export const InteractivePalcos: React.FC<InteractivePalcosProps> = ({
  mode,
  activePalcoLevel,
  selectedPalco,
  nightFactor,
  onHoverPalco,
  onSelectPalco,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const palcoItems = useMemo(
    () =>
      PALCOS.map((palco) => ({
        palco,
        ...getPalcoTransform(palco),
      })),
    []
  );

  const isSelecting = mode === 'palco_select';

  return (
    <group>
      {palcoItems.map(({ palco, center, width, rotationY }) => {
        const isLevelActive = isSelecting && palco.level === activePalcoLevel;
        const isHovered = isLevelActive && hoveredId === palco.id;
        const isSelected = selectedPalco?.id === palco.id && mode === 'palco_view';

        const glassColor = isHovered
          ? '#fde047'
          : isSelected
            ? '#facc15'
            : isLevelActive
              ? palco.available
                ? '#fbbf24'
                : '#475569'
              : '#1e293b';

        const emissiveCol =
          isHovered || isSelected
            ? '#facc15'
            : isLevelActive && palco.available
              ? '#f59e0b'
              : '#fde68a';

        const emissiveIntensity =
          isHovered || isSelected
            ? 1.15
            : isLevelActive && palco.available
              ? 0.55
              : 0.14 + nightFactor * 0.55;

        return (
          <group
            key={palco.id}
            position={[center[0], center[1] + 1.55, center[2]]}
            rotation={[0, rotationY, 0]}
          >
            {/* Dark VIP suite box interior */}
            <mesh
              onPointerMove={(e: ThreeEvent<PointerEvent>) => {
                if (!isLevelActive) return;
                e.stopPropagation();
                setHoveredId(palco.id);
                document.body.style.cursor = palco.available ? 'pointer' : 'not-allowed';
                onHoverPalco(palco, e.clientX, e.clientY);
              }}
              onPointerOut={(e: ThreeEvent<PointerEvent>) => {
                if (!isLevelActive) return;
                e.stopPropagation();
                setHoveredId(null);
                document.body.style.cursor = 'auto';
                onHoverPalco(null, 0, 0);
              }}
              onClick={(e: ThreeEvent<MouseEvent>) => {
                if (!isLevelActive || !palco.available) return;
                e.stopPropagation();
                document.body.style.cursor = 'auto';
                onHoverPalco(null, 0, 0);
                onSelectPalco(palco);
              }}
            >
              <boxGeometry args={[width - 0.18, 2.85, 2.4]} />
              <meshStandardMaterial
                color={glassColor}
                roughness={0.18}
                metalness={0.62}
                emissive={emissiveCol}
                emissiveIntensity={emissiveIntensity}
              />
            </mesh>

            {/* Glass front balcony balustrade */}
            <mesh position={[0, -0.85, 1.35]}>
              <boxGeometry args={[width - 0.14, 0.95, 0.08]} />
              <meshStandardMaterial
                color="#e2e8f0"
                transparent
                opacity={0.35}
                roughness={0.1}
                metalness={0.5}
              />
            </mesh>

            {/* Crimson vertical divider mullion */}
            <mesh position={[width / 2 - 0.06, 0, 1.15]}>
              <boxGeometry args={[0.14, 3.1, 0.45]} />
              <meshStandardMaterial color="#b91c1c" roughness={0.38} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};
