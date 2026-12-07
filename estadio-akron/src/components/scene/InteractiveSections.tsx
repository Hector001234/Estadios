import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ThreeEvent } from '@react-three/fiber';
import { AppMode, SectionData, SECTIONS, STADIUM_DIMS } from '../../data/stadiumData';
import { createTierWedgeGeometry } from '../../utils/stadiumMath';
import { createSteppedConcreteTexture } from '../../utils/proceduralTextures';

interface InteractiveSectionsProps {
  mode: AppMode;
  hoveredSectionId: string | null;
  selectedSection: SectionData | null;
  onHoverSection: (section: SectionData | null, clientX: number, clientY: number) => void;
  onSelectSection: (section: SectionData) => void;
}

export const InteractiveSections: React.FC<InteractiveSectionsProps> = ({
  mode,
  hoveredSectionId,
  onHoverSection,
  onSelectSection,
}) => {
  const lowerConcreteTex = useMemo(() => createSteppedConcreteTexture(18), []);
  const upperConcreteTex = useMemo(() => createSteppedConcreteTexture(14), []);

  const sectionGeometries = useMemo(() => {
    return SECTIONS.map((sec) => {
      const isLower = sec.tier === 'lower';
      const geo = createTierWedgeGeometry(
        sec.angleStart,
        sec.angleEnd,
        isLower ? STADIUM_DIMS.lowerStartOffset : STADIUM_DIMS.upperStartOffset,
        isLower
          ? STADIUM_DIMS.lowerStartOffset + STADIUM_DIMS.lowerDepth
          : STADIUM_DIMS.upperStartOffset + STADIUM_DIMS.upperDepth,
        isLower ? STADIUM_DIMS.lowerBaseY : STADIUM_DIMS.upperBaseY,
        isLower ? STADIUM_DIMS.lowerTopY : STADIUM_DIMS.upperTopY,
        14,
        14
      );
      return { sec, geo };
    });
  }, []);

  const canPickSection = mode === 'overview';

  return (
    <group>
      {sectionGeometries.map(({ sec, geo }) => {
        const isHovered = canPickSection && hoveredSectionId === sec.id;

        return (
          <mesh
            key={sec.id}
            geometry={geo}
            receiveShadow
            castShadow
            onPointerMove={(e: ThreeEvent<PointerEvent>) => {
              if (!canPickSection) return;
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              onHoverSection(sec, e.clientX, e.clientY);
            }}
            onPointerOut={(e: ThreeEvent<PointerEvent>) => {
              if (!canPickSection) return;
              e.stopPropagation();
              document.body.style.cursor = 'auto';
              onHoverSection(null, 0, 0);
            }}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              if (!canPickSection) return;
              e.stopPropagation();
              document.body.style.cursor = 'auto';
              onHoverSection(null, 0, 0);
              onSelectSection(sec);
            }}
          >
            <meshStandardMaterial
              map={sec.tier === 'lower' ? lowerConcreteTex : upperConcreteTex}
              color={isHovered ? '#fde047' : '#8b949e'}
              emissive={isHovered ? '#eab308' : '#000000'}
              emissiveIntensity={isHovered ? 0.35 : 0}
              roughness={0.88}
              side={THREE.DoubleSide}
            />
          </mesh>
        );
      })}
    </group>
  );
};
