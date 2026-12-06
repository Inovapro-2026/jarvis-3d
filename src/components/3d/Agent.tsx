import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  AGENT_CONFIGS,
  agentLivePositions,
  useOfficeStore,
} from '../../stores/officeStore';
import type { AgentId, AgentStatus } from '../../types/office';
import { soundEngine } from '../../utils/soundEngine';

const STATUS_BADGE_COLOR: Record<AgentStatus, string> = {
  Working: '#E8704A',
  Idle: '#64748b',
  Thinking: '#38bdf8',
  Delegating: '#a855f7',
  Waiting: '#eab308',
  Done: '#10b981',
};

const ROBLOX_GEOS = {
  head: new RoundedBoxGeometry(0.36, 0.34, 0.36, 3, 0.07),
  torso: new RoundedBoxGeometry(0.46, 0.52, 0.26, 3, 0.04),
  limb: new RoundedBoxGeometry(0.18, 0.48, 0.18, 3, 0.04),
};

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawAgentBillboard(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  name: string,
  roleTitle: string,
  statusColor: string,
  bubbleText: string | null
) {
  ctx.clearRect(0, 0, w, h);

  if (bubbleText) {
    ctx.font = '600 22px sans-serif';
    let display = bubbleText;
    if (ctx.measureText(display).width > w - 72) {
      while (display.length > 3 && ctx.measureText(display + '…').width > w - 72) {
        display = display.slice(0, -1);
      }
      display += '…';
    }
    const textW = ctx.measureText(display).width;
    const boxW = Math.min(w - 24, Math.max(170, textW + 40));
    const boxH = 54;
    const bx = (w - boxW) / 2;
    const by = 48;

    drawRoundRect(ctx, bx, by, boxW, boxH, 14);
    ctx.fillStyle = 'rgba(13, 17, 26, 0.94)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.stroke();

    // Pointer triangle
    ctx.beginPath();
    ctx.moveTo(w / 2 - 9, by + boxH);
    ctx.lineTo(w / 2 + 9, by + boxH);
    ctx.lineTo(w / 2, by + boxH + 10);
    ctx.closePath();
    ctx.fillStyle = 'rgba(13, 17, 26, 0.94)';
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(display, w / 2, by + boxH / 2 + 1);
  }

  // Nameplate card at bottom of billboard
  ctx.font = '700 24px sans-serif';
  const nameW = ctx.measureText(name).width;
  ctx.font = '600 18px monospace';
  const roleW = ctx.measureText(roleTitle).width;

  const plateW = Math.min(w - 24, 48 + nameW + 14 + roleW + 24);
  const plateH = 50;
  const px = (w - plateW) / 2;
  const py = 128;

  drawRoundRect(ctx, px, py, plateW, plateH, 12);
  ctx.fillStyle = 'rgba(11, 14, 21, 0.92)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.stroke();

  // Status dot
  ctx.beginPath();
  ctx.arc(px + 24, py + plateH / 2, 7.5, 0, Math.PI * 2);
  ctx.fillStyle = statusColor;
  ctx.fill();

  // Name
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 24px sans-serif';
  ctx.fillText(name, px + 42, py + plateH / 2 + 1);

  // Role
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 18px monospace';
  ctx.fillText(roleTitle, px + 42 + nameW + 12, py + plateH / 2 + 1);
}

const RoleAccessories: React.FC<{ id: AgentId; accentColor: string }> = React.memo(
  ({ id, accentColor }) => {
    switch (id) {
      case 'supervisor':
        return (
          <group>
            {/* Golden Crown / Crest */}
            <mesh position={[0, 1.37, 0]}>
              <cylinderGeometry args={[0.14, 0.16, 0.1, 6]} />
              <meshStandardMaterial color="#fbbf24" metalness={0.85} roughness={0.2} />
            </mesh>
            {/* Tie */}
            <mesh position={[0, 0.72, 0.14]}>
              <boxGeometry args={[0.08, 0.32, 0.02]} />
              <meshStandardMaterial color={accentColor} roughness={0.4} />
            </mesh>
            {/* Golden Badge */}
            <mesh position={[0.13, 0.82, 0.14]}>
              <boxGeometry args={[0.07, 0.07, 0.02]} />
              <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} />
            </mesh>
          </group>
        );
      case 'coder':
        return (
          <group>
            {/* Over-ear Headset */}
            <mesh position={[0, 1.32, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.2, 0.025, 8, 16, Math.PI]} />
              <meshStandardMaterial color="#1e293b" roughness={0.4} />
            </mesh>
            <mesh position={[-0.2, 1.15, 0]}>
              <boxGeometry args={[0.05, 0.14, 0.12]} />
              <meshStandardMaterial color={accentColor} roughness={0.3} />
            </mesh>
            <mesh position={[0.2, 1.15, 0]}>
              <boxGeometry args={[0.05, 0.14, 0.12]} />
              <meshStandardMaterial color={accentColor} roughness={0.3} />
            </mesh>
          </group>
        );
      case 'research':
        return (
          <group>
            {/* Round Glasses */}
            {[-0.08, 0.08].map((gx, i) => (
              <mesh key={i} position={[gx, 1.17, 0.19]}>
                <torusGeometry args={[0.055, 0.012, 8, 16]} />
                <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.2} />
              </mesh>
            ))}
            <mesh position={[0, 1.17, 0.19]}>
              <boxGeometry args={[0.06, 0.014, 0.014]} />
              <meshStandardMaterial color="#0f172a" />
            </mesh>
          </group>
        );
      case 'writer':
        return (
          <group>
            {/* Artist Beret */}
            <mesh position={[0.02, 1.35, -0.02]} rotation={[0.1, 0, -0.15]}>
              <cylinderGeometry args={[0.22, 0.18, 0.09, 14]} />
              <meshStandardMaterial color="#0f766e" roughness={0.75} />
            </mesh>
          </group>
        );
      case 'sales':
        return (
          <group>
            {/* Tie */}
            <mesh position={[0, 0.72, 0.14]}>
              <boxGeometry args={[0.07, 0.28, 0.02]} />
              <meshStandardMaterial color="#f59e0b" roughness={0.5} />
            </mesh>
            {/* Briefcase in right hand */}
            <mesh position={[0.35, 0.42, 0.06]}>
              <boxGeometry args={[0.08, 0.24, 0.32]} />
              <meshStandardMaterial color="#451a03" roughness={0.45} />
            </mesh>
          </group>
        );
      case 'support':
        return (
          <group>
            {/* Headset + Mic Boom */}
            <mesh position={[0, 1.32, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.2, 0.02, 8, 16, Math.PI]} />
              <meshStandardMaterial color="#0f172a" />
            </mesh>
            <mesh position={[0.2, 1.15, 0]}>
              <boxGeometry args={[0.04, 0.11, 0.09]} />
              <meshStandardMaterial color="#06b6d4" />
            </mesh>
            <mesh position={[0.13, 1.07, 0.14]} rotation={[0, 0.4, 0]}>
              <boxGeometry args={[0.16, 0.02, 0.02]} />
              <meshStandardMaterial color="#334155" />
            </mesh>
          </group>
        );
      case 'analyst':
        return (
          <group>
            {/* Vest collar / Badge */}
            <mesh position={[-0.12, 0.8, 0.14]}>
              <boxGeometry args={[0.08, 0.06, 0.02]} />
              <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.4} />
            </mesh>
          </group>
        );
      case 'ops':
        return (
          <group>
            {/* Safety Hard Hat */}
            <mesh position={[0, 1.33, 0]}>
              <sphereGeometry args={[0.22, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color="#facc15" roughness={0.35} />
            </mesh>
            <mesh position={[0, 1.32, 0.06]}>
              <boxGeometry args={[0.38, 0.03, 0.36]} />
              <meshStandardMaterial color="#facc15" roughness={0.35} />
            </mesh>
            {/* High-Vis Stripe */}
            <mesh position={[0, 0.72, 0.135]}>
              <boxGeometry args={[0.45, 0.08, 0.015]} />
              <meshStandardMaterial color="#fde047" emissive="#fde047" emissiveIntensity={0.25} />
            </mesh>
          </group>
        );
    }
  }
);

export const Agent: React.FC<{ id: AgentId }> = ({ id }) => {
  const cfg = AGENT_CONFIGS[id];
  const agent = useOfficeStore((s) => s.agents[id]);
  const selectedAgentId = useOfficeStore((s) => s.selectedAgentId);
  const setSelectedAgent = useOfficeStore((s) => s.setSelectedAgent);
  const completeAgentArrival = useOfficeStore((s) => s.completeAgentArrival);
  const isSelected = selectedAgentId === id;

  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);

  const wpIndexRef = useRef(0);
  const lastWpKeyRef = useRef('');

  const materials = useMemo(
    () => ({
      skin: new THREE.MeshStandardMaterial({ color: cfg.skinColor, roughness: 0.55 }),
      shirt: new THREE.MeshStandardMaterial({ color: cfg.shirtColor, roughness: 0.65 }),
      pants: new THREE.MeshStandardMaterial({ color: cfg.pantsColor, roughness: 0.72 }),
      dark: new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.4 }),
    }),
    [cfg.skinColor, cfg.shirtColor, cfg.pantsColor]
  );

  const billboard = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { canvas, ctx, tex };
  }, []);

  useEffect(() => {
    return () => {
      billboard.tex.dispose();
    };
  }, [billboard]);

  const statusColor = STATUS_BADGE_COLOR[agent.status];
  const isBubbleActive = Boolean(agent.bubbleText) && Date.now() < agent.bubbleExpiresAt;
  const wasBubbleActiveRef = useRef(isBubbleActive);

  useEffect(() => {
    const active = Boolean(agent.bubbleText) && Date.now() < agent.bubbleExpiresAt;
    wasBubbleActiveRef.current = active;
    drawAgentBillboard(
      billboard.ctx,
      512,
      256,
      cfg.name,
      cfg.roleTitle,
      statusColor,
      active ? agent.bubbleText : null
    );
    billboard.tex.needsUpdate = true;
  }, [billboard, cfg.name, cfg.roleTitle, statusColor, agent.bubbleText, agent.bubbleExpiresAt]);

  // Sync waypoint counter when a new path arrives
  const wpKey = agent.waypoints.map((w) => `${w.x.toFixed(1)},${w.z.toFixed(1)}`).join('|');
  if (wpKey !== lastWpKeyRef.current) {
    lastWpKeyRef.current = wpKey;
    wpIndexRef.current = 0;
  }

  useFrame((state, delta) => {
    const group = rootRef.current;
    if (!group) return;

    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const live = agentLivePositions[id];

    // 1. Follow A* waypoints if any
    let moving = false;
    if (agent.waypoints.length > 0 && wpIndexRef.current < agent.waypoints.length) {
      const target = agent.waypoints[wpIndexRef.current];
      const dx = target.x - live.x;
      const dz = target.z - live.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.12) {
        live.x = target.x;
        live.z = target.z;
        wpIndexRef.current += 1;
        if (wpIndexRef.current >= agent.waypoints.length) {
          completeAgentArrival(id);
        }
      } else {
        moving = true;
        const speed = id === 'supervisor' ? 2.55 : 2.25;
        const step = Math.min(dist, speed * dt);
        live.x += (dx / dist) * step;
        live.z += (dz / dist) * step;
        const targetYaw = Math.atan2(dx, dz);
        // Smooth shortest-angle rotation
        let diff = targetYaw - live.rotationY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        live.rotationY += diff * Math.min(1, 10 * dt);
        soundEngine.playStep();
      }
    } else {
      let diff = agent.rotationY - live.rotationY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      live.rotationY += diff * Math.min(1, 8 * dt);
    }

    live.isMoving = moving;
    group.position.x = live.x;
    group.position.z = live.z;
    group.rotation.y = live.rotationY;

    // 2. Procedural Roblox Animations
    const isCelebrating = Date.now() < agent.celebratingUntil;
    const isCompacting = agent.activity === 'compacting' && !moving;
    const isSeated = agent.isSeated && !moving && !isCelebrating;
    const isTyping = isSeated && (agent.status === 'Working' || agent.status === 'Thinking');

    if (isTyping) {
      soundEngine.playKey();
    }

    // Body Y offset (seated lowers hips onto chair, celebrating bounces!)
    let targetBodyY = 0;
    if (isCelebrating) {
      targetBodyY = Math.abs(Math.sin(t * 9)) * 0.28;
    } else if (isCompacting) {
      targetBodyY = Math.abs(Math.sin(t * 10)) * 0.22;
    } else if (isSeated) {
      targetBodyY = -0.14;
    } else if (moving) {
      targetBodyY = Math.abs(Math.sin(t * 10)) * 0.04;
    } else {
      targetBodyY = Math.sin(t * 2.2 + id.length) * 0.015;
    }
    if (bodyRef.current) {
      bodyRef.current.position.y = THREE.MathUtils.damp(bodyRef.current.position.y, targetBodyY, 12, dt);
    }

    // Arms & Legs articulation
    if (leftArmRef.current && rightArmRef.current && leftLegRef.current && rightLegRef.current) {
      if (moving) {
        const swing = Math.sin(t * 10) * 0.65;
        leftArmRef.current.rotation.x = swing;
        rightArmRef.current.rotation.x = -swing;
        leftLegRef.current.rotation.x = -swing * 0.85;
        rightLegRef.current.rotation.x = swing * 0.85;
        leftArmRef.current.rotation.z = 0.05;
        rightArmRef.current.rotation.z = -0.05;
      } else if (isCelebrating) {
        leftArmRef.current.rotation.x = -2.6 + Math.sin(t * 12) * 0.25;
        rightArmRef.current.rotation.x = -2.6 - Math.sin(t * 12) * 0.25;
        leftArmRef.current.rotation.z = 0.35;
        rightArmRef.current.rotation.z = -0.35;
        leftLegRef.current.rotation.x = 0;
        rightLegRef.current.rotation.x = 0;
      } else if (isSeated) {
        leftLegRef.current.rotation.x = -Math.PI / 2.2;
        rightLegRef.current.rotation.x = -Math.PI / 2.2;
        if (agent.status === 'Working') {
          leftArmRef.current.rotation.x = -1.05 + Math.sin(t * 18) * 0.14;
          rightArmRef.current.rotation.x = -1.05 + Math.cos(t * 18) * 0.14;
          leftArmRef.current.rotation.z = -0.12;
          rightArmRef.current.rotation.z = 0.12;
        } else if (agent.status === 'Thinking') {
          // Hand on chin
          leftArmRef.current.rotation.x = -0.3;
          rightArmRef.current.rotation.x = -1.7;
          rightArmRef.current.rotation.z = 0.45;
        } else {
          leftArmRef.current.rotation.x = -0.5;
          rightArmRef.current.rotation.x = -0.5;
          leftArmRef.current.rotation.z = 0.05;
          rightArmRef.current.rotation.z = -0.05;
        }
      } else {
        // Standing idle / coffee / chatting
        leftLegRef.current.rotation.x = THREE.MathUtils.damp(leftLegRef.current.rotation.x, 0, 10, dt);
        rightLegRef.current.rotation.x = THREE.MathUtils.damp(rightLegRef.current.rotation.x, 0, 10, dt);
        leftArmRef.current.rotation.x = Math.sin(t * 1.8) * 0.06;
        rightArmRef.current.rotation.x =
          agent.activity === 'chatting' ? -0.9 + Math.sin(t * 6) * 0.25 : -Math.sin(t * 1.8) * 0.06;
        leftArmRef.current.rotation.z = 0.06;
        rightArmRef.current.rotation.z = -0.06;
      }
    }

    if (headRef.current) {
      headRef.current.rotation.y = moving ? 0 : Math.sin(t * 1.3 + id.length) * 0.12;
    }

    // Expire speech bubble cleanly in canvas without triggering React re-renders
    const activeNow = Boolean(agent.bubbleText) && Date.now() < agent.bubbleExpiresAt;
    if (wasBubbleActiveRef.current && !activeNow) {
      wasBubbleActiveRef.current = false;
      drawAgentBillboard(
        billboard.ctx,
        512,
        256,
        cfg.name,
        cfg.roleTitle,
        STATUS_BADGE_COLOR[agent.status],
        null
      );
      billboard.tex.needsUpdate = true;
    }
  });

  return (
    <group
      ref={rootRef}
      position={[cfg.chairPosition.x, 0, cfg.chairPosition.z]}
      scale={cfg.scale}
      onClick={(e) => {
        e.stopPropagation();
        setSelectedAgent(id);
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Selection Ring on Floor */}
      {isSelected && (
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.42, 0.52, 24]} />
          <meshBasicMaterial color="#E8704A" side={THREE.DoubleSide} />
        </mesh>
      )}

      <group ref={bodyRef}>
        {/* Torso */}
        <mesh
          position={[0, 0.74, 0]}
          geometry={ROBLOX_GEOS.torso}
          material={materials.shirt}
          castShadow
        />

        {/* Head Group */}
        <group ref={headRef}>
          <mesh
            position={[0, 1.18, 0]}
            geometry={ROBLOX_GEOS.head}
            material={materials.skin}
            castShadow
          />
          {/* Eyes */}
          <mesh position={[-0.075, 1.2, 0.18]} material={materials.dark}>
            <boxGeometry args={[0.04, 0.055, 0.02]} />
          </mesh>
          <mesh position={[0.075, 1.2, 0.18]} material={materials.dark}>
            <boxGeometry args={[0.04, 0.055, 0.02]} />
          </mesh>
          {/* Friendly Smile */}
          <mesh position={[0, 1.11, 0.18]} material={materials.dark}>
            <boxGeometry args={[0.11, 0.022, 0.02]} />
          </mesh>
          <RoleAccessories id={id} accentColor={cfg.color} />
        </group>

        {/* Left Arm (Pivot at shoulder Y = 0.94) */}
        <group ref={leftArmRef} position={[-0.33, 0.94, 0]}>
          <mesh position={[0, -0.2, 0]} geometry={ROBLOX_GEOS.limb} material={materials.shirt} castShadow />
          <mesh position={[0, -0.42, 0]} material={materials.skin}>
            <boxGeometry args={[0.15, 0.1, 0.15]} />
          </mesh>
        </group>

        {/* Right Arm (Pivot at shoulder Y = 0.94) */}
        <group ref={rightArmRef} position={[0.33, 0.94, 0]}>
          <mesh position={[0, -0.2, 0]} geometry={ROBLOX_GEOS.limb} material={materials.shirt} castShadow />
          <mesh position={[0, -0.42, 0]} material={materials.skin}>
            <boxGeometry args={[0.15, 0.1, 0.15]} />
          </mesh>
        </group>

        {/* Left Leg (Pivot at hip Y = 0.48) */}
        <group ref={leftLegRef} position={[-0.12, 0.48, 0]}>
          <mesh position={[0, -0.24, 0]} geometry={ROBLOX_GEOS.limb} material={materials.pants} castShadow />
        </group>

        {/* Right Leg (Pivot at hip Y = 0.48) */}
        <group ref={rightLegRef} position={[0.12, 0.48, 0]}>
          <mesh position={[0, -0.24, 0]} geometry={ROBLOX_GEOS.limb} material={materials.pants} castShadow />
        </group>
      </group>

      {/* Native 3D Billboard Nameplate & Speech Bubble */}
      <sprite position={[0, 1.98, 0]} scale={[2.45, 1.22, 1]} renderOrder={10}>
        <spriteMaterial map={billboard.tex} transparent depthWrite={false} />
      </sprite>
    </group>
  );
};
