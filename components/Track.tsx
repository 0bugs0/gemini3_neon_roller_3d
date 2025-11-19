import React, { useRef, useState, useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3, Group, MathUtils } from 'three';
import { Text } from '@react-three/drei';
import { useGameStore } from '../store';
import { Player } from './Player';
import { GAME_CONFIG, OBSTACLE_COLORS, STAGE_COLORS, BULLET_COLORS } from '../constants';
import { ObstacleType, TrackObject } from '../types';

// Helper to generate random unique ID
const uuid = () => Math.random().toString(36).substring(2, 9);

export const Track: React.FC = () => {
  const { isPlaying, isGameOver, isPaused, distance, stage, lanes, speed, isHardMode, currentColor } = useGameStore();
  const endGame = useGameStore((state) => state.endGame);
  const addCoins = useGameStore((state) => state.addCoins);
  const updateGameLoop = useGameStore((state) => state.updateGameLoop);
  const togglePause = useGameStore((state) => state.togglePause);

  // State for Player Inputs
  const [currentLane, setCurrentLane] = useState(0); // 0 is center. Range depends on lanes count
  const [isJumping, setIsJumping] = useState(false);
  const [jumpStartTime, setJumpStartTime] = useState(0);
  const { clock } = useThree();

  // Objects management
  const [trackObjects, setTrackObjects] = useState<TrackObject[]>([]);
  const lastSpawnZ = useRef(0);
  const playerPosition = useRef(new Vector3(0, 0.5, 0)); // Mutable ref for collision
  
  // Determine lane bounds based on lane count
  const minLane = -Math.floor(lanes / 2);
  const maxLane = minLane + lanes - 1;

  // Reset spawn tracker when game restarts (distance 0)
  useEffect(() => {
    if (distance === 0) {
      lastSpawnZ.current = -50; // allow immediate spawning
      setTrackObjects([]);
    }
  }, [distance]);

  // Input Handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isPlaying || isGameOver) return;
      
      if (e.key === 'Escape') {
          togglePause();
          return;
      }
      
      if (isPaused) return;

      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
        setCurrentLane((prev) => Math.max(prev - 1, minLane));
      } else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
        setCurrentLane((prev) => Math.min(prev + 1, maxLane));
      } else if ((e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp' || e.key === ' ') && !isJumping) {
        setIsJumping(true);
        setJumpStartTime(clock.getElapsedTime());
        // Auto-reset jump state after duration
        setTimeout(() => setIsJumping(false), GAME_CONFIG.JUMP_DURATION * 1000);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, isGameOver, isPaused, isJumping, clock, minLane, maxLane, togglePause]); 

  // Game Loop
  useFrame((state, delta) => {
    if (!isPlaying || isGameOver || isPaused) return;

    updateGameLoop(delta);

    // --- Spawning Logic ---
    const SPAWN_AHEAD = 120; // Spawn slightly further ahead
    const SPAWN_INTERVAL = Math.max(15, 40 - (speed / 2)); 

    if (distance + SPAWN_AHEAD > lastSpawnZ.current + SPAWN_INTERVAL) {
      spawnRow(distance + SPAWN_AHEAD);
      lastSpawnZ.current = distance + SPAWN_AHEAD;
    }

    // --- Update Objects (Move & Collision) ---
    setTrackObjects((prevObjects) => {
      const nextObjects: TrackObject[] = [];
      
      for (const obj of prevObjects) {
        // Move Bullets towards player
        if (obj.type === ObstacleType.BULLET && obj.active) {
            // Speed towards player (relative to track)
            // Use a fixed speed for the projectile itself
            obj.z -= 35 * delta; 
        }

        const renderZ = -(obj.z - distance);
        
        // Cleanup if behind camera
        if (renderZ > 15) continue; 

        // --- Collision Detection ---
        const pX = playerPosition.current.x;
        const pY = playerPosition.current.y;
        const pZ = 0;
        
        const oX = obj.lane * GAME_CONFIG.LANE_WIDTH;
        
        // Hitboxes
        const dx = Math.abs(pX - oX);
        const distToObjCenter = Math.abs(pZ - renderZ); 
        
        // Adjust Z-hitbox based on object type
        // Walls are thin (0.5), Bullets are length 1.5 -> radius ~0.75.
        // Tweak bullet radius to 0.7 for tighter feel.
        const hitZRadius = obj.type === ObstacleType.BULLET ? 0.7 : 0.6;

        let collided = false;
        
        if (obj.active) {
          // Lane Check & Z-Distance Check
          if (dx < (GAME_CONFIG.LANE_WIDTH * 0.4) && distToObjCenter < hitZRadius) {
             if (obj.type === ObstacleType.COIN) {
                 addCoins(1 * stage);
                 obj.active = false;
             } else if (obj.type === ObstacleType.LOW_BARRIER) {
                 if (pY < 1.5) collided = true;
             } else if (obj.type === ObstacleType.HIGH_WALL) {
                 collided = true;
             } else if (obj.type === ObstacleType.BULLET) {
                 // Bullet Collision Logic
                 // Check Height: Can jump over bullets
                 if (pY < 1.5) {
                     // Player is low (on ground or starting jump)
                     if (obj.color === currentColor) {
                         // Matching color AND touching -> Collect
                         addCoins(10);
                         obj.active = false;
                     } else {
                         // Bad color -> Crash
                         collided = true;
                     }
                 } 
                 // If pY >= 1.5, player jumps over safely (no collect, no crash)
             }
          }
        }

        if (collided && obj.active) {
            endGame();
        }

        nextObjects.push(obj);
      }
      return nextObjects;
    });
  });

  const spawnRow = (zPos: number) => {
     const newObjects: TrackObject[] = [];
     
     const availableLanes = [];
     for(let i=minLane; i<=maxLane; i++) availableLanes.push(i);
     
     const occupiedLanes = new Set<number>();

     // --- Hard Mode: Bullet Spawning ---
     if (isHardMode) {
         // 40% chance to spawn a bullet
         if (Math.random() > 0.6) { 
             const lane = availableLanes[Math.floor(Math.random() * availableLanes.length)];
             const color = BULLET_COLORS[Math.floor(Math.random() * BULLET_COLORS.length)];
             
             newObjects.push({
                 id: uuid(),
                 type: ObstacleType.BULLET,
                 lane: lane,
                 z: zPos,
                 active: true,
                 color: color
             });
             occupiedLanes.add(lane);
         }
     }

     // --- Normal Obstacles (Walls) ---
     // Ensure obstacles spawn even if Hard Mode is on. 
     const maxObstacles = Math.max(1, lanes - 1); 
     const numObstacles = Math.floor(Math.random() * maxObstacles) + 1; // Guaranteed at least 1

     for (let i=0; i<numObstacles; i++) {
         const freeLanes = availableLanes.filter(l => !occupiedLanes.has(l));
         
         // Always keep one path open
         if (freeLanes.length <= 1) break;
         if (occupiedLanes.size >= lanes - 1) break;

         const lane = freeLanes[Math.floor(Math.random() * freeLanes.length)];
         
         const r = Math.random();
         let type = ObstacleType.LOW_BARRIER;
         if (r > 0.5) type = ObstacleType.HIGH_WALL;
         
         newObjects.push({
             id: uuid(),
             type: type,
             lane: lane,
             z: zPos,
             active: true
         });
         occupiedLanes.add(lane);
     }

     // --- Coins ---
     for (const lane of availableLanes) {
         if (!occupiedLanes.has(lane)) {
             // 50% chance for coin
             if (Math.random() > 0.5) {
                 newObjects.push({
                     id: uuid(),
                     type: ObstacleType.COIN,
                     lane: lane,
                     z: zPos,
                     active: true
                 });
             }
         }
     }
     
     setTrackObjects(prev => [...prev, ...newObjects]);
  };

  const laneDividers = useMemo(() => {
      const dividers = [];
      for(let i = minLane; i < maxLane; i++) {
          dividers.push(i + 0.5);
      }
      return dividers;
  }, [minLane, maxLane]);

  return (
    <group>
      <Player 
        currentLane={currentLane} 
        isJumping={isJumping} 
        jumpStartTime={jumpStartTime}
        position={playerPosition.current}
      />

      {/* Ground Plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]} receiveShadow>
        <planeGeometry args={[1000, 1000]} />
        <meshStandardMaterial color="#050505" roughness={0.8} />
      </mesh>
      
      {/* Moving Floor Lines (Visual speed reference) */}
      {Array.from({ length: 20 }).map((_, i) => {
          const spacing = 20;
          const offset = distance % spacing; 
          // Move towards camera (increase Z)
          const z = -300 + (i * spacing) + offset;

          return (
            <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, z]}>
                {/* Adjust width dynamically to cover all current lanes + margins */}
                <planeGeometry args={[lanes * GAME_CONFIG.LANE_WIDTH + 2, 0.2]} />
                <meshBasicMaterial color={currentColor} opacity={0.4} transparent />
            </mesh>
          )
      })}

      {/* Lane Separators */}
      {laneDividers.map((xIndex) => (
          <group key={`divider-${xIndex}`} position={[xIndex * GAME_CONFIG.LANE_WIDTH, 0.03, 0]}>
             {Array.from({ length: 30 }).map((_, i) => {
                 const spacing = 10;
                 const offset = distance % spacing;
                 const z = -200 + (i * spacing) + offset;
                 return (
                    <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, z]}>
                        <planeGeometry args={[0.05, 4]} />
                        <meshBasicMaterial color="white" opacity={0.15} transparent />
                    </mesh>
                 );
             })}
          </group>
      ))}

      {/* Render Objects */}
      {trackObjects.map(obj => {
        const renderZ = -(obj.z - distance);
        if (renderZ < -200) return null; 
        const x = obj.lane * GAME_CONFIG.LANE_WIDTH;
        if (!obj.active && obj.type !== ObstacleType.COIN) return null; 

        return (
          <group key={obj.id} position={[x, 0, renderZ]}>
            {obj.type === ObstacleType.LOW_BARRIER && (
              <mesh position={[0, 0.5, 0]} castShadow>
                <boxGeometry args={[GAME_CONFIG.LANE_WIDTH * 0.8, 1, 0.5]} />
                <meshStandardMaterial color={OBSTACLE_COLORS.LOW} />
              </mesh>
            )}
            {obj.type === ObstacleType.HIGH_WALL && (
              <mesh position={[0, 1.5, 0]} castShadow>
                <boxGeometry args={[GAME_CONFIG.LANE_WIDTH * 0.8, 3, 0.5]} />
                <meshStandardMaterial color={OBSTACLE_COLORS.HIGH} />
              </mesh>
            )}
            {obj.type === ObstacleType.COIN && obj.active && (
              <CoinMesh color={OBSTACLE_COLORS.COIN} />
            )}
            {obj.type === ObstacleType.BULLET && (
               <group position={[0, 1, 0]}>
                   {/* 1. The Bullet Body */}
                   <mesh rotation={[Math.PI/2, 0, 0]}>
                       <cylinderGeometry args={[0.15, 0.15, 1.5, 8]} />
                       <meshBasicMaterial color={obj.color} toneMapped={false} />
                   </mesh>
                   
                   {/* 2. Visibility Beacon (Tall thin transparent beam) */}
                   {/* Allows player to see it behind tall walls */}
                   <mesh position={[0, 2.5, 0]}>
                       <cylinderGeometry args={[0.03, 0.03, 6, 8]} />
                       <meshBasicMaterial color={obj.color} transparent opacity={0.3} toneMapped={false} />
                   </mesh>

                   {/* 3. Enhanced Light */}
                   <pointLight color={obj.color} distance={10} intensity={6} decay={2} />
               </group>
            )}
          </group>
        );
      })}
    </group>
  );
};

const CoinMesh: React.FC<{color: string}> = ({ color }) => {
    const ref = useRef<Group>(null);
    useFrame((state) => {
        if (ref.current) {
            ref.current.rotation.y += 0.05;
            ref.current.position.y = 1 + Math.sin(state.clock.getElapsedTime() * 5) * 0.2;
        }
    });
    return (
        <group ref={ref}>
            <mesh rotation={[Math.PI/2, 0, 0]}>
                <cylinderGeometry args={[0.4, 0.4, 0.08, 16]} />
                <meshStandardMaterial color={color} metalness={1} roughness={0.2} />
            </mesh>
             <Text position={[0, 0, 0.06]} rotation={[0, Math.PI, 0]} fontSize={0.5} color="white" anchorX="center" anchorY="middle">$</Text>
        </group>
    )
}