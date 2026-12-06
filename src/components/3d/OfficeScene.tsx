import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Bloom, EffectComposer, N8AO } from '@react-three/postprocessing';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Office } from './Office';
import { Agent } from './Agent';
import {
  AGENT_ORDER,
  agentLivePositions,
  useOfficeStore,
} from '../../stores/officeStore';
import type { CameraPresetId, DayTimeMode } from '../../types/office';

const CAMERA_PRESETS: Record<
  CameraPresetId,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: { pos: [15.5, 14.5, 18.5], target: [0, 0.5, 0] },
  openspace: { pos: [-4.5, 8.2, 12.2], target: [-4.5, 0.7, 3.2] },
  supervisor: { pos: [-5.6, 5.4, -0.4], target: [-9.8, 0.9, -6.2] },
  chat: { pos: [5.7, 4.4, 5.0], target: [5.7, 1.0, -1.2] },
  lounge: { pos: [5.0, 6.2, 12.0], target: [8.8, 0.8, 5.5] },
  kitchen: { pos: [4.8, 5.4, -0.4], target: [4.8, 0.9, -7.2] },
};

const _goalPos = new THREE.Vector3();
const _goalTarget = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = ext
      ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
      : String(gl.getParameter(gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return false;
  }
}

function getLightingProfile(mode: DayTimeMode) {
  let hour = new Date().getHours() + new Date().getMinutes() / 60;
  if (mode === 'morning') hour = 9.0;
  else if (mode === 'afternoon') hour = 16.5;
  else if (mode === 'night') hour = 22.0;

  const isNight = hour < 6.0 || hour >= 19.0;
  const isEvening = hour >= 16.0 && hour < 19.0;
  const sunProgress = THREE.MathUtils.clamp((hour - 6) / 13, 0, 1);

  if (isNight) {
    return {
      isNight: true,
      sunProgress: 0.05,
      skyColor: '#090d18',
      fogColor: '#090d18',
      sunColor: '#64748b',
      sunIntensity: 0.45,
      hemiSky: '#1e293b',
      hemiGround: '#0f172a',
      hemiIntensity: 0.45,
      interiorIntensity: 1.9,
    };
  }
  if (isEvening) {
    return {
      isNight: false,
      sunProgress: 0.85,
      skyColor: '#1f2438',
      fogColor: '#1f2438',
      sunColor: '#fb923c',
      sunIntensity: 1.45,
      hemiSky: '#93c5fd',
      hemiGround: '#3b2f2f',
      hemiIntensity: 0.65,
      interiorIntensity: 0.85,
    };
  }
  return {
    isNight: false,
    sunProgress,
    skyColor: '#1c2a42',
    fogColor: '#1c2a42',
    sunColor: '#fff5e4',
    sunIntensity: 1.75,
    hemiSky: '#bae6fd',
    hemiGround: '#3f342c',
    hemiIntensity: 0.72,
    interiorIntensity: 0.45,
  };
}

const EnvironmentSetup: React.FC<{ skyColor: string }> = ({ skyColor }) => {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();
    return () => {
      envRT.dispose();
    };
  }, [gl, scene]);

  useEffect(() => {
    scene.background = new THREE.Color(skyColor);
    scene.fog = new THREE.FogExp2(skyColor, 0.014);
  }, [scene, skyColor]);

  return null;
};

const CameraRig: React.FC = () => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  const activePreset = useOfficeStore((s) => s.activePreset);
  const selectedAgentId = useOfficeStore((s) => s.selectedAgentId);
  const cameraResetNonce = useOfficeStore((s) => s.cameraResetNonce);

  const glidingRef = useRef(true);

  useEffect(() => {
    glidingRef.current = true;
  }, [activePreset, selectedAgentId, cameraResetNonce]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const dt = Math.min(delta, 0.05);

    if (selectedAgentId) {
      const live = agentLivePositions[selectedAgentId];
      _goalTarget.set(live.x, 1.0, live.z);
      controls.target.lerp(_goalTarget, 1 - Math.exp(-6 * dt));

      if (glidingRef.current) {
        _goalPos.set(live.x + 3.8, 4.2, live.z + 4.8);
        camera.position.lerp(_goalPos, 1 - Math.exp(-5 * dt));
        if (camera.position.distanceTo(_goalPos) < 0.08) {
          glidingRef.current = false;
        }
      }
      controls.update();
      return;
    }

    if (glidingRef.current) {
      const preset = CAMERA_PRESETS[activePreset];
      _goalPos.set(...preset.pos);
      _goalTarget.set(...preset.target);

      camera.position.lerp(_goalPos, 1 - Math.exp(-5.5 * dt));
      controls.target.lerp(_goalTarget, 1 - Math.exp(-5.5 * dt));

      if (
        camera.position.distanceTo(_goalPos) < 0.08 &&
        controls.target.distanceTo(_goalTarget) < 0.08
      ) {
        glidingRef.current = false;
      }
      controls.update();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={3.5}
      maxDistance={36}
      minPolarAngle={0.22}
      maxPolarAngle={Math.PI / 2.15}
      onStart={() => {
        glidingRef.current = false;
      }}
    />
  );
};

export const OfficeScene: React.FC = () => {
  const quality = useOfficeStore((s) => s.quality);
  const timeMode = useOfficeStore((s) => s.timeMode);
  const teamSize = useOfficeStore((s) => s.teamSize);
  const setSelectedAgent = useOfficeStore((s) => s.setSelectedAgent);

  const [contextLost, setContextLost] = useState(false);
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);

  const lightProfile = getLightingProfile(timeMode);
  const shadowSize = quality === 'low' ? 512 : quality === 'medium' ? 1024 : 2048;
  const enableShadows = !isSoftwareGl && quality !== 'low';
  const enablePost = !isSoftwareGl && quality !== 'low';

  const visibleAgents = AGENT_ORDER.slice(0, teamSize);

  return (
    <div className="relative w-full h-full">
      {contextLost && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#0b0d12] text-slate-200 p-6 text-center">
          <div>
            <h2 className="text-lg font-semibold mb-2">Contexto WebGL pausado</h2>
            <p className="text-sm text-slate-400">
              Restaurando a renderização 3D do escritório...
            </p>
          </div>
        </div>
      )}

      <Canvas
        shadows={enableShadows}
        dpr={isSoftwareGl ? 1 : quality === 'high' ? [1, 2] : [1, 1.5]}
        camera={{ position: [15.5, 14.5, 18.5], fov: 42, near: 0.2, far: 120 }}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        onCreated={({ gl }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
          const dom = gl.domElement;
          dom.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setContextLost(true);
          });
          dom.addEventListener('webglcontextrestored', () => {
            setContextLost(false);
          });
        }}
        onPointerMissed={() => {
          setSelectedAgent(null);
        }}
      >
        <EnvironmentSetup skyColor={lightProfile.skyColor} />

        {/* Cool Sky / Warm Ground Fill */}
        <hemisphereLight
          args={[lightProfile.hemiSky, lightProfile.hemiGround, lightProfile.hemiIntensity]}
        />

        {/* Main Directional Key Light (Sun / Moon) */}
        <directionalLight
          position={[14, 20, 12]}
          intensity={lightProfile.sunIntensity}
          color={lightProfile.sunColor}
          castShadow={enableShadows}
          shadow-mapSize={[shadowSize, shadowSize]}
          shadow-camera-near={1}
          shadow-camera-far={60}
          shadow-camera-left={-18}
          shadow-camera-right={18}
          shadow-camera-top={16}
          shadow-camera-bottom={-16}
          shadow-bias={-0.0005}
          shadow-normalBias={0.02}
        />

        {/* Warm Interior Point Lights */}
        <pointLight
          position={[-5.5, 3.1, 3.2]}
          intensity={lightProfile.interiorIntensity * 12}
          distance={18}
          decay={2}
          color="#ffdfb8"
        />
        <pointLight
          position={[-9.6, 3.1, -6.0]}
          intensity={lightProfile.interiorIntensity * 10}
          distance={12}
          decay={2}
          color="#ffd7a8"
        />
        <pointLight
          position={[6.5, 3.1, 2.5]}
          intensity={lightProfile.interiorIntensity * 11}
          distance={16}
          decay={2}
          color="#ffe6c7"
        />

        <Office sunProgress={lightProfile.sunProgress} isNight={lightProfile.isNight} />

        {visibleAgents.map((id) => (
          <Agent key={id} id={id} />
        ))}

        <CameraRig />

        {enablePost && quality === 'high' && (
          <EffectComposer multisampling={0}>
            <N8AO aoRadius={0.6} intensity={1.2} />
            <Bloom
              intensity={0.28}
              luminanceThreshold={0.92}
              luminanceSmoothing={0.25}
              mipmapBlur
            />
          </EffectComposer>
        )}

        {enablePost && quality === 'medium' && (
          <EffectComposer multisampling={0}>
            <Bloom
              intensity={0.28}
              luminanceThreshold={0.92}
              luminanceSmoothing={0.25}
              mipmapBlur
            />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
};
