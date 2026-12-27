import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { CameraPreset, StudioThemeId } from '../types';
import { samplePoseTrack } from './poseTracks';

interface InstructorSceneProps {
  poseKey: string;
  playing: boolean;
  speed: number; // 0.25 | 0.5 | 0.75 | 1
  loop: boolean;
  mirrorMode: boolean;
  cameraPreset: CameraPreset;
  studioTheme: StudioThemeId;
  showOverlays: boolean;
  progressRef: React.MutableRefObject<number>;
  stepLoopRange: [number, number] | null;
  onProgressTick?: (progress: number, leftWeight: number, breath: 'inhale' | 'exhale' | 'hold') => void;
}

const STUDIO_THEMES: Record<
  StudioThemeId,
  {
    bg: string;
    fog: string;
    floorPrimary: string;
    floorAccent: string;
    keyLight: string;
    rimLight: string;
    ambientIntensity: number;
  }
> = {
  jade_courtyard: {
    bg: '#EFECE2',
    fog: '#EFECE2',
    floorPrimary: '#E3DDD0',
    floorAccent: '#2D6A4F',
    keyLight: '#FFF6E5',
    rimLight: '#95D5B2',
    ambientIntensity: 0.78,
  },
  golden_dusk: {
    bg: '#2A231B',
    fog: '#2A231B',
    floorPrimary: '#362D23',
    floorAccent: '#C6A15B',
    keyLight: '#FFD699',
    rimLight: '#E9B96E',
    ambientIntensity: 0.62,
  },
  midnight_bamboo: {
    bg: '#101815',
    fog: '#101815',
    floorPrimary: '#17231E',
    floorAccent: '#C6A15B',
    keyLight: '#D8F3DC',
    rimLight: '#C6A15B',
    ambientIntensity: 0.55,
  },
};

function CameraRig({ preset }: { preset: CameraPreset }) {
  const { camera } = useThree();
  const targetPos = useRef(new THREE.Vector3(0, 1.45, 3.2));
  const transitioning = useRef(false);

  useEffect(() => {
    const map: Record<CameraPreset, [number, number, number]> = {
      front: [0, 1.42, 3.25],
      side_left: [-3.1, 1.42, 0.3],
      side_right: [3.1, 1.42, 0.3],
      rear: [0, 1.5, -3.2],
      orbit: [1.9, 1.65, 2.75],
    };
    const coords = map[preset];
    targetPos.current.set(coords[0], coords[1], coords[2]);
    transitioning.current = true;
  }, [preset]);

  useFrame((_, delta) => {
    if (!transitioning.current) return;
    camera.position.lerp(targetPos.current, Math.min(1, delta * 5.2));
    if (camera.position.distanceTo(targetPos.current) < 0.03) {
      transitioning.current = false;
    }
  });

  return (
    <OrbitControls
      target={[0, 0.98, 0]}
      enablePan={false}
      minDistance={1.9}
      maxDistance={5.4}
      minPolarAngle={0.3}
      maxPolarAngle={Math.PI / 2 - 0.06}
      enableDamping
      dampingFactor={0.08}
      onStart={() => {
        transitioning.current = false;
      }}
    />
  );
}

/**
 * Articulated hierarchical 3D Tai Chi Master skeletal rig.
 * Uses nested THREE.Group / bone transforms driven smoothly by biomechanical keyframe tracks,
 * paired with real-time 3D weight-transfer rings, Dantian breath halo, and movement flow arrows.
 */
function RiggedTaiChiMaster({
  poseKey,
  playing,
  speed,
  loop,
  mirrorMode,
  showOverlays,
  progressRef,
  stepLoopRange,
  onProgressTick,
}: Omit<InstructorSceneProps, 'cameraPreset' | 'studioTheme'>) {
  const rootRef = useRef<THREE.Group>(null);
  const pelvisRef = useRef<THREE.Group>(null);
  const spineRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const lShoulderRef = useRef<THREE.Group>(null);
  const lElbowRef = useRef<THREE.Group>(null);
  const rShoulderRef = useRef<THREE.Group>(null);
  const rElbowRef = useRef<THREE.Group>(null);
  const lHipRef = useRef<THREE.Group>(null);
  const lKneeRef = useRef<THREE.Group>(null);
  const rHipRef = useRef<THREE.Group>(null);
  const rKneeRef = useRef<THREE.Group>(null);

  const lFootRingRef = useRef<THREE.Mesh>(null);
  const rFootRingRef = useRef<THREE.Mesh>(null);
  const breathHaloRef = useRef<THREE.Mesh>(null);
  const flowArrowRef = useRef<THREE.Group>(null);

  const lastEmitRef = useRef(0);

  // Materials — crafted with Warm Ivory tunic, Jade Green sash, Muted Gold buttons, Forest Charcoal trousers
  const materials = useMemo(() => {
    return {
      tunic: new THREE.MeshStandardMaterial({ color: '#F4F0E4', roughness: 0.65, metalness: 0.04 }),
      tunicTrim: new THREE.MeshStandardMaterial({ color: '#2D6A4F', roughness: 0.55, metalness: 0.1 }),
      gold: new THREE.MeshStandardMaterial({ color: '#C6A15B', roughness: 0.32, metalness: 0.62 }),
      trousers: new THREE.MeshStandardMaterial({ color: '#1E2D26', roughness: 0.72, metalness: 0.04 }),
      shoes: new THREE.MeshStandardMaterial({ color: '#141B18', roughness: 0.8 }),
      skin: new THREE.MeshStandardMaterial({ color: '#DFB695', roughness: 0.58, metalness: 0.02 }),
      hair: new THREE.MeshStandardMaterial({ color: '#222423', roughness: 0.75 }),
      weightJade: new THREE.MeshBasicMaterial({ color: '#40916C', transparent: true, opacity: 0.65, side: THREE.DoubleSide }),
      weightGold: new THREE.MeshBasicMaterial({ color: '#C6A15B', transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
      breathMat: new THREE.MeshBasicMaterial({ color: '#40916C', transparent: true, opacity: 0.38, side: THREE.DoubleSide }),
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  useFrame((state, delta) => {
    const cycleDurationSeconds = 11.5;
    if (playing) {
      let next = progressRef.current + (delta * speed) / cycleDurationSeconds;
      if (stepLoopRange) {
        const [start, end] = stepLoopRange;
        if (next < start || next >= end) {
          next = loop ? start : end;
        }
      } else if (next >= 1) {
        next = loop ? next % 1 : 0.999;
      }
      progressRef.current = next;
    }

    const p = samplePoseTrack(poseKey, progressRef.current);
    const breathPulse = Math.sin(state.clock.elapsedTime * 1.4) * 0.012;

    if (rootRef.current) {
      rootRef.current.scale.set(mirrorMode ? -1 : 1, 1, 1);
    }

    if (pelvisRef.current) {
      pelvisRef.current.position.set(p.pelvisPos[0], 0.96 + p.pelvisPos[1], p.pelvisPos[2]);
      pelvisRef.current.rotation.set(0, p.pelvisYaw, 0);
    }
    if (spineRef.current) {
      spineRef.current.rotation.set(p.spinePitch + breathPulse, p.spineYaw, 0);
    }
    if (headRef.current) {
      headRef.current.rotation.set(p.headPitch, p.headYaw, 0);
    }

    if (lShoulderRef.current) {
      lShoulderRef.current.rotation.set(-p.lShoulder[0], p.lShoulder[2], p.lShoulder[1]);
    }
    if (lElbowRef.current) {
      lElbowRef.current.rotation.set(-p.lElbow, 0, 0);
    }
    if (rShoulderRef.current) {
      rShoulderRef.current.rotation.set(-p.rShoulder[0], p.rShoulder[2], p.rShoulder[1]);
    }
    if (rElbowRef.current) {
      rElbowRef.current.rotation.set(-p.rElbow, 0, 0);
    }

    if (lHipRef.current) {
      lHipRef.current.rotation.set(p.lHip[0], p.lHip[2], p.lHip[1]);
    }
    if (lKneeRef.current) {
      lKneeRef.current.rotation.set(p.lKnee, 0, 0);
    }
    if (rHipRef.current) {
      rHipRef.current.rotation.set(p.rHip[0], p.rHip[2], p.rHip[1]);
    }
    if (rKneeRef.current) {
      rKneeRef.current.rotation.set(p.rKnee, 0, 0);
    }

    // Weight transfer rings on floor
    if (lFootRingRef.current && rFootRingRef.current) {
      const lw = p.leftWeight;
      const rw = 1 - p.leftWeight;
      lFootRingRef.current.scale.setScalar(0.65 + lw * 0.95);
      rFootRingRef.current.scale.setScalar(0.65 + rw * 0.95);
      (lFootRingRef.current.material as THREE.MeshBasicMaterial).opacity = 0.18 + lw * 0.65;
      (rFootRingRef.current.material as THREE.MeshBasicMaterial).opacity = 0.18 + rw * 0.65;
    }

    // Dantian breathing synchronization halo
    if (breathHaloRef.current) {
      const breathScale = p.breath === 'inhale' ? 1.25 : p.breath === 'exhale' ? 0.78 : 0.95;
      breathHaloRef.current.scale.lerp(new THREE.Vector3(breathScale, breathScale, breathScale), Math.min(1, delta * 3));
      const mat = breathHaloRef.current.material as THREE.MeshBasicMaterial;
      mat.color.set(p.breath === 'inhale' ? '#40916C' : p.breath === 'exhale' ? '#C6A15B' : '#95D5B2');
    }

    // 3D Movement direction flow arrow
    if (flowArrowRef.current) {
      const dir = new THREE.Vector3(p.flowDir[0], p.flowDir[1], p.flowDir[2]);
      if (dir.lengthSq() > 0.001) {
        dir.normalize();
        const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        flowArrowRef.current.quaternion.slerp(quat, Math.min(1, delta * 6));
      }
      const glide = Math.sin(state.clock.elapsedTime * 2.4) * 0.06;
      flowArrowRef.current.position.set(p.pelvisPos[0], 1.24 + glide, p.pelvisPos[2] + 0.42);
    }

    if (onProgressTick && state.clock.elapsedTime - lastEmitRef.current > 0.08) {
      lastEmitRef.current = state.clock.elapsedTime;
      onProgressTick(progressRef.current, p.leftWeight, p.breath);
    }
  });

  return (
    <group ref={rootRef}>
      {/* Pelvis / Root Bone */}
      <group ref={pelvisRef} position={[0, 0.96, 0]}>
        {/* Hip & Jade Sash */}
        <mesh material={materials.trousers} castShadow>
          <cylinderGeometry args={[0.15, 0.155, 0.16, 20]} />
        </mesh>
        <mesh position={[0, 0.06, 0]} material={materials.tunicTrim} castShadow>
          <cylinderGeometry args={[0.16, 0.16, 0.055, 24]} />
        </mesh>
        {/* Hanging silk sash tie */}
        <mesh position={[0.1, -0.08, 0.12]} rotation={[0.15, 0, -0.1]} material={materials.gold} castShadow>
          <boxGeometry args={[0.035, 0.22, 0.015]} />
        </mesh>

        {/* Dantian Breathing Halo */}
        {showOverlays && (
          <mesh ref={breathHaloRef} position={[0, 0.04, 0.18]} material={materials.breathMat}>
            <ringGeometry args={[0.11, 0.145, 32]} />
          </mesh>
        )}

        {/* Spine & Upper Torso Bone */}
        <group ref={spineRef} position={[0, 0.09, 0]}>
          {/* Traditional Ivory Silk Tai Chi Tunic */}
          <mesh position={[0, 0.22, 0]} material={materials.tunic} castShadow>
            <cylinderGeometry args={[0.175, 0.152, 0.44, 24]} />
          </mesh>
          {/* Tunic Lower Skirt Flap */}
          <mesh position={[0, -0.02, 0]} material={materials.tunic} castShadow>
            <cylinderGeometry args={[0.156, 0.178, 0.16, 24]} />
          </mesh>
          {/* Mandarin Collar & Gold Frog Buttons */}
          <mesh position={[0, 0.45, 0]} material={materials.tunicTrim} castShadow>
            <cylinderGeometry args={[0.072, 0.085, 0.055, 20]} />
          </mesh>
          {[0.37, 0.29, 0.21, 0.13].map((y, idx) => (
            <mesh key={idx} position={[0, y, 0.165]} material={materials.gold}>
              <boxGeometry args={[0.055, 0.012, 0.012]} />
            </mesh>
          ))}

          {/* Neck & Head Bone */}
          <group ref={headRef} position={[0, 0.48, 0]}>
            <mesh position={[0, 0.04, 0]} material={materials.skin} castShadow>
              <cylinderGeometry args={[0.046, 0.052, 0.08, 16]} />
            </mesh>
            <mesh position={[0, 0.16, 0]} material={materials.skin} castShadow>
              <sphereGeometry args={[0.11, 24, 24]} />
            </mesh>
            {/* Sculpted serene hair & topknot */}
            <mesh position={[0, 0.2, -0.015]} material={materials.hair} castShadow>
              <sphereGeometry args={[0.112, 20, 20, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            </mesh>
            <mesh position={[0, 0.28, -0.04]} material={materials.hair} castShadow>
              <sphereGeometry args={[0.042, 16, 16]} />
            </mesh>
            <mesh position={[0, 0.275, -0.04]} material={materials.gold}>
              <torusGeometry args={[0.044, 0.008, 10, 20]} />
            </mesh>
          </group>

          {/* Left Arm Skeletal Chain (Clavicle -> UpperArm -> Elbow -> Forearm -> Hand) */}
          <group ref={lShoulderRef} position={[0.21, 0.39, 0]}>
            <mesh material={materials.tunic} castShadow>
              <sphereGeometry args={[0.068, 16, 16]} />
            </mesh>
            <mesh position={[0, -0.14, 0]} material={materials.tunic} castShadow>
              <cylinderGeometry args={[0.058, 0.05, 0.28, 16]} />
            </mesh>
            <group ref={lElbowRef} position={[0, -0.28, 0]}>
              <mesh material={materials.tunic} castShadow>
                <sphereGeometry args={[0.05, 14, 14]} />
              </mesh>
              <mesh position={[0, -0.13, 0]} material={materials.tunic} castShadow>
                <cylinderGeometry args={[0.048, 0.042, 0.26, 16]} />
              </mesh>
              {/* Jade Sleeve Cuff */}
              <mesh position={[0, -0.25, 0]} material={materials.tunicTrim}>
                <cylinderGeometry args={[0.046, 0.046, 0.032, 16]} />
              </mesh>
              {/* Expressive Tai Chi Palm */}
              <mesh position={[0, -0.31, 0.01]} material={materials.skin} castShadow>
                <boxGeometry args={[0.045, 0.1, 0.024]} />
              </mesh>
            </group>
          </group>

          {/* Right Arm Skeletal Chain */}
          <group ref={rShoulderRef} position={[-0.21, 0.39, 0]}>
            <mesh material={materials.tunic} castShadow>
              <sphereGeometry args={[0.068, 16, 16]} />
            </mesh>
            <mesh position={[0, -0.14, 0]} material={materials.tunic} castShadow>
              <cylinderGeometry args={[0.058, 0.05, 0.28, 16]} />
            </mesh>
            <group ref={rElbowRef} position={[0, -0.28, 0]}>
              <mesh material={materials.tunic} castShadow>
                <sphereGeometry args={[0.05, 14, 14]} />
              </mesh>
              <mesh position={[0, -0.13, 0]} material={materials.tunic} castShadow>
                <cylinderGeometry args={[0.048, 0.042, 0.26, 16]} />
              </mesh>
              <mesh position={[0, -0.25, 0]} material={materials.tunicTrim}>
                <cylinderGeometry args={[0.046, 0.046, 0.032, 16]} />
              </mesh>
              <mesh position={[0, -0.31, 0.01]} material={materials.skin} castShadow>
                <boxGeometry args={[0.045, 0.1, 0.024]} />
              </mesh>
            </group>
          </group>
        </group>

        {/* Left Leg Skeletal Chain (Hip -> Thigh -> Knee -> Shin -> Foot) */}
        <group ref={lHipRef} position={[0.105, -0.06, 0]}>
          <mesh material={materials.trousers} castShadow>
            <sphereGeometry args={[0.078, 16, 16]} />
          </mesh>
          <mesh position={[0, -0.21, 0]} material={materials.trousers} castShadow>
            <cylinderGeometry args={[0.08, 0.064, 0.42, 16]} />
          </mesh>
          <group ref={lKneeRef} position={[0, -0.42, 0]}>
            <mesh material={materials.trousers} castShadow>
              <sphereGeometry args={[0.062, 14, 14]} />
            </mesh>
            <mesh position={[0, -0.21, 0]} material={materials.trousers} castShadow>
              <cylinderGeometry args={[0.062, 0.048, 0.42, 16]} />
            </mesh>
            <mesh position={[0, -0.43, 0.04]} material={materials.shoes} castShadow>
              <boxGeometry args={[0.082, 0.055, 0.18]} />
            </mesh>
          </group>
        </group>

        {/* Right Leg Skeletal Chain */}
        <group ref={rHipRef} position={[-0.105, -0.06, 0]}>
          <mesh material={materials.trousers} castShadow>
            <sphereGeometry args={[0.078, 16, 16]} />
          </mesh>
          <mesh position={[0, -0.21, 0]} material={materials.trousers} castShadow>
            <cylinderGeometry args={[0.08, 0.064, 0.42, 16]} />
          </mesh>
          <group ref={rKneeRef} position={[0, -0.42, 0]}>
            <mesh material={materials.trousers} castShadow>
              <sphereGeometry args={[0.062, 14, 14]} />
            </mesh>
            <mesh position={[0, -0.21, 0]} material={materials.trousers} castShadow>
              <cylinderGeometry args={[0.062, 0.048, 0.42, 16]} />
            </mesh>
            <mesh position={[0, -0.43, 0.04]} material={materials.shoes} castShadow>
              <boxGeometry args={[0.082, 0.055, 0.18]} />
            </mesh>
          </group>
        </group>
      </group>

      {/* 3D Weight Distribution Ground Rings */}
      {showOverlays && (
        <>
          <mesh
            ref={lFootRingRef}
            position={[0.24, 0.014, 0.08]}
            rotation={[-Math.PI / 2, 0, 0]}
            material={materials.weightJade}
          >
            <ringGeometry args={[0.12, 0.17, 32]} />
          </mesh>
          <mesh
            ref={rFootRingRef}
            position={[-0.24, 0.014, -0.04]}
            rotation={[-Math.PI / 2, 0, 0]}
            material={materials.weightGold}
          >
            <ringGeometry args={[0.12, 0.17, 32]} />
          </mesh>

          {/* 3D Movement Direction Vector */}
          <group ref={flowArrowRef} position={[0, 1.25, 0.45]}>
            <mesh position={[0, 0.12, 0]} material={materials.gold}>
              <coneGeometry args={[0.042, 0.11, 16]} />
            </mesh>
            <mesh position={[0, -0.02, 0]} material={materials.gold}>
              <cylinderGeometry args={[0.012, 0.012, 0.22, 12]} />
            </mesh>
          </group>
        </>
      )}
    </group>
  );
}

function TaiChiCourtyard({ studioTheme }: { studioTheme: StudioThemeId }) {
  const theme = STUDIO_THEMES[studioTheme];
  return (
    <group>
      {/* Main Pavilion Platform */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[3.2, 64]} />
        <meshStandardMaterial color={theme.floorPrimary} roughness={0.85} metalness={0.04} />
      </mesh>
      {/* Concentric Muted Gold Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <ringGeometry args={[1.38, 1.43, 64]} />
        <meshStandardMaterial color="#C6A15B" roughness={0.4} metalness={0.45} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <ringGeometry args={[2.4, 2.44, 64]} />
        <meshStandardMaterial color={theme.floorAccent} roughness={0.5} opacity={0.4} transparent />
      </mesh>
      {/* Subtle Bamboo Pillars framing background */}
      {[
        [-2.35, -1.9],
        [2.35, -1.9],
        [-2.8, -0.6],
        [2.8, -0.6],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 1.5, z]} castShadow>
          <cylinderGeometry args={[0.042, 0.048, 3.0, 12]} />
          <meshStandardMaterial color={studioTheme === 'midnight_bamboo' ? '#224938' : '#2D6A4F'} roughness={0.65} />
        </mesh>
      ))}
    </group>
  );
}

export const TaiChiInstructor3D: React.FC<InstructorSceneProps> = (props) => {
  const theme = STUDIO_THEMES[props.studioTheme];

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 1.42, 3.25], fov: 42 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={[theme.bg]} />
        <fog attach="fog" args={[theme.fog, 5.5, 12.5]} />
        <ambientLight intensity={theme.ambientIntensity} />
        <directionalLight
          position={[3.5, 5.2, 4.2]}
          intensity={1.35}
          color={theme.keyLight}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <directionalLight position={[-3.2, 3.4, -2.8]} intensity={0.55} color={theme.rimLight} />
        <pointLight position={[0, 2.4, 1.5]} intensity={0.4} color="#FFF8EA" />

        <TaiChiCourtyard studioTheme={props.studioTheme} />
        <RiggedTaiChiMaster {...props} />
        <ContactShadows position={[0, 0.008, 0]} opacity={0.35} scale={5} blur={2.4} far={2.5} />
        <CameraRig preset={props.cameraPreset} />
      </Canvas>
    </div>
  );
};
