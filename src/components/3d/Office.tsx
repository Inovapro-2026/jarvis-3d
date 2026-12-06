import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  createCarpetTexture,
  createTileTexture,
  createWoodFloorTexture,
} from '../../utils/textures';
import { SHARED_MATS } from './Materials';
import { Furniture } from './Furniture';

interface OfficeProps {
  sunProgress: number; // 0 = night, 0.5 = noon, 1 = night
  isNight: boolean;
}

const CeilingLights: React.FC<{ isNight: boolean }> = ({ isNight }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const positions: Array<[number, number, number]> = useMemo(
    () => [
      [-9.5, 3.45, -5.8],
      [-2.4, 3.45, -5.8],
      [4.5, 3.45, -5.8],
      [10.6, 3.45, -5.8],
      [-8.4, 3.45, 1.4],
      [-1.2, 3.45, 1.4],
      [-8.4, 3.45, 5.4],
      [-1.2, 3.45, 5.4],
      [5.7, 3.45, -0.5],
      [8.6, 3.45, 5.4],
    ],
    []
  );

  useEffect(() => {
    if (!meshRef.current) return;
    positions.forEach(([x, y, z], i) => {
      dummy.position.set(x, y, z);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
    meshRef.current.computeBoundingSphere();
  }, [positions, dummy]);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, positions.length]}>
      <boxGeometry args={[1.6, 0.06, 0.42]} />
      <meshStandardMaterial
        color="#f8fafc"
        emissive="#fff4e0"
        emissiveIntensity={isNight ? 1.35 : 0.45}
        roughness={0.2}
      />
    </instancedMesh>
  );
};

const DynamicSkyBackdrop: React.FC<{ sunProgress: number; isNight: boolean }> = ({
  sunProgress,
  isNight,
}) => {
  const cloudsRef = useRef<THREE.Group>(null);
  const sunAngle = (sunProgress - 0.2) * Math.PI;
  const sunX = Math.cos(sunAngle) * 28;
  const sunY = Math.max(-8, Math.sin(sunAngle) * 22);

  useFrame((_, delta) => {
    if (cloudsRef.current) {
      cloudsRef.current.position.x = ((cloudsRef.current.position.x + delta * 0.4 + 25) % 50) - 25;
    }
  });

  return (
    <group>
      {/* Sun */}
      {!isNight && (
        <mesh position={[sunX, sunY, -34]}>
          <sphereGeometry args={[2.6, 20, 20]} />
          <meshBasicMaterial color="#fde047" />
        </mesh>
      )}
      {/* Moon */}
      {isNight && (
        <mesh position={[-14, 15, -34]}>
          <sphereGeometry args={[1.9, 20, 20]} />
          <meshBasicMaterial color="#e2e8f0" />
        </mesh>
      )}
      {/* Stylized Low-Poly Clouds */}
      <group ref={cloudsRef} position={[0, 12, -28]}>
        {[-16, -4, 9, 20].map((cx, idx) => (
          <group key={idx} position={[cx, (idx % 2) * 2.2, (idx % 3) * -2]}>
            <mesh position={[0, 0, 0]}>
              <dodecahedronGeometry args={[1.7, 0]} />
              <meshStandardMaterial
                color={isNight ? '#334155' : '#ffffff'}
                roughness={0.9}
                flatShading
              />
            </mesh>
            <mesh position={[1.4, -0.3, 0.2]}>
              <dodecahedronGeometry args={[1.25, 0]} />
              <meshStandardMaterial
                color={isNight ? '#334155' : '#f1f5f9'}
                roughness={0.9}
                flatShading
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

export const Office: React.FC<OfficeProps> = ({ sunProgress, isNight }) => {
  const woodTex = useMemo(() => createWoodFloorTexture(), []);
  const carpetDarkTex = useMemo(() => createCarpetTexture('#262d3b'), []);
  const carpetMeetingTex = useMemo(() => createCarpetTexture('#2f3847'), []);
  const tileTex = useMemo(() => createTileTexture(), []);

  useEffect(() => {
    return () => {
      woodTex.dispose();
      carpetDarkTex.dispose();
      carpetMeetingTex.dispose();
      tileTex.dispose();
    };
  }, [woodTex, carpetDarkTex, carpetMeetingTex, tileTex]);

  return (
    <group>
      <DynamicSkyBackdrop sunProgress={sunProgress} isNight={isNight} />

      {/* Outer Ground Slab */}
      <mesh position={[0, -0.18, 0]} receiveShadow>
        <boxGeometry args={[28, 0.3, 20]} />
        <meshStandardMaterial color="#181c24" roughness={0.85} />
      </mesh>

      {/* Main Wood Floor (Open Space & Corridors) */}
      <mesh position={[0, 0, 0]} receiveShadow>
        <boxGeometry args={[26, 0.04, 18]} />
        <meshStandardMaterial map={woodTex} roughness={0.58} metalness={0.04} />
      </mesh>

      {/* Supervisor Carpet Zone */}
      <mesh position={[-9.6, 0.025, -6.0]} receiveShadow>
        <boxGeometry args={[6.2, 0.02, 5.4]} />
        <meshStandardMaterial map={carpetDarkTex} roughness={0.92} />
      </mesh>

      {/* Meeting Room Carpet Zone */}
      <mesh position={[-2.4, 0.025, -6.0]} receiveShadow>
        <boxGeometry args={[7.4, 0.02, 5.4]} />
        <meshStandardMaterial map={carpetMeetingTex} roughness={0.9} />
      </mesh>

      {/* Kitchen Tile Zone */}
      <mesh position={[4.9, 0.025, -6.0]} receiveShadow>
        <boxGeometry args={[6.6, 0.02, 5.4]} />
        <meshStandardMaterial map={tileTex} roughness={0.35} metalness={0.1} />
      </mesh>

      {/* Server Room Raised Dark Floor */}
      <mesh position={[10.6, 0.025, -6.0]} receiveShadow>
        <boxGeometry args={[4.4, 0.02, 5.4]} />
        <meshStandardMaterial color="#161b24" roughness={0.45} metalness={0.35} />
      </mesh>

      {/* Exterior Back Wall with Panoramic Windows (Z = -9) */}
      <group position={[0, 0, -9.0]}>
        {/* Lower wall under windows */}
        <mesh position={[0, 0.65, 0]} material={SHARED_MATS.wallLight} castShadow receiveShadow>
          <boxGeometry args={[26.2, 1.3, 0.22]} />
        </mesh>
        {/* Upper header beam */}
        <mesh position={[0, 3.25, 0]} material={SHARED_MATS.wallLight} castShadow>
          <boxGeometry args={[26.2, 0.7, 0.22]} />
        </mesh>
        {/* Vertical structural pillars */}
        {[-13.0, -6.4, 1.4, 8.3, 13.0].map((px, i) => (
          <mesh key={i} position={[px, 1.8, 0]} material={SHARED_MATS.wallLight} castShadow>
            <boxGeometry args={[0.35, 3.6, 0.26]} />
          </mesh>
        ))}
        {/* Panoramic Window Glass */}
        <mesh position={[-9.7, 2.1, 0]} material={SHARED_MATS.glassWall}>
          <boxGeometry args={[6.2, 1.6, 0.06]} />
        </mesh>
        <mesh position={[-2.5, 2.1, 0]} material={SHARED_MATS.glassWall}>
          <boxGeometry args={[7.4, 1.6, 0.06]} />
        </mesh>
        <mesh position={[4.8, 2.1, 0]} material={SHARED_MATS.glassWall}>
          <boxGeometry args={[6.4, 1.6, 0.06]} />
        </mesh>
        {/* Baseboard */}
        <mesh position={[0, 0.1, 0.13]} material={SHARED_MATS.baseboard}>
          <boxGeometry args={[26, 0.16, 0.04]} />
        </mesh>
      </group>

      {/* Exterior Left Wall with Windows (X = -13) */}
      <group position={[-13.0, 0, 0]}>
        <mesh position={[0, 0.65, 0]} material={SHARED_MATS.wallLight} castShadow receiveShadow>
          <boxGeometry args={[0.22, 1.3, 18.0]} />
        </mesh>
        <mesh position={[0, 3.25, 0]} material={SHARED_MATS.wallLight} castShadow>
          <boxGeometry args={[0.22, 0.7, 18.0]} />
        </mesh>
        {[-9.0, -3.2, 3.0, 9.0].map((pz, i) => (
          <mesh key={i} position={[0, 1.8, pz]} material={SHARED_MATS.wallLight} castShadow>
            <boxGeometry args={[0.26, 3.6, 0.35]} />
          </mesh>
        ))}
        <mesh position={[0, 2.1, 0]} material={SHARED_MATS.glassWall}>
          <boxGeometry args={[0.06, 1.6, 17.4]} />
        </mesh>
      </group>

      {/* Exterior Right Wall with Windows (X = +13) */}
      <group position={[13.0, 0, 0]}>
        <mesh position={[0, 0.65, 0]} material={SHARED_MATS.wallLight} castShadow receiveShadow>
          <boxGeometry args={[0.22, 1.3, 18.0]} />
        </mesh>
        <mesh position={[0, 3.25, 0]} material={SHARED_MATS.wallLight} castShadow>
          <boxGeometry args={[0.22, 0.7, 18.0]} />
        </mesh>
        {[-9.0, -3.2, 3.0, 9.0].map((pz, i) => (
          <mesh key={i} position={[0, 1.8, pz]} material={SHARED_MATS.wallLight} castShadow>
            <boxGeometry args={[0.26, 3.6, 0.35]} />
          </mesh>
        ))}
        <mesh position={[0, 2.1, 0]} material={SHARED_MATS.glassWall}>
          <boxGeometry args={[0.06, 1.6, 17.4]} />
        </mesh>
      </group>

      {/* Front Cutaway Curb (Z = +9) so interior is 100% visible */}
      <mesh position={[0, 0.16, 9.0]} material={SHARED_MATS.baseboard} receiveShadow>
        <boxGeometry args={[26.2, 0.32, 0.22]} />
      </mesh>

      {/* INTERIOR GLASS PARTITIONS */}
      {/* Supervisor & Meeting Front Glass Wall (Z = -3.2) with doorways */}
      <group position={[0, 0, -3.2]}>
        {/* Supervisor left segment */}
        <mesh position={[-10.8, 1.4, 0]} material={SHARED_MATS.glassWall}>
          <boxGeometry args={[4.0, 2.8, 0.06]} />
        </mesh>
        <mesh position={[-10.8, 2.82, 0]} material={SHARED_MATS.darkMetal}>
          <boxGeometry args={[4.05, 0.06, 0.1]} />
        </mesh>
        {/* Between Supervisor door and Meeting door */}
        <mesh position={[-5.25, 1.4, 0]} material={SHARED_MATS.glassWall}>
          <boxGeometry args={[3.9, 2.8, 0.06]} />
        </mesh>
        <mesh position={[-5.25, 2.82, 0]} material={SHARED_MATS.darkMetal}>
          <boxGeometry args={[3.95, 0.06, 0.1]} />
        </mesh>
        {/* Meeting right segment */}
        <mesh position={[-0.05, 1.4, 0]} material={SHARED_MATS.glassWall}>
          <boxGeometry args={[2.9, 2.8, 0.06]} />
        </mesh>
        <mesh position={[-0.05, 2.82, 0]} material={SHARED_MATS.darkMetal}>
          <boxGeometry args={[2.95, 0.06, 0.1]} />
        </mesh>
      </group>

      {/* Dividers between Top Rooms */}
      <mesh position={[-6.4, 1.4, -6.0]} material={SHARED_MATS.glassWall}>
        <boxGeometry args={[0.06, 2.8, 5.6]} />
      </mesh>
      <mesh position={[1.4, 1.4, -6.0]} material={SHARED_MATS.glassWall}>
        <boxGeometry args={[0.06, 2.8, 5.6]} />
      </mesh>
      <mesh position={[8.35, 1.4, -6.0]} material={SHARED_MATS.glassWall}>
        <boxGeometry args={[0.06, 2.8, 5.6]} />
      </mesh>
      {/* Server Room Front Glass Wall (Z = -3.4) with doorway */}
      <mesh position={[9.05, 1.4, -3.4]} material={SHARED_MATS.glassWall}>
        <boxGeometry args={[1.3, 2.8, 0.06]} />
      </mesh>
      <mesh position={[12.1, 1.4, -3.4]} material={SHARED_MATS.glassWall}>
        <boxGeometry args={[1.6, 2.8, 0.06]} />
      </mesh>

      {/* Chat Room Glass Enclosure (X: [3.2, 8.2], Z: [-3.2, 2.2]) */}
      <group>
        {/* Back glass */}
        <mesh position={[5.7, 1.4, -3.2]} material={SHARED_MATS.glassWall}>
          <boxGeometry args={[5.0, 2.8, 0.06]} />
        </mesh>
        {/* Right glass */}
        <mesh position={[8.2, 1.4, -0.5]} material={SHARED_MATS.glassWall}>
          <boxGeometry args={[0.06, 2.8, 5.4]} />
        </mesh>
        {/* Left glass with doorway gap Z: [-1.3, 0.5] */}
        <mesh position={[3.2, 1.4, -2.25]} material={SHARED_MATS.glassWall}>
          <boxGeometry args={[0.06, 2.8, 1.9]} />
        </mesh>
        <mesh position={[3.2, 1.4, 1.35]} material={SHARED_MATS.glassWall}>
          <boxGeometry args={[0.06, 2.8, 1.7]} />
        </mesh>
        {/* Front glass low cutaway */}
        <mesh position={[5.7, 0.55, 2.2]} material={SHARED_MATS.glassWall}>
          <boxGeometry args={[5.0, 1.1, 0.06]} />
        </mesh>
        {/* Frame accents */}
        <mesh position={[5.7, 2.82, -3.2]} material={SHARED_MATS.coralGlow}>
          <boxGeometry args={[5.05, 0.05, 0.08]} />
        </mesh>
      </group>

      <CeilingLights isNight={isNight} />
      <Furniture isNight={isNight} />
    </group>
  );
};
