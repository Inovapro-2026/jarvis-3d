import * as THREE from 'three';
import type { TaskItem, WhiteboardMode } from '../types/office';

export function createWoodFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#8b6343';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  const tones = ['#8f6646', '#835b3d', '#966d4c', '#7c5538', '#8b6242'];
  for (let row = 0; row < 8; row++) {
    const offset = (row % 2) * 128;
    for (let col = -1; col < 3; col++) {
      const x = col * 256 + offset;
      const y = row * plankH;
      ctx.fillStyle = tones[(row * 3 + col + 4) % tones.length];
      ctx.fillRect(x, y, 254, plankH - 2);

      // Subtle wood grain
      ctx.strokeStyle = 'rgba(42, 24, 12, 0.14)';
      ctx.lineWidth = 1;
      for (let g = 0; g < 6; g++) {
        const gy = y + 8 + g * 9;
        ctx.beginPath();
        ctx.moveTo(x + 4, gy);
        ctx.bezierCurveTo(x + 80, gy + 2, x + 170, gy - 2, x + 250, gy);
        ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(30, 18, 10, 0.32)';
    ctx.fillRect(0, (row + 1) * plankH - 2, 512, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCarpetTexture(baseHex = '#2a303c'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 4) {
    for (let x = 0; x < 256; x += 4) {
      const alpha = ((x * 7 + y * 13) % 11) * 0.012;
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, 128, 128);
  ctx.strokeRect(128, 128, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTileTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#333b48';
  ctx.fillRect(0, 0, 256, 256);

  const size = 64;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#3e4756' : '#353d4b';
      ctx.fillRect(c * size + 2, r * size + 2, size - 4, size - 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function drawMonitorScreen(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  variant: 'code' | 'chart' | 'terminal' | 'supervisor',
  phase: number
) {
  ctx.fillStyle = '#0d131f';
  ctx.fillRect(0, 0, w, h);

  // Top bar
  ctx.fillStyle = '#182234';
  ctx.fillRect(0, 0, w, 18);
  ctx.fillStyle = '#E8704A';
  ctx.fillRect(8, 6, 8, 6);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(20, 6, 8, 6);
  ctx.fillStyle = '#4ade80';
  ctx.fillRect(32, 6, 8, 6);

  if (variant === 'code' || variant === 'terminal') {
    const colors = ['#38bdf8', '#a78bfa', '#E8704A', '#4ade80', '#e2e8f0'];
    const offset = Math.floor(phase * 3) % 8;
    for (let i = 0; i < 9; i++) {
      const y = 28 + i * 13;
      const indent = ((i + offset) % 3) * 14 + 12;
      const len = 45 + (((i * 37 + offset * 19) % 7) * 20);
      ctx.fillStyle = colors[(i + offset) % colors.length];
      ctx.fillRect(indent, y, Math.min(len, w - indent - 12), 6);
    }
  } else {
    // Analytics / Supervisor chart
    ctx.strokeStyle = 'rgba(148,163,184,0.2)';
    ctx.lineWidth = 1;
    for (let g = 1; g <= 4; g++) {
      const gy = 24 + g * 24;
      ctx.beginPath();
      ctx.moveTo(12, gy);
      ctx.lineTo(w - 12, gy);
      ctx.stroke();
    }

    const bars = 7;
    const bw = (w - 36) / bars;
    for (let b = 0; b < bars; b++) {
      const val = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(phase * 1.6 + b * 0.9));
      const bh = val * (h - 46);
      ctx.fillStyle = b === 4 ? '#E8704A' : '#38bdf8';
      ctx.fillRect(18 + b * bw, h - 14 - bh, bw - 8, bh);
    }
  }
}

export function drawWhiteboardCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mode: WhiteboardMode,
  tasks: TaskItem[]
) {
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, w, h);

  // Header
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, w, 52);
  ctx.fillStyle = '#E8704A';
  ctx.fillRect(0, 48, w, 4);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  const titles: Record<WhiteboardMode, string> = {
    kanban: 'QUADRO KANBAN — FLUXO DO ESCRITÓRIO',
    tasks: 'LISTA DE TAREFAS ATIVAS',
    tools: 'USO DE FERRAMENTAS & AGENTES',
    org: 'ORGANOGRAMA — AGENT OFFICE 3D',
  };
  ctx.fillText(titles[mode], 20, 33);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '13px sans-serif';
  ctx.fillText('Clique para alternar modo', w - 185, 32);

  if (mode === 'kanban') {
    const cols: Array<{ key: 'todo' | 'in_progress' | 'done'; label: string; color: string }> = [
      { key: 'todo', label: 'A FAZER', color: '#64748b' },
      { key: 'in_progress', label: 'EM ANDAMENTO', color: '#E8704A' },
      { key: 'done', label: 'CONCLUÍDO', color: '#10b981' },
    ];
    const colW = (w - 48) / 3;
    cols.forEach((col, i) => {
      const x = 16 + i * (colW + 8);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(x, 66, colW, h - 82);
      ctx.fillStyle = col.color;
      ctx.fillRect(x, 66, colW, 28);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px sans-serif';
      const items = tasks.filter((t) => t.status === col.key);
      ctx.fillText(`${col.label} (${items.length})`, x + 10, 85);

      items.slice(0, 4).forEach((t, ti) => {
        const ty = 104 + ti * 46;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + 8, ty, colW - 16, 38);
        ctx.fillStyle = col.color;
        ctx.fillRect(x + 8, ty, 4, 38);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText(t.title.slice(0, 22), x + 18, ty + 16);
        ctx.fillStyle = '#64748b';
        ctx.font = '11px sans-serif';
        ctx.fillText(`@${t.assignee}`, x + 18, ty + 31);
      });
    });
  } else if (mode === 'tasks') {
    tasks.slice(0, 6).forEach((t, i) => {
      const y = 70 + i * 36;
      ctx.fillStyle = i % 2 === 0 ? '#f1f5f9' : '#e2e8f0';
      ctx.fillRect(20, y, w - 40, 30);
      ctx.fillStyle = t.status === 'done' ? '#10b981' : t.status === 'in_progress' ? '#E8704A' : '#64748b';
      ctx.fillRect(20, y, 10, 30);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(`${t.title.slice(0, 38)}`, 40, y + 20);
      ctx.fillStyle = '#475569';
      ctx.font = '12px sans-serif';
      ctx.fillText(`@${t.assignee} · ${t.status.toUpperCase()}`, w - 180, y + 20);
    });
  } else if (mode === 'tools') {
    const metrics = [
      { label: 'Gemini 4 Hydrogen', val: 0.88, color: '#E8704A' },
      { label: 'Code & Terminal', val: 0.74, color: '#6366f1' },
      { label: 'Search & Docs', val: 0.65, color: '#0ea5e9' },
      { label: 'CRM & Analytics', val: 0.56, color: '#10b981' },
      { label: 'Infra & Printer', val: 0.44, color: '#f59e0b' },
    ];
    metrics.forEach((m, i) => {
      const y = 78 + i * 40;
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(m.label, 24, y + 18);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(190, y, w - 230, 24);
      ctx.fillStyle = m.color;
      ctx.fillRect(190, y, (w - 230) * m.val, 24);
      ctx.fillStyle = '#0f172a';
      ctx.fillText(`${Math.round(m.val * 100)}%`, w - 65, y + 18);
    });
  } else {
    // Org chart
    const drawBox = (x: number, y: number, bw: number, label: string, sub: string, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, bw, 42);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(label, x + 8, y + 18);
      ctx.font = '11px sans-serif';
      ctx.fillText(sub, x + 8, y + 34);
    };
    drawBox(w / 2 - 80, 68, 160, 'SUPERVISOR', 'Orquestrador', '#E8704A');
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w / 2, 110);
    ctx.lineTo(w / 2, 132);
    ctx.moveTo(75, 132);
    ctx.lineTo(w - 75, 132);
    ctx.stroke();

    const row1 = [
      { l: 'CODER', s: 'Engenharia', c: '#4f46e5' },
      { l: 'RESEARCH', s: 'Pesquisa', c: '#0284c7' },
      { l: 'WRITER', s: 'Redação', c: '#0d9488' },
      { l: 'ANALYST', s: 'Dados', c: '#2563eb' },
    ];
    row1.forEach((r, i) => {
      const bx = 26 + i * 124;
      ctx.beginPath();
      ctx.moveTo(bx + 54, 132);
      ctx.lineTo(bx + 54, 146);
      ctx.stroke();
      drawBox(bx, 146, 108, r.l, r.s, r.c);
    });
    const row2 = [
      { l: 'SALES', s: 'Vendas', c: '#d97706' },
      { l: 'SUPPORT', s: 'Suporte', c: '#0891b2' },
      { l: 'OPS', s: 'Infra/DevOps', c: '#ca8a04' },
    ];
    row2.forEach((r, i) => {
      const bx = 86 + i * 128;
      drawBox(bx, 208, 112, r.l, r.s, r.c);
    });
  }
}

export function drawClockCanvas(
  ctx: CanvasRenderingContext2D,
  size: number,
  mode: 'analog' | 'digital',
  date: Date
) {
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = '#111622';
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2 - 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#E8704A';
  ctx.stroke();

  const cx = size / 2;
  const cy = size / 2;

  if (mode === 'digital') {
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    const ss = String(date.getSeconds()).padStart(2, '0');
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 38px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${hh}:${mm}`, cx, cy - 10);
    ctx.fillStyle = '#E8704A';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`${ss}s`, cx, cy + 28);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    return;
  }

  // Analog ticks
  for (let i = 0; i < 12; i++) {
    const ang = (i * Math.PI) / 6;
    const r1 = size * 0.36;
    const r2 = size * 0.42;
    ctx.strokeStyle = i % 3 === 0 ? '#E8704A' : '#94a3b8';
    ctx.lineWidth = i % 3 === 0 ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.sin(ang) * r1, cy - Math.cos(ang) * r1);
    ctx.lineTo(cx + Math.sin(ang) * r2, cy - Math.cos(ang) * r2);
    ctx.stroke();
  }

  const h = (date.getHours() % 12) + date.getMinutes() / 60;
  const m = date.getMinutes() + date.getSeconds() / 60;
  const s = date.getSeconds();

  const drawHand = (angle: number, len: number, width: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.sin(angle) * len, cy - Math.cos(angle) * len);
    ctx.stroke();
  };

  drawHand((h * Math.PI) / 6, size * 0.24, 5, '#f8fafc');
  drawHand((m * Math.PI) / 30, size * 0.33, 3.5, '#cbd5e1');
  drawHand((s * Math.PI) / 30, size * 0.37, 2, '#E8704A');

  ctx.fillStyle = '#E8704A';
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();
}

export function drawChatTerminalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#E8704A';
  ctx.fillRect(0, 0, 512, 8);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('SALA DE CHAT · SUPERVISOR', 28, 56);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '18px sans-serif';
  ctx.fillText('Clique aqui para conversar ao vivo com o Chefe', 28, 92);

  // Chat bubble preview graphics
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(28, 118, 290, 44);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '15px sans-serif';
  ctx.fillText('> Olá equipe! Qual a prioridade de hoje?', 42, 145);

  ctx.fillStyle = '#E8704A';
  ctx.fillRect(180, 178, 304, 44);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Supervisor: Delegando tarefas em tempo real!', 194, 205);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
