import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SHARED_GEOS, SHARED_MATS } from './Materials';
import {
  drawChatTerminalTexture,
  drawClockCanvas,
  drawMonitorScreen,
  drawWhiteboardCanvas,
} from '../../utils/textures';
import { useOfficeStore } from '../../stores/officeStore';

const DESK_COORDS: Array<{ x: number; z: number; variant: 'code' | 'chart' | 'terminal' }> = [
  { x: -10.2, z: 1.4, variant: 'code' },
  { x: -6.6, z: 1.4, variant: 'terminal' },
  { x: -3.0, z: 1.4, variant: 'code' },
  { x: 0.6, z: 1.4, variant: 'chart' },
  { x: -10.2, z: 5.4, variant: 'chart' },
  { x: -6.6, z: 5.4, variant: 'terminal' },
  { x: -3.0, z: 5.4, variant: 'code' },
  { x: 0.6, z: 5.4, variant: 'terminal' },
];

export const OfficeChair: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  executive?: boolean;
}> = React.memo(({ position, rotationY = 0, executive = false }) => {
  const mat = executive ? SHARED_MATS.leatherDark : SHARED_MATS.fabricSlate;
  const scale = executive ? 1.15 : 1.0;

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* 5-star base */}
      <mesh position={[0, 0.08, 0]} material={SHARED_MATS.darkMetal} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 0.32, 10]} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i * Math.PI * 2) / 5;
        return (
          <mesh
            key={i}
            position={[Math.sin(a) * 0.14, 0.04, Math.cos(a) * 0.14]}
            rotation={[0, a, 0]}
            material={SHARED_MATS.darkMetal}
          >
            <boxGeometry args={[0.04, 0.03, 0.28]} />
          </mesh>
        );
      })}
      {/* Seat */}
      <mesh
        position={[0, 0.42, 0]}
        geometry={SHARED_GEOS.roundedChairSeat}
        material={mat}
        castShadow
        receiveShadow
      />
      {/* Backrest */}
      <mesh
        position={[0, 0.72, 0.2]}
        rotation={[0.08, 0, 0]}
        geometry={SHARED_GEOS.roundedChairBack}
        material={mat}
        castShadow
      />
      {/* Armrests */}
      <mesh position={[-0.24, 0.56, 0]} material={SHARED_MATS.darkMetal}>
        <boxGeometry args={[0.04, 0.04, 0.32]} />
      </mesh>
      <mesh position={[0.24, 0.56, 0]} material={SHARED_MATS.darkMetal}>
        <boxGeometry args={[0.04, 0.04, 0.32]} />
      </mesh>
    </group>
  );
});

export const PottedPlant: React.FC<{ position: [number, number, number]; scale?: number }> =
  React.memo(({ position, scale = 1 }) => (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.2, 0]} material={SHARED_MATS.potTerracotta} castShadow>
        <cylinderGeometry args={[0.2, 0.15, 0.4, 12]} />
      </mesh>
      <mesh position={[0, 0.55, 0]} material={SHARED_MATS.plantLeaf} castShadow>
        <dodecahedronGeometry args={[0.28, 0]} />
      </mesh>
      <mesh position={[0.14, 0.72, 0.08]} material={SHARED_MATS.plantLeaf} castShadow>
        <dodecahedronGeometry args={[0.18, 0]} />
      </mesh>
      <mesh position={[-0.12, 0.68, -0.06]} material={SHARED_MATS.plantLeaf} castShadow>
        <dodecahedronGeometry args={[0.16, 0]} />
      </mesh>
    </group>
  ));

const Workstation: React.FC<{
  x: number;
  z: number;
  variant: 'code' | 'chart' | 'terminal';
  index: number;
  isNight: boolean;
}> = ({ x, z, variant, index, isNight }) => {
  const screenTex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 144;
    const ctx = canvas.getContext('2d')!;
    drawMonitorScreen(ctx, 256, 144, variant, index);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { tex, canvas, ctx };
  }, [variant, index]);

  const phaseRef = useRef(index * 1.3);
  const frameAccum = useRef(0);

  useEffect(() => {
    return () => {
      screenTex.tex.dispose();
    };
  }, [screenTex]);

  useFrame((_, delta) => {
    frameAccum.current += delta;
    if (frameAccum.current < 0.22) return;
    frameAccum.current = 0;
    phaseRef.current += 0.35;
    drawMonitorScreen(screenTex.ctx, 256, 144, variant, phaseRef.current);
    screenTex.tex.needsUpdate = true;
  });

  const mugColors = ['#E8704A', '#38bdf8', '#facc15', '#a855f7', '#10b981', '#f43f5e'];
  const mugColor = mugColors[index % mugColors.length];

  return (
    <group position={[x, 0, z]}>
      {/* Desk tabletop */}
      <mesh
        position={[0, 0.74, 0]}
        geometry={SHARED_GEOS.roundedDeskTop}
        material={SHARED_MATS.warmWood}
        castShadow
        receiveShadow
      />
      {/* Desk steel legs */}
      {[
        [-0.78, -0.32],
        [0.78, -0.32],
        [-0.78, 0.32],
        [0.78, 0.32],
      ].map(([lx, lz], i) => (
        <mesh key={i} position={[lx, 0.36, lz]} material={SHARED_MATS.darkMetal} castShadow>
          <boxGeometry args={[0.05, 0.72, 0.05]} />
        </mesh>
      ))}

      {/* Dual Monitors */}
      {[-0.31, 0.31].map((mx, mi) => (
        <group
          key={mi}
          position={[mx, 1.0, -0.22]}
          rotation={[0, mi === 0 ? 0.16 : -0.16, 0]}
        >
          {/* Stand */}
          <mesh position={[0, -0.18, -0.02]} material={SHARED_MATS.darkMetal}>
            <boxGeometry args={[0.04, 0.16, 0.04]} />
          </mesh>
          <mesh position={[0, -0.25, 0]} material={SHARED_MATS.darkMetal}>
            <boxGeometry args={[0.16, 0.02, 0.12]} />
          </mesh>
          {/* Bezel */}
          <mesh geometry={SHARED_GEOS.roundedMonitor} material={SHARED_MATS.darkMetal} castShadow />
          {/* Screen */}
          <mesh position={[0, 0, 0.017]}>
            <planeGeometry args={[0.53, 0.29]} />
            <meshStandardMaterial
              map={screenTex.tex}
              emissiveMap={screenTex.tex}
              emissive="#ffffff"
              emissiveIntensity={isNight ? 0.95 : 0.45}
              roughness={0.2}
            />
          </mesh>
        </group>
      ))}

      {/* Keyboard + Mouse */}
      <mesh position={[-0.05, 0.78, 0.12]} material={SHARED_MATS.darkMetal}>
        <boxGeometry args={[0.38, 0.018, 0.13]} />
      </mesh>
      <mesh position={[0.26, 0.78, 0.12]} material={SHARED_MATS.darkMetal}>
        <boxGeometry args={[0.06, 0.02, 0.1]} />
      </mesh>

      {/* Desk Lamp */}
      <group position={[-0.72, 0.77, -0.24]}>
        <mesh position={[0, 0.02, 0]} material={SHARED_MATS.darkMetal}>
          <cylinderGeometry args={[0.07, 0.08, 0.03, 12]} />
        </mesh>
        <mesh position={[0, 0.18, 0]} rotation={[0.2, 0, -0.2]} material={SHARED_MATS.brushedSteel}>
          <cylinderGeometry args={[0.015, 0.015, 0.34, 8]} />
        </mesh>
        <mesh position={[0.06, 0.33, 0.05]} rotation={[0.5, 0, -0.4]}>
          <coneGeometry args={[0.07, 0.1, 12]} />
          <meshStandardMaterial
            color="#E8704A"
            emissive="#ffb580"
            emissiveIntensity={isNight ? 1.4 : 0.25}
          />
        </mesh>
      </group>

      {/* Mug */}
      <mesh position={[0.66, 0.81, 0.12]} castShadow>
        <cylinderGeometry args={[0.04, 0.036, 0.09, 10]} />
        <meshStandardMaterial color={mugColor} roughness={0.3} />
      </mesh>

      {/* Mini plant */}
      <group position={[0.74, 0.77, -0.22]}>
        <mesh position={[0, 0.04, 0]} material={SHARED_MATS.potTerracotta}>
          <cylinderGeometry args={[0.05, 0.04, 0.08, 8]} />
        </mesh>
        <mesh position={[0, 0.11, 0]} material={SHARED_MATS.plantLeaf}>
          <dodecahedronGeometry args={[0.065, 0]} />
        </mesh>
      </group>

      {/* Pencil holder & Paper stack */}
      <mesh position={[-0.64, 0.82, 0.08]} material={SHARED_MATS.brushedSteel}>
        <cylinderGeometry args={[0.035, 0.035, 0.1, 8]} />
      </mesh>
      <mesh position={[-0.52, 0.785, 0.18]} material={SHARED_MATS.paper}>
        <boxGeometry args={[0.2, 0.025, 0.26]} />
      </mesh>

      {/* Swivel Chair */}
      <OfficeChair position={[0, 0, 0.95]} rotationY={0} />
    </group>
  );
};

const SupervisorSuite: React.FC<{ isNight: boolean }> = ({ isNight }) => (
  <group>
    {/* L-shaped Executive Desk */}
    <group position={[-10.3, 0, -6.4]}>
      <mesh position={[0, 0.75, 0]} material={SHARED_MATS.darkWalnut} castShadow receiveShadow>
        <boxGeometry args={[2.3, 0.07, 0.95]} />
      </mesh>
      <mesh position={[-0.85, 0.75, 0.75]} material={SHARED_MATS.darkWalnut} castShadow receiveShadow>
        <boxGeometry args={[0.6, 0.07, 1.0]} />
      </mesh>
      <mesh position={[-0.95, 0.37, 0]} material={SHARED_MATS.darkMetal}>
        <boxGeometry args={[0.08, 0.74, 0.85]} />
      </mesh>
      <mesh position={[0.95, 0.37, 0]} material={SHARED_MATS.darkMetal}>
        <boxGeometry args={[0.08, 0.74, 0.85]} />
      </mesh>
      {/* Curved Ultrawide Monitor */}
      <mesh position={[0, 1.04, -0.18]} material={SHARED_MATS.darkMetal} castShadow>
        <boxGeometry args={[1.05, 0.42, 0.04]} />
      </mesh>
      <mesh position={[0, 1.04, -0.155]}>
        <planeGeometry args={[0.98, 0.36]} />
        <meshStandardMaterial
          color="#0f172a"
          emissive="#E8704A"
          emissiveIntensity={isNight ? 0.55 : 0.25}
        />
      </mesh>
      {/* Golden desk nameplate & flag */}
      <mesh position={[0.75, 0.8, 0.3]} material={SHARED_MATS.coralGlow}>
        <boxGeometry args={[0.24, 0.06, 0.06]} />
      </mesh>
      <group position={[-0.9, 0.79, -0.25]}>
        <mesh position={[0, 0.22, 0]} material={SHARED_MATS.brushedSteel}>
          <cylinderGeometry args={[0.012, 0.012, 0.44, 8]} />
        </mesh>
        <mesh position={[0.1, 0.36, 0]}>
          <boxGeometry args={[0.2, 0.13, 0.015]} />
          <meshStandardMaterial color="#16a34a" roughness={0.6} />
        </mesh>
      </group>
    </group>

    {/* Executive Leather Armchair */}
    <OfficeChair position={[-10.2, 0, -7.35]} rotationY={Math.PI} executive />

    {/* Bookshelf */}
    <group position={[-12.35, 0, -5.4]}>
      <mesh position={[0, 1.05, 0]} material={SHARED_MATS.darkWalnut} castShadow>
        <boxGeometry args={[0.45, 2.1, 1.7]} />
      </mesh>
      {[0.45, 0.95, 1.45].map((by, bi) => (
        <group key={bi} position={[0.08, by, 0]}>
          {[-0.55, -0.35, -0.12, 0.14, 0.4].map((bz, ki) => (
            <mesh key={ki} position={[0, 0.12, bz]} castShadow>
              <boxGeometry args={[0.22, 0.26, 0.12]} />
              <meshStandardMaterial
                color={['#E8704A', '#38bdf8', '#facc15', '#10b981', '#6366f1'][(bi + ki) % 5]}
                roughness={0.6}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>

    {/* Framed Painting on Supervisor Back Wall */}
    <group position={[-9.6, 1.95, -8.85]}>
      <mesh material={SHARED_MATS.darkMetal}>
        <boxGeometry args={[1.6, 1.05, 0.05]} />
      </mesh>
      <mesh position={[0, 0, 0.03]}>
        <planeGeometry args={[1.45, 0.9]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} />
      </mesh>
      <mesh position={[-0.3, 0.05, 0.035]} material={SHARED_MATS.coralGlow}>
        <circleGeometry args={[0.25, 24]} />
      </mesh>
      <mesh position={[0.28, -0.05, 0.035]}>
        <planeGeometry args={[0.48, 0.48]} />
        <meshStandardMaterial color="#38bdf8" roughness={0.4} />
      </mesh>
    </group>
  </group>
);

const MeetingRoom: React.FC = () => {
  const whiteboardMode = useOfficeStore((s) => s.whiteboardMode);
  const tasks = useOfficeStore((s) => s.tasks);
  const cycleWhiteboardMode = useOfficeStore((s) => s.cycleWhiteboardMode);

  const wbTex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 340;
    const ctx = canvas.getContext('2d')!;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { tex, canvas, ctx };
  }, []);

  useEffect(() => {
    drawWhiteboardCanvas(wbTex.ctx, 640, 340, whiteboardMode, tasks);
    wbTex.tex.needsUpdate = true;
  }, [whiteboardMode, tasks, wbTex]);

  useEffect(() => {
    return () => wbTex.tex.dispose();
  }, [wbTex]);

  return (
    <group>
      {/* Oval Conference Table */}
      <group position={[-2.4, 0, -5.9]}>
        <mesh position={[0, 0.74, 0]} scale={[1.8, 1, 0.85]} castShadow receiveShadow>
          <cylinderGeometry args={[0.92, 0.92, 0.07, 28]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.35} />
        </mesh>
        <mesh position={[-0.7, 0.37, 0]} material={SHARED_MATS.darkMetal} castShadow>
          <cylinderGeometry args={[0.12, 0.2, 0.74, 12]} />
        </mesh>
        <mesh position={[0.7, 0.37, 0]} material={SHARED_MATS.darkMetal} castShadow>
          <cylinderGeometry args={[0.12, 0.2, 0.74, 12]} />
        </mesh>
      </group>

      {/* 8 Meeting Chairs */}
      {[-3.4, -2.7, -2.0, -1.3].map((cx, i) => (
        <React.Fragment key={i}>
          <OfficeChair position={[cx, 0, -6.95]} rotationY={Math.PI} />
          <OfficeChair position={[cx, 0, -4.85]} rotationY={0} />
        </React.Fragment>
      ))}

      {/* Interactive Whiteboard on Back Wall */}
      <group
        position={[-2.4, 1.85, -8.84]}
        onClick={(e) => {
          e.stopPropagation();
          cycleWhiteboardMode();
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh material={SHARED_MATS.darkMetal} castShadow>
          <boxGeometry args={[3.4, 1.8, 0.06]} />
        </mesh>
        <mesh position={[0, 0, 0.035]}>
          <planeGeometry args={[3.26, 1.66]} />
          <meshStandardMaterial map={wbTex.tex} roughness={0.35} />
        </mesh>
      </group>
    </group>
  );
};

const ChatRoom: React.FC = () => {
  const openChatRoom = useOfficeStore((s) => s.openChatRoom);
  const termTex = useMemo(() => drawChatTerminalTexture(), []);

  useEffect(() => {
    return () => termTex.dispose();
  }, [termTex]);

  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        openChatRoom();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Area Rug */}
      <mesh position={[5.7, 0.02, -0.5]} receiveShadow>
        <boxGeometry args={[3.8, 0.02, 3.8]} />
        <meshStandardMaterial color="#1f2533" roughness={0.92} />
      </mesh>

      {/* Two Modern Sofas */}
      <group position={[5.7, 0, -1.75]}>
        <mesh position={[0, 0.22, 0]} material={SHARED_MATS.fabricSlate} castShadow>
          <boxGeometry args={[2.3, 0.34, 0.8]} />
        </mesh>
        <mesh position={[0, 0.52, -0.3]} material={SHARED_MATS.fabricSlate} castShadow>
          <boxGeometry args={[2.3, 0.42, 0.18]} />
        </mesh>
      </group>

      <group position={[5.7, 0, 0.95]} rotation={[0, Math.PI, 0]}>
        <mesh position={[0, 0.22, 0]} material={SHARED_MATS.fabricSlate} castShadow>
          <boxGeometry args={[2.0, 0.34, 0.76]} />
        </mesh>
        <mesh position={[0, 0.52, -0.28]} material={SHARED_MATS.fabricSlate} castShadow>
          <boxGeometry args={[2.0, 0.42, 0.18]} />
        </mesh>
      </group>

      {/* Coffee Table */}
      <mesh position={[5.7, 0.35, -0.4]} material={SHARED_MATS.warmWood} castShadow>
        <boxGeometry args={[1.4, 0.06, 0.7]} />
      </mesh>
      <mesh position={[5.7, 0.18, -0.4]} material={SHARED_MATS.darkMetal}>
        <boxGeometry args={[1.1, 0.3, 0.45]} />
      </mesh>

      {/* Large Glowing Chat Terminal Screen */}
      <group position={[5.7, 1.6, -3.08]}>
        <mesh material={SHARED_MATS.darkMetal} castShadow>
          <boxGeometry args={[2.7, 1.45, 0.08]} />
        </mesh>
        <mesh position={[0, 0, 0.045]}>
          <planeGeometry args={[2.52, 1.28]} />
          <meshStandardMaterial
            map={termTex}
            emissiveMap={termTex}
            emissive="#ffffff"
            emissiveIntensity={0.65}
            roughness={0.2}
          />
        </mesh>
      </group>
    </group>
  );
};

const KitchenArea: React.FC = () => {
  const coffeeActive = useOfficeStore((s) => s.coffeeActive);

  return (
    <group>
      {/* Kitchen Counter */}
      <mesh position={[4.1, 0.45, -8.1]} material={SHARED_MATS.darkMetal} castShadow receiveShadow>
        <boxGeometry args={[4.2, 0.9, 1.0]} />
      </mesh>
      <mesh position={[4.1, 0.92, -8.1]} material={SHARED_MATS.whiteSurface} receiveShadow>
        <boxGeometry args={[4.3, 0.06, 1.06]} />
      </mesh>

      {/* Espresso Coffee Maker */}
      <group position={[3.2, 0.95, -8.0]}>
        <mesh position={[0, 0.22, 0]} material={SHARED_MATS.darkMetal} castShadow>
          <boxGeometry args={[0.42, 0.44, 0.38]} />
        </mesh>
        <mesh position={[0, 0.34, 0.195]}>
          <planeGeometry args={[0.24, 0.12]} />
          <meshStandardMaterial
            color="#0f172a"
            emissive={coffeeActive ? '#E8704A' : '#38bdf8'}
            emissiveIntensity={coffeeActive ? 1.8 : 0.6}
          />
        </mesh>
        <mesh position={[0, 0.08, 0.15]} material={SHARED_MATS.paper}>
          <cylinderGeometry args={[0.04, 0.035, 0.09, 10]} />
        </mesh>
      </group>

      {/* Refrigerator */}
      <group position={[7.2, 0, -8.0]}>
        <mesh position={[0, 1.0, 0]} material={SHARED_MATS.brushedSteel} castShadow receiveShadow>
          <boxGeometry args={[0.92, 2.0, 0.85]} />
        </mesh>
        <mesh position={[0.35, 1.15, 0.44]} material={SHARED_MATS.darkMetal}>
          <boxGeometry args={[0.03, 0.55, 0.04]} />
        </mesh>
      </group>

      {/* Water Dispenser */}
      <group position={[2.0, 0, -7.8]}>
        <mesh position={[0, 0.5, 0]} material={SHARED_MATS.whiteSurface} castShadow>
          <boxGeometry args={[0.42, 1.0, 0.42]} />
        </mesh>
        <mesh position={[0, 1.22, 0]}>
          <cylinderGeometry args={[0.16, 0.16, 0.44, 14]} />
          <meshPhysicalMaterial color="#38bdf8" transparent opacity={0.55} roughness={0.1} />
        </mesh>
      </group>
    </group>
  );
};

const ServerRoom: React.FC = () => {
  const ledRef = useRef<THREE.InstancedMesh>(null);
  const ledCount = 3 * 12; // 3 racks x 12 LEDs
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    if (!ledRef.current) return;
    let idx = 0;
    const rackXs = [9.6, 10.8, 12.0];
    for (let r = 0; r < 3; r++) {
      for (let l = 0; l < 12; l++) {
        dummy.position.set(rackXs[r] - 0.22 + (l % 3) * 0.22, 0.55 + Math.floor(l / 3) * 0.42, -7.05);
        dummy.updateMatrix();
        ledRef.current.setMatrixAt(idx, dummy.matrix);
        color.set(l % 3 === 0 ? '#10b981' : l % 3 === 1 ? '#38bdf8' : '#E8704A');
        ledRef.current.setColorAt(idx, color);
        idx++;
      }
    }
    ledRef.current.instanceMatrix.needsUpdate = true;
    if (ledRef.current.instanceColor) ledRef.current.instanceColor.needsUpdate = true;
    ledRef.current.computeBoundingSphere();
  }, [dummy, color]);

  const accum = useRef(0);
  useFrame((state) => {
    if (!ledRef.current) return;
    accum.current += 1;
    if (accum.current % 18 !== 0) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < ledCount; i++) {
      const on = Math.sin(t * 4 + i * 1.7) > -0.2;
      if (on) {
        color.set(i % 3 === 0 ? '#22c55e' : i % 3 === 1 ? '#38bdf8' : '#E8704A');
      } else {
        color.set('#1e293b');
      }
      ledRef.current.setColorAt(i, color);
    }
    if (ledRef.current.instanceColor) ledRef.current.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      {[9.6, 10.8, 12.0].map((rx, idx) => (
        <mesh key={idx} position={[rx, 1.15, -7.5]} material={SHARED_MATS.darkMetal} castShadow>
          <boxGeometry args={[0.85, 2.3, 0.88]} />
        </mesh>
      ))}
      <instancedMesh ref={ledRef} args={[undefined, undefined, ledCount]}>
        <boxGeometry args={[0.06, 0.04, 0.02]} />
        <meshBasicMaterial />
      </instancedMesh>
    </group>
  );
};

const LoungeArea: React.FC<{ isNight: boolean }> = ({ isNight }) => (
  <group>
    {/* Rug */}
    <mesh position={[8.6, 0.02, 5.5]} receiveShadow>
      <boxGeometry args={[6.2, 0.02, 4.6]} />
      <meshStandardMaterial color="#272e3f" roughness={0.92} />
    </mesh>

    {/* L-Shaped Sofa */}
    <group position={[10.1, 0, 6.8]}>
      <mesh position={[0, 0.22, 0]} material={SHARED_MATS.fabricSlate} castShadow>
        <boxGeometry args={[2.7, 0.34, 0.9]} />
      </mesh>
      <mesh position={[0, 0.52, 0.34]} material={SHARED_MATS.fabricSlate} castShadow>
        <boxGeometry args={[2.7, 0.44, 0.2]} />
      </mesh>
      <mesh position={[0.9, 0.22, -0.95]} material={SHARED_MATS.fabricSlate} castShadow>
        <boxGeometry args={[0.9, 0.34, 1.1]} />
      </mesh>
    </group>

    {/* Coral Beanbag Puff */}
    <mesh position={[7.4, 0.26, 6.9]} material={SHARED_MATS.fabricCoral} castShadow>
      <sphereGeometry args={[0.45, 16, 12]} />
    </mesh>

    {/* Foosball Table (Pebolim) */}
    <group position={[6.2, 0, 4.6]}>
      <mesh position={[0, 0.78, 0]} castShadow>
        <boxGeometry args={[1.6, 0.22, 0.92]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.9, 0]}>
        <planeGeometry args={[1.44, 0.76]} />
        <meshStandardMaterial color="#16a34a" roughness={0.7} />
      </mesh>
      {[-0.65, 0.65].map((lx) =>
        [-0.35, 0.35].map((lz) => (
          <mesh key={`${lx}-${lz}`} position={[lx, 0.36, lz]} material={SHARED_MATS.darkMetal}>
            <boxGeometry args={[0.08, 0.72, 0.08]} />
          </mesh>
        ))
      )}
      {[-0.45, -0.15, 0.15, 0.45].map((rx, ri) => (
        <mesh
          key={ri}
          position={[rx, 0.94, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          material={SHARED_MATS.brushedSteel}
        >
          <cylinderGeometry args={[0.015, 0.015, 1.16, 8]} />
        </mesh>
      ))}
    </group>

    {/* Arcade Cabinet */}
    <group position={[11.8, 0, 3.1]} rotation={[0, -Math.PI / 4, 0]}>
      <mesh position={[0, 0.9, 0]} material={SHARED_MATS.darkMetal} castShadow>
        <boxGeometry args={[0.72, 1.8, 0.7]} />
      </mesh>
      <mesh position={[0, 1.25, 0.36]} rotation={[-0.25, 0, 0]}>
        <planeGeometry args={[0.56, 0.42]} />
        <meshStandardMaterial
          color="#0f172a"
          emissive="#E8704A"
          emissiveIntensity={isNight ? 1.1 : 0.6}
        />
      </mesh>
    </group>

    {/* Lounge Wall TV */}
    <group position={[12.84, 1.65, 5.5]} rotation={[0, -Math.PI / 2, 0]}>
      <mesh material={SHARED_MATS.darkMetal} castShadow>
        <boxGeometry args={[2.1, 1.18, 0.06]} />
      </mesh>
      <mesh position={[0, 0, 0.035]}>
        <planeGeometry args={[1.95, 1.05]} />
        <meshStandardMaterial
          color="#0b1220"
          emissive="#38bdf8"
          emissiveIntensity={isNight ? 0.65 : 0.3}
        />
      </mesh>
    </group>
  </group>
);

const PrinterAndTrash: React.FC = () => {
  const isPrinting = useOfficeStore((s) => s.isPrinting);
  const contextLevel = useOfficeStore((s) => s.contextLevel);
  const isCompacting = useOfficeStore((s) => s.isCompacting);
  const triggerCompacting = useOfficeStore((s) => s.triggerCompacting);

  const paperRef = useRef<THREE.Mesh>(null);
  const trashFillRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (paperRef.current) {
      const targetZ = isPrinting ? -0.48 : -0.15;
      paperRef.current.position.z = THREE.MathUtils.damp(
        paperRef.current.position.z,
        targetZ,
        6,
        delta
      );
      paperRef.current.visible = isPrinting || paperRef.current.position.z < -0.2;
    }
    if (trashFillRef.current) {
      const targetScaleY = isCompacting ? 0.2 : Math.max(0.15, contextLevel / 100);
      trashFillRef.current.scale.y = THREE.MathUtils.damp(
        trashFillRef.current.scale.y,
        targetScaleY,
        6,
        delta
      );
    }
  });

  const ballCount = Math.max(1, Math.min(8, Math.round((contextLevel / 100) * 8)));

  return (
    <group>
      {/* Print Station at (3.8, 4.2) */}
      <group position={[3.8, 0, 4.2]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 0.42, 0]} material={SHARED_MATS.darkMetal} castShadow>
          <boxGeometry args={[0.9, 0.84, 0.72]} />
        </mesh>
        <mesh position={[0, 1.04, 0]} material={SHARED_MATS.whiteSurface} castShadow>
          <boxGeometry args={[0.78, 0.42, 0.6]} />
        </mesh>
        <mesh position={[0, 1.18, 0.31]}>
          <planeGeometry args={[0.25, 0.08]} />
          <meshStandardMaterial
            color="#0f172a"
            emissive={isPrinting ? '#4ade80' : '#38bdf8'}
            emissiveIntensity={isPrinting ? 1.8 : 0.5}
          />
        </mesh>
        {/* Sliding printed report sheet */}
        <mesh ref={paperRef} position={[0, 1.02, -0.15]} material={SHARED_MATS.paper}>
          <boxGeometry args={[0.26, 0.015, 0.34]} />
        </mesh>
      </group>

      {/* Context Trash Bin at (-5.0, -2.0) */}
      <group
        position={[-5.0, 0, -2.0]}
        onClick={(e) => {
          e.stopPropagation();
          triggerCompacting();
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh position={[0, 0.32, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.24, 0.64, 16, 1, true]} />
          <meshStandardMaterial color="#334155" side={THREE.DoubleSide} roughness={0.4} metalness={0.5} />
        </mesh>
        <mesh position={[0, 0.02, 0]} material={SHARED_MATS.darkMetal}>
          <cylinderGeometry args={[0.24, 0.24, 0.04, 16]} />
        </mesh>
        <group ref={trashFillRef} position={[0, 0.08, 0]}>
          {Array.from({ length: ballCount }).map((_, i) => (
            <mesh
              key={i}
              position={[
                Math.sin(i * 2.1) * 0.11,
                0.08 + i * 0.06,
                Math.cos(i * 2.1) * 0.11,
              ]}
              material={SHARED_MATS.paper}
            >
              <dodecahedronGeometry args={[0.095, 0]} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
};

const InteractiveWallClock: React.FC = () => {
  const clockMode = useOfficeStore((s) => s.clockMode);
  const toggleClockMode = useOfficeStore((s) => s.toggleClockMode);

  const clockTex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { tex, canvas, ctx };
  }, []);

  useEffect(() => {
    return () => clockTex.tex.dispose();
  }, [clockTex]);

  const accum = useRef(1);
  useFrame((_, delta) => {
    accum.current += delta;
    if (accum.current < 0.9) return;
    accum.current = 0;
    drawClockCanvas(clockTex.ctx, 256, clockMode, new Date());
    clockTex.tex.needsUpdate = true;
  });

  return (
    <group
      position={[0.6, 2.55, -8.84]}
      onClick={(e) => {
        e.stopPropagation();
        toggleClockMode();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <mesh rotation={[Math.PI / 2, 0, 0]} material={SHARED_MATS.darkMetal} castShadow>
        <cylinderGeometry args={[0.42, 0.42, 0.06, 24]} />
      </mesh>
      <mesh position={[0, 0, 0.035]}>
        <circleGeometry args={[0.38, 24]} />
        <meshBasicMaterial map={clockTex.tex} />
      </mesh>
    </group>
  );
};

export const Furniture: React.FC<{ isNight: boolean }> = ({ isNight }) => {
  return (
    <group>
      {/* 8 Open Space Workstations */}
      {DESK_COORDS.map((d, idx) => (
        <Workstation key={idx} x={d.x} z={d.z} variant={d.variant} index={idx} isNight={isNight} />
      ))}

      <SupervisorSuite isNight={isNight} />
      <MeetingRoom />
      <ChatRoom />
      <KitchenArea />
      <ServerRoom />
      <LoungeArea isNight={isNight} />
      <PrinterAndTrash />
      <InteractiveWallClock />

      {/* Decorative Corner Plants */}
      <PottedPlant position={[-12.2, 0, 7.9]} scale={1.1} />
      <PottedPlant position={[2.2, 0, 7.9]} scale={1.0} />
      <PottedPlant position={[2.2, 0, -2.5]} scale={0.95} />
      <PottedPlant position={[-6.8, 0, -8.2]} scale={0.9} />
      <PottedPlant position={[12.1, 0, 8.0]} scale={1.15} />

      {/* Floor Cable Conduits */}
      <mesh position={[-4.8, 0.012, 1.4]} material={SHARED_MATS.darkMetal}>
        <boxGeometry args={[12.5, 0.02, 0.14]} />
      </mesh>
      <mesh position={[-4.8, 0.012, 5.4]} material={SHARED_MATS.darkMetal}>
        <boxGeometry args={[12.5, 0.02, 0.14]} />
      </mesh>
      <mesh position={[10.8, 0.012, -5.2]} material={SHARED_MATS.darkMetal}>
        <boxGeometry args={[0.25, 0.02, 3.8]} />
      </mesh>
    </group>
  );
};
