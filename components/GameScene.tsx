import React from 'react';
import { Canvas } from '@react-three/fiber';
import { Track } from './Track';
import { Environment, Stars, PerspectiveCamera } from '@react-three/drei';
import { useGameStore } from '../store';

export const GameScene: React.FC = () => {
  // Background logic removed, using static space background
  
  return (
    <Canvas shadows className="w-full h-full block">
      {/* 
         Camera Adjustment:
         Position: Raised Y to 5.0 and moved Z to 9.0.
         Rotation: Tilted slightly down (-0.2 rad X) to look over walls while staying behind player.
      */}
      <PerspectiveCamera makeDefault position={[0, 5, 9]} fov={60} rotation={[-0.2, 0, 0]} />
      
      {/* Deep Space Background */}
      <color attach="background" args={['#000000']} />
      <fog attach="fog" args={['#000000', 30, 120]} />
      
      <ambientLight intensity={0.4} />
      <directionalLight 
        position={[0, 20, 5]} 
        intensity={0.8} 
        castShadow 
        shadow-mapSize={[1024, 1024]}
      />
      
      <Stars radius={100} depth={50} count={7000} factor={4} saturation={0} fade speed={1} />
      
      <Track />
      
      <Environment preset="city" />
    </Canvas>
  );
};