import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ThreeEvent } from '@react-three/fiber';
import { AppMode, SectionData, SECTIONS } from '../../data/stadiumData';
import { getTierProfile, standToWorld } from '../../utils/stadiumMath';

interface InteractiveSectionsProps {
  mode: AppMode;
  hoveredSectionId: string | null;
  selectedSection: SectionData | null;
  onHoverSection: (section: SectionData | null, clientX: number, clientY: number) => void;
  onSelectSection: (section: SectionData) => void;
}

function buildSectionQuadGeometry(section: SectionData): THREE.BufferGeometry {
  const profile = getTierProfile(section.side, section.tier);
  const p0 = standToWorld(section.side, section.spanStart, profile.startD, profile.baseY + 0.65);
  const p1 = standToWorld(section.side, section.spanEnd, profile.startD, profile.baseY + 0.65);
  const p2 = standToWorld(section.side, section.spanEnd, profile.startD + profile.depth, profile.topY + 0.65);
  const p3 = standToWorld(section.side, section.spanStart, profile.startD + profile.depth, profile.topY + 0.65);

  const positions = new Float32Array([
    ...p0, ...p1, ...p2,
    ...p0, ...p2, ...p3,
  ]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

export const InteractiveSections: React.FC<InteractiveSectionsProps> = ({
  mode,
  hoveredSectionId,
  selectedSection,
  onHoverSection,
  onSelectSection,
}) => {
  const sectionMeshes = useMemo(
    () => SECTIONS.map((sec) => ({ section: sec, geometry: buildSectionQuadGeometry(sec) })),
    []
  );

  const canInteract = mode === 'overview';

  return (
    <group>
      {sectionMeshes.map(({ section, geometry }) => {
        const isHovered = canInteract && hoveredSectionId === section.id;
        const isSelected = selectedSection?.id === section.id && mode === 'section';

        return (
          <mesh
            key={section.id}
            geometry={geometry}
            onPointerMove={(e: ThreeEvent<PointerEvent>) => {
              if (!canInteract) return;
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              onHoverSection(section, e.clientX, e.clientY);
            }}
            onPointerOut={(e: ThreeEvent<PointerEvent>) => {
              if (!canInteract) return;
              e.stopPropagation();
              document.body.style.cursor = 'auto';
              onHoverSection(null, 0, 0);
            }}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              if (!canInteract) return;
              e.stopPropagation();
              document.body.style.cursor = 'auto';
              onSelectSection(section);
            }}
          >
            <meshBasicMaterial
              color={isHovered ? '#facc15' : '#ffffff'}
              transparent
              opacity={isHovered ? 0.28 : isSelected ? 0.08 : 0.0}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        );
      })}
    </group>
  );
};
