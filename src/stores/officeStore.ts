import { create } from 'zustand';
import type {
  AgentActivity,
  AgentConfig,
  AgentId,
  AgentRuntimeState,
  AgentStatus,
  CameraPresetId,
  ChatMessage,
  DayTimeMode,
  GraphicQuality,
  LanguageCode,
  LogEntry,
  TaskItem,
  TaskStatus,
  Vec2,
  WhiteboardMode,
} from '../types/office';
import { findPath } from '../utils/pathfinding';
import { soundEngine } from '../utils/soundEngine';

export const AGENT_CONFIGS: Record<AgentId, AgentConfig> = {
  supervisor: {
    id: 'supervisor',
    name: 'Atlas',
    roleTitle: 'SUPERVISOR',
    rolePt: 'Supervisor Chefe',
    color: '#E8704A',
    shirtColor: '#1e2433',
    pantsColor: '#111622',
    skinColor: '#f1c29b',
    deskPosition: { x: -10.3, z: -6.4 },
    chairPosition: { x: -10.2, z: -7.35 },
    facingAngle: 0,
    scale: 1.12,
    systemPrompt:
      'Você é Atlas, o Supervisor Chefe do AGENT OFFICE 3D. Você coordena uma equipe de 7 agentes de IA (Coder, Research, Writer, Sales, Support, Analyst e Ops). Responda sempre de forma clara, executiva e em português do Brasil.',
  },
  coder: {
    id: 'coder',
    name: 'Koda',
    roleTitle: 'CODER',
    rolePt: 'Engenheiro de Software',
    color: '#6366f1',
    shirtColor: '#4338ca',
    pantsColor: '#1e293b',
    skinColor: '#e8b490',
    deskPosition: { x: -10.2, z: 1.4 },
    chairPosition: { x: -10.2, z: 2.35 },
    facingAngle: Math.PI,
    scale: 1,
    systemPrompt:
      'Você é Koda (Coder), engenheiro de software sênior especializado em TypeScript, React, APIs e arquitetura limpa. Responda de forma objetiva e técnica em português do Brasil.',
  },
  research: {
    id: 'research',
    name: 'Iris',
    roleTitle: 'RESEARCH',
    rolePt: 'Pesquisadora IA',
    color: '#0ea5e9',
    shirtColor: '#e2e8f0',
    pantsColor: '#334155',
    skinColor: '#f5cfa8',
    deskPosition: { x: -6.6, z: 1.4 },
    chairPosition: { x: -6.6, z: 2.35 },
    facingAngle: Math.PI,
    scale: 1,
    systemPrompt:
      'Você é Iris (Research), especialista em pesquisa estratégica, benchmarks, tendências de mercado e síntese de conhecimento. Responda em português do Brasil.',
  },
  writer: {
    id: 'writer',
    name: 'Caio',
    roleTitle: 'WRITER',
    rolePt: 'Redator & Conteúdo',
    color: '#14b8a6',
    shirtColor: '#0f766e',
    pantsColor: '#1f2937',
    skinColor: '#d99e78',
    deskPosition: { x: -3.0, z: 1.4 },
    chairPosition: { x: -3.0, z: 2.35 },
    facingAngle: Math.PI,
    scale: 1,
    systemPrompt:
      'Você é Caio (Writer), redator criativo e copywriter técnico, especialista em documentação, posts e storytelling de produto. Responda em português do Brasil.',
  },
  analyst: {
    id: 'analyst',
    name: 'Nora',
    roleTitle: 'ANALYST',
    rolePt: 'Analista de Dados',
    color: '#3b82f6',
    shirtColor: '#1d4ed8',
    pantsColor: '#1e293b',
    skinColor: '#eac09d',
    deskPosition: { x: 0.6, z: 1.4 },
    chairPosition: { x: 0.6, z: 2.35 },
    facingAngle: Math.PI,
    scale: 1,
    systemPrompt:
      'Você é Nora (Analyst), analista de dados e BI focada em métricas, KPIs, funis e projeções financeiras. Responda em português do Brasil.',
  },
  sales: {
    id: 'sales',
    name: 'Bruno',
    roleTitle: 'SALES',
    rolePt: 'Executivo de Vendas',
    color: '#f59e0b',
    shirtColor: '#cbd5e1',
    pantsColor: '#475569',
    skinColor: '#c98b63',
    deskPosition: { x: -10.2, z: 5.4 },
    chairPosition: { x: -10.2, z: 6.35 },
    facingAngle: Math.PI,
    scale: 1,
    systemPrompt:
      'Você é Bruno (Sales), executivo comercial focado em propostas B2B, pitches de alto impacto e qualificação de leads. Responda em português do Brasil.',
  },
  support: {
    id: 'support',
    name: 'Lia',
    roleTitle: 'SUPPORT',
    rolePt: 'Suporte & Sucesso',
    color: '#06b6d4',
    shirtColor: '#0891b2',
    pantsColor: '#1e293b',
    skinColor: '#f3c6a5',
    deskPosition: { x: -6.6, z: 5.4 },
    chairPosition: { x: -6.6, z: 6.35 },
    facingAngle: Math.PI,
    scale: 1,
    systemPrompt:
      'Você é Lia (Support), especialista em atendimento ao cliente, triagem rápida de chamados e resolução empática. Responda em português do Brasil.',
  },
  ops: {
    id: 'ops',
    name: 'Téo',
    roleTitle: 'OPS',
    rolePt: 'Engenheiro DevOps',
    color: '#eab308',
    shirtColor: '#374151',
    pantsColor: '#111827',
    skinColor: '#d49972',
    deskPosition: { x: -3.0, z: 5.4 },
    chairPosition: { x: -3.0, z: 6.35 },
    facingAngle: Math.PI,
    scale: 1,
    systemPrompt:
      'Você é Téo (Ops), engenheiro de infraestrutura, SRE e automação em nuvem, guardião dos servidores e deploys. Responda em português do Brasil.',
  },
};

export const AGENT_ORDER: AgentId[] = [
  'supervisor',
  'coder',
  'research',
  'writer',
  'analyst',
  'sales',
  'support',
  'ops',
];

// High-frequency live 3D coordinates updated inside useFrame without triggering React renders
export const agentLivePositions: Record<
  AgentId,
  { x: number; z: number; rotationY: number; isMoving: boolean }
> = {
  supervisor: { x: -10.2, z: -7.35, rotationY: 0, isMoving: false },
  coder: { x: -10.2, z: 2.35, rotationY: Math.PI, isMoving: false },
  research: { x: -6.6, z: 2.35, rotationY: Math.PI, isMoving: false },
  writer: { x: -3.0, z: 2.35, rotationY: Math.PI, isMoving: false },
  analyst: { x: 0.6, z: 2.35, rotationY: Math.PI, isMoving: false },
  sales: { x: -10.2, z: 6.35, rotationY: Math.PI, isMoving: false },
  support: { x: -6.6, z: 6.35, rotationY: Math.PI, isMoving: false },
  ops: { x: -3.0, z: 6.35, rotationY: Math.PI, isMoving: false },
};

const LOUNGE_SPOTS: Vec2[] = [
  { x: 7.4, z: 5.8 },
  { x: 8.6, z: 5.6 },
  { x: 6.2, z: 3.6 },
  { x: 10.6, z: 4.4 },
  { x: 4.8, z: 6.6 },
];

const COFFEE_SPOT: Vec2 = { x: 3.2, z: -6.6 };
const PRINTER_SPOT: Vec2 = { x: 2.6, z: 4.2 };
const CONTEXT_BIN_SPOT: Vec2 = { x: -5.0, z: -2.8 };
const CHAT_ROOM_SPOT: Vec2 = { x: 4.4, z: -0.2 };

function createInitialAgents(): Record<AgentId, AgentRuntimeState> {
  const now = Date.now();
  const initialStates: Partial<Record<AgentId, AgentRuntimeState>> = {};
  AGENT_ORDER.forEach((id, idx) => {
    const cfg = AGENT_CONFIGS[id];
    const startWorking = id === 'coder' || id === 'analyst' || id === 'research';
    initialStates[id] = {
      id,
      status: id === 'supervisor' ? 'Idle' : startWorking ? 'Working' : 'Idle',
      activity: id === 'supervisor' ? 'desk_work' : startWorking ? 'desk_work' : 'idle_stand',
      position: { ...cfg.chairPosition },
      targetPosition: { ...cfg.chairPosition },
      waypoints: [],
      rotationY: cfg.facingAngle,
      bubbleText:
        id === 'supervisor'
          ? 'Monitorando operação do time'
          : startWorking
            ? 'Processando sprint atual...'
            : '',
      bubbleExpiresAt: now + 6000 + idx * 1200,
      currentTaskId: null,
      lastOutput: '',
      taskHistory: [],
      isSeated: true,
      celebratingUntil: 0,
      coffeeUntil: 0,
      nextIdleMoveAt: now + 5000 + idx * 2400,
    };
  });
  return initialStates as Record<AgentId, AgentRuntimeState>;
}

const initialTasks: TaskItem[] = [
  {
    id: 't-init-1',
    title: 'Otimizar pipeline de rendering 3D',
    instruction: 'Revisar instancing e materiais PBR.',
    assignee: 'coder',
    status: 'in_progress',
    createdAt: Date.now() - 45000,
    isDemo: true,
  },
  {
    id: 't-init-2',
    title: 'Benchmark de modelos Gemini 4',
    instruction: 'Comparar latência e qualidade das respostas.',
    assignee: 'research',
    status: 'in_progress',
    createdAt: Date.now() - 32000,
    isDemo: true,
  },
  {
    id: 't-init-3',
    title: 'Relatório de KPIs semanais',
    instruction: 'Consolidar métricas de produtividade.',
    assignee: 'analyst',
    status: 'done',
    output: 'Produtividade subiu 24% com latência média de 1.1s.',
    createdAt: Date.now() - 120000,
    completedAt: Date.now() - 15000,
    isDemo: true,
  },
  {
    id: 't-init-4',
    title: 'Roteiro de onboarding para clientes',
    instruction: 'Escrever guia rápido de boas-vindas.',
    assignee: 'writer',
    status: 'todo',
    createdAt: Date.now() - 20000,
    isDemo: true,
  },
];

interface OfficeStoreState {
  agents: Record<AgentId, AgentRuntimeState>;
  tasks: TaskItem[];
  logs: LogEntry[];
  chatMessages: ChatMessage[];
  isChatOpen: boolean;
  isChatTyping: boolean;
  typingAgentId: AgentId | null;
  selectedAgentId: AgentId | null;
  activePreset: CameraPresetId;
  cameraResetNonce: number;
  whiteboardMode: WhiteboardMode;
  clockMode: 'analog' | 'digital';
  tokensUsed: number;
  contextLevel: number;
  isCompacting: boolean;
  isPrinting: boolean;
  lastPrintedReport: string;
  coffeeActive: boolean;
  demoMode: boolean;
  quality: GraphicQuality;
  timeMode: DayTimeMode;
  teamSize: number;
  language: LanguageCode;
  soundEnabled: boolean;
  settingsOpen: boolean;
  sidebarOpen: boolean;
  sidebarTab: 'agents' | 'logs' | 'tasks';

  // Actions
  setSelectedAgent: (id: AgentId | null) => void;
  setActivePreset: (preset: CameraPresetId) => void;
  resetCamera: () => void;
  setChatOpen: (open: boolean) => void;
  openChatRoom: () => void;
  clearChat: () => void;
  addChatMessage: (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => string;
  updateChatMessage: (id: string, text: string, isStreaming?: boolean) => void;
  setChatTyping: (typing: boolean, agentId?: AgentId | null) => void;

  cycleWhiteboardMode: () => void;
  toggleClockMode: () => void;
  setDemoMode: (on: boolean) => void;
  setQuality: (q: GraphicQuality) => void;
  setTimeMode: (m: DayTimeMode) => void;
  setTeamSize: (n: number) => void;
  setLanguage: (l: LanguageCode) => void;
  setSoundEnabled: (on: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  setSidebarOpen: (open: boolean) => void;
  setSidebarTab: (tab: 'agents' | 'logs' | 'tasks') => void;

  addLog: (agentId: AgentId, message: string, type?: LogEntry['type']) => void;
  addTokens: (amount: number) => void;
  triggerCompacting: () => void;
  triggerPrinter: (reportTitle: string) => void;

  addTask: (task: Omit<TaskItem, 'id' | 'createdAt'>) => string;
  updateTaskStatus: (taskId: string, status: TaskStatus, output?: string) => void;

  setAgentBubble: (id: AgentId, text: string, durationMs?: number) => void;
  updateAgentState: (id: AgentId, patch: Partial<AgentRuntimeState>) => void;
  moveAgentTo: (
    id: AgentId,
    dest: Vec2,
    activity: AgentActivity,
    status: AgentStatus,
    facingAngle?: number
  ) => void;
  sendAgentToDesk: (id: AgentId, status?: AgentStatus, bubble?: string) => void;
  sendAgentToCoffee: (id: AgentId) => void;
  sendAgentToLounge: (id: AgentId) => void;
  sendAgentToPrinter: (id: AgentId, reportTitle: string) => void;
  completeAgentArrival: (id: AgentId) => void;
}

let uidCounter = 1;
const nextId = (prefix: string) => `${prefix}-${Date.now()}-${uidCounter++}`;

export const useOfficeStore = create<OfficeStoreState>((set, get) => ({
  agents: createInitialAgents(),
  tasks: initialTasks,
  logs: [
    {
      id: 'log-0',
      timestamp: Date.now(),
      agentId: 'supervisor',
      message: 'Escritório inicializado. Equipe pronta para receber tarefas.',
      type: 'system',
    },
  ],
  chatMessages: [
    {
      id: 'msg-welcome',
      sender: 'supervisor',
      text: 'Olá! Sou Atlas, o Supervisor do escritório. Peça qualquer tarefa aqui (ex: "Peça ao Coder para criar uma API de pagamentos") ou use @coder, @research, /tarefa, /status, /demo on|off.',
      timestamp: Date.now(),
    },
  ],
  isChatOpen: false,
  isChatTyping: false,
  typingAgentId: null,
  selectedAgentId: null,
  activePreset: 'overview',
  cameraResetNonce: 0,
  whiteboardMode: 'kanban',
  clockMode: 'analog',
  tokensUsed: 1420,
  contextLevel: 24,
  isCompacting: false,
  isPrinting: false,
  lastPrintedReport: 'KPIs_Semanais.pdf',
  coffeeActive: false,
  demoMode: true,
  quality: 'high',
  timeMode: 'auto',
  teamSize: 8,
  language: 'pt-BR',
  soundEnabled: false,
  settingsOpen: false,
  sidebarOpen: true,
  sidebarTab: 'agents',

  setSelectedAgent: (id) => set({ selectedAgentId: id }),

  setActivePreset: (preset) =>
    set({
      activePreset: preset,
      selectedAgentId: null,
    }),

  resetCamera: () =>
    set((s) => ({
      activePreset: 'overview',
      selectedAgentId: null,
      cameraResetNonce: s.cameraResetNonce + 1,
    })),

  setChatOpen: (open) => set({ isChatOpen: open }),

  openChatRoom: () => {
    const state = get();
    state.moveAgentTo('supervisor', CHAT_ROOM_SPOT, 'chatting', 'Delegating', Math.PI);
    state.setAgentBubble('supervisor', 'Indo para a Sala de Chat!', 3500);
    set({
      activePreset: 'chat',
      selectedAgentId: null,
      isChatOpen: true,
    });
  },

  clearChat: () =>
    set({
      chatMessages: [
        {
          id: nextId('msg'),
          sender: 'supervisor',
          text: 'Conversa limpa. Como posso coordenar a equipe agora?',
          timestamp: Date.now(),
        },
      ],
    }),

  addChatMessage: (msg) => {
    const id = nextId('msg');
    set((s) => ({
      chatMessages: [...s.chatMessages, { ...msg, id, timestamp: Date.now() }],
    }));
    return id;
  },

  updateChatMessage: (id, text, isStreaming) =>
    set((s) => ({
      chatMessages: s.chatMessages.map((m) =>
        m.id === id ? { ...m, text, isStreaming: isStreaming ?? m.isStreaming } : m
      ),
    })),

  setChatTyping: (typing, agentId = 'supervisor') =>
    set({ isChatTyping: typing, typingAgentId: typing ? agentId : null }),

  cycleWhiteboardMode: () =>
    set((s) => {
      const order: WhiteboardMode[] = ['kanban', 'tasks', 'tools', 'org'];
      const next = order[(order.indexOf(s.whiteboardMode) + 1) % order.length];
      soundEngine.playNotification();
      return { whiteboardMode: next };
    }),

  toggleClockMode: () =>
    set((s) => ({
      clockMode: s.clockMode === 'analog' ? 'digital' : 'analog',
    })),

  setDemoMode: (on) => {
    set({ demoMode: on });
    get().addLog(
      'supervisor',
      on ? 'Modo Demo ativado (simulação autônoma).' : 'Modo Demo desativado.',
      'system'
    );
  },

  setQuality: (quality) => set({ quality }),
  setTimeMode: (timeMode) => set({ timeMode }),
  setTeamSize: (teamSize) => set({ teamSize: Math.max(4, Math.min(8, teamSize)) }),
  setLanguage: (language) => set({ language }),
  setSoundEnabled: (soundEnabled) => {
    soundEngine.setEnabled(soundEnabled);
    set({ soundEnabled });
  },
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  setSidebarTab: (sidebarTab) => set({ sidebarTab }),

  addLog: (agentId, message, type = 'info') =>
    set((s) => ({
      logs: [
        { id: nextId('log'), timestamp: Date.now(), agentId, message, type },
        ...s.logs.slice(0, 49),
      ],
    })),

  addTokens: (amount) => {
    const prev = get();
    const nextTokens = prev.tokensUsed + amount;
    const nextContext = Math.min(100, prev.contextLevel + Math.max(4, Math.round(amount / 45)));
    set({ tokensUsed: nextTokens, contextLevel: nextContext });
    if (nextContext >= 85 && !prev.isCompacting) {
      get().triggerCompacting();
    }
  },

  triggerCompacting: () => {
    const state = get();
    if (state.isCompacting) return;
    set({ isCompacting: true });
    state.addLog('supervisor', 'Contexto próximo do limite — compactando lixeira!', 'system');
    state.setAgentBubble('supervisor', 'Hora de compactar o contexto!', 4000);
    state.moveAgentTo('supervisor', CONTEXT_BIN_SPOT, 'compacting', 'Working', 0);
  },

  triggerPrinter: (reportTitle) => {
    soundEngine.playPrinter();
    set({ isPrinting: true, lastPrintedReport: reportTitle });
    setTimeout(() => {
      set({ isPrinting: false });
    }, 3200);
  },

  addTask: (task) => {
    const id = nextId('task');
    set((s) => ({
      tasks: [{ ...task, id, createdAt: Date.now() }, ...s.tasks.slice(0, 24)],
    }));
    return id;
  },

  updateTaskStatus: (taskId, status, output) =>
    set((s) => ({
      tasks: s.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status,
              output: output ?? t.output,
              completedAt: status === 'done' ? Date.now() : t.completedAt,
            }
          : t
      ),
    })),

  setAgentBubble: (id, text, durationMs = 4500) =>
    set((s) => ({
      agents: {
        ...s.agents,
        [id]: {
          ...s.agents[id],
          bubbleText: text,
          bubbleExpiresAt: Date.now() + durationMs,
        },
      },
    })),

  updateAgentState: (id, patch) =>
    set((s) => ({
      agents: {
        ...s.agents,
        [id]: { ...s.agents[id], ...patch },
      },
    })),

  moveAgentTo: (id, dest, activity, status, facingAngle) => {
    const live = agentLivePositions[id];
    const waypoints = findPath({ x: live.x, z: live.z }, dest);
    set((s) => ({
      agents: {
        ...s.agents,
        [id]: {
          ...s.agents[id],
          activity,
          status,
          targetPosition: dest,
          waypoints,
          isSeated: false,
          rotationY: facingAngle ?? s.agents[id].rotationY,
        },
      },
    }));
  },

  sendAgentToDesk: (id, status = 'Working', bubble) => {
    const cfg = AGENT_CONFIGS[id];
    get().moveAgentTo(id, cfg.chairPosition, 'desk_work', status, cfg.facingAngle);
    if (bubble) {
      get().setAgentBubble(id, bubble, 5000);
    }
  },

  sendAgentToCoffee: (id) => {
    const jitter = {
      x: COFFEE_SPOT.x + (Math.random() - 0.5) * 0.7,
      z: COFFEE_SPOT.z + (Math.random() - 0.5) * 0.5,
    };
    get().moveAgentTo(id, jitter, 'coffee', 'Idle', Math.PI);
    get().setAgentBubble(id, 'Buscando um café...', 4000);
  },

  sendAgentToLounge: (id) => {
    const spot = LOUNGE_SPOTS[Math.floor(Math.random() * LOUNGE_SPOTS.length)];
    get().moveAgentTo(id, spot, 'lounge', 'Idle', Math.random() * Math.PI * 2);
    get().setAgentBubble(id, 'Pausa rápida no lounge', 3800);
  },

  sendAgentToPrinter: (id, reportTitle) => {
    get().moveAgentTo(id, PRINTER_SPOT, 'printer', 'Done', Math.PI / 2);
    get().setAgentBubble(id, `Imprimindo: ${reportTitle.slice(0, 22)}`, 4000);
  },

  completeAgentArrival: (id) => {
    const s = get();
    const agent = s.agents[id];
    const cfg = AGENT_CONFIGS[id];

    if (agent.activity === 'desk_work') {
      set((st) => ({
        agents: {
          ...st.agents,
          [id]: {
            ...st.agents[id],
            waypoints: [],
            isSeated: true,
            rotationY: cfg.facingAngle,
          },
        },
      }));
    } else if (agent.activity === 'coffee') {
      set((st) => ({
        coffeeActive: true,
        agents: {
          ...st.agents,
          [id]: {
            ...st.agents[id],
            waypoints: [],
            coffeeUntil: Date.now() + 3500,
          },
        },
      }));
      setTimeout(() => {
        set({ coffeeActive: false });
        const cur = get().agents[id];
        if (cur.activity === 'coffee' && !cur.currentTaskId) {
          get().sendAgentToDesk(id, 'Idle', 'Café pronto! De volta à mesa');
        }
      }, 3600);
    } else if (agent.activity === 'compacting') {
      soundEngine.playCompact();
      get().setAgentBubble('supervisor', 'Compactando lixeira de contexto!', 3200);
      setTimeout(() => {
        set({ contextLevel: 16, isCompacting: false });
        get().addLog('supervisor', 'Lixeira de contexto compactada com sucesso (16%).', 'system');
        get().sendAgentToDesk('supervisor', 'Idle', 'Contexto limpo!');
      }, 1800);
    } else if (agent.activity === 'printer') {
      get().triggerPrinter(agent.lastOutput || 'Relatório Executivo');
      setTimeout(() => {
        const cur = get().agents[id];
        if (cur.activity === 'printer') {
          get().sendAgentToDesk(id, 'Idle');
        }
      }, 2800);
    } else {
      set((st) => ({
        agents: {
          ...st.agents,
          [id]: {
            ...st.agents[id],
            waypoints: [],
          },
        },
      }));
    }
  },
}));
