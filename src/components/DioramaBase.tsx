import React from 'react';
import { Text } from '@react-three/drei';

interface DioramaBaseProps {
  width?: number;
  depth?: number;
  height?: number;
  surfaceColor?: string;
  trimColor?: string;
  plaque?: string;
}

/**
 * Museum-grade physical diorama plinth so every scene feels like a grounded
 * documentary tabletop miniature rather than floating abstract objects.
 */
export const DioramaBase: React.FC<DioramaBaseProps> = ({
  width = 7.2,
  depth = 5.4,
  height = 0.32,
  surfaceColor = '#20242c',
  trimColor = '#3a3228',
  plaque,
}) => {
  return (
    <group position={[0, -height / 2, 0]}>
      {/* Main solid slab */}
      <mesh receiveShadow castShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color={surfaceColor} roughness={0.78} metalness={0.12} />
      </mesh>
      {/* Subtle architectural brass/wood bevel frame */}
      <mesh position={[0, -height / 2 - 0.05, 0]} receiveShadow>
        <boxGeometry args={[width + 0.18, 0.1, depth + 0.18]} />
        <meshStandardMaterial color={trimColor} roughness={0.55} metalness={0.35} />
      </mesh>
      {plaque && (
        <group position={[0, 0, depth / 2 + 0.015]}>
          <mesh>
            <boxGeometry args={[2.6, 0.16, 0.02]} />
            <meshStandardMaterial color="#8c6d46" roughness={0.35} metalness={0.75} />
          </mesh>
          <Text
            position={[0, 0, 0.015]}
            fontSize={0.075}
            color="#111318"
            anchorX="center"
            anchorY="middle"
          >
            {plaque}
          </Text>
        </group>
      )}
    </group>
  );
};
