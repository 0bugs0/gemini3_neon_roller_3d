import React, { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Mesh, Vector3 } from 'three';
import { useGameStore } from '../store';
import { GAME_CONFIG } from '../constants';

interface PlayerProps {
  currentLane: number;
  isJumping: boolean;
  jumpStartTime: number;
  position: Vector3; // Passed from parent for collision logic
}

export const Player: React.FC<PlayerProps> = ({ currentLane, isJumping, jumpStartTime, position }) => {
  const meshRef = useRef<Mesh>(null);
  const currentColor = useGameStore((state) => state.currentColor);

  useFrame((state) => {
    if (!meshRef.current) return;

    // X Position (Lane changing smoothing)
    const targetX = currentLane * GAME_CONFIG.LANE_WIDTH;
    meshRef.current.position.x += (targetX - meshRef.current.position.x) * 0.2;

    // Y Position (Jumping physics - simple parabola)
    if (isJumping) {
      const timeElapsed = state.clock.getElapsedTime() - jumpStartTime;
      if (timeElapsed < GAME_CONFIG.JUMP_DURATION) {
        // Normalized time 0 -> 1
        const t = timeElapsed / GAME_CONFIG.JUMP_DURATION;
        // Parabola: 4 * h * t * (1 - t)
        meshRef.current.position.y = 0.5 + (4 * GAME_CONFIG.JUMP_HEIGHT * t * (1 - t));
      } else {
         meshRef.current.position.y = 0.5; // Ground level (radius)
      }
    } else {
      meshRef.current.position.y = 0.5;
    }

    // Rotation (Rolling effect)
    // Speed determines rotation speed. Speed is roughly Z units per second.
    // Circumference = 2 * PI * r. Rotations/sec = speed / C.
    // Rads/frame = speed * delta / r
    const speed = useGameStore.getState().speed;
    meshRef.current.rotation.x -= (speed * state.clock.getDelta()) / GAME_CONFIG.PLAYER_RADIUS;
    
    // Sync external position ref for collision detection
    position.set(
      meshRef.current.position.x,
      meshRef.current.position.y,
      0 // Player visual is static in Z, world moves
    );
  });

  return (
    <mesh ref={meshRef} castShadow receiveShadow position={[0, 0.5, 0]}>
      <sphereGeometry args={[GAME_CONFIG.PLAYER_RADIUS, 32, 32]} />
      <meshStandardMaterial 
        color={currentColor} 
        emissive={currentColor}
        emissiveIntensity={0.5}
        roughness={0.1}
        metalness={0.8}
      />
      <pointLight color={currentColor} intensity={2} distance={5} />
    </mesh>
  );
};