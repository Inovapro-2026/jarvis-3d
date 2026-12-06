import React, { useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock,
  Layers,
  ListTodo,
  MessageSquare,
  RotateCcw,
  Settings,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AGENT_CONFIGS,
  AGENT_ORDER,
  useOfficeStore,
} from '../../stores/officeStore';
import type {
  AgentStatus,
  CameraPresetId,
  DayTimeMode,
  GraphicQuality,
} from '../../types/office';
import { RobloxAvatar } from './ChatPanel';

const STATUS_LABEL_PT: Record<AgentStatus, string> = {
  Working: 'Trabalhando',
  Idle: 'Livre',
  Thinking: 'Pensando',
  Delegating: 'Delegando',
  Waiting: 'Aguardando',
  Done: 'Concluído',
};

const STATUS_DOT: Record<AgentStatus, string> = {
  Working: '#E8704A',
  Idle: '#64748b',
  Thinking: '#38bdf8',
  Delegating: '#a855f7',
  Waiting: '#eab308',
  Done: '#10b981',
};

const PRESET_BUTTONS: Array<{ id: CameraPresetId; key: string; label: string }> = [
  { id: 'overview', key: '1', label: 'Geral' },
  { id: 'openspace', key: '2', label: 'Open Space' },
  { id: 'supervisor', key: '3', label: 'Supervisor' },
  { id: 'chat', key: '4', label: 'Sala Chat' },
  { id: 'lounge', key: '5', label: 'Lounge' },
  { id: 'kitchen', key: '6', label: 'Copa' },
];

export const Hud: React.FC<{ onSendMessageToAgent: (agentPrefix: string) => void }> = ({
  onSendMessageToAgent,
}) => {
  const agents = useOfficeStore((s) => s.agents);
  const tasks = useOfficeStore((s) => s.tasks);
  const logs = useOfficeStore((s) => s.logs);
  const tokensUsed = useOfficeStore((s) => s.tokensUsed);
  const contextLevel = useOfficeStore((s) => s.contextLevel);
  const demoMode = useOfficeStore((s) => s.demoMode);
  const soundEnabled = useOfficeStore((s) => s.soundEnabled);
  const activePreset = useOfficeStore((s) => s.activePreset);
  const selectedAgentId = useOfficeStore((s) => s.selectedAgentId);
  const sidebarOpen = useOfficeStore((s) => s.sidebarOpen);
  const sidebarTab = useOfficeStore((s) => s.sidebarTab);
  const settingsOpen = useOfficeStore((s) => s.settingsOpen);
  const quality = useOfficeStore((s) => s.quality);
  const timeMode = useOfficeStore((s) => s.timeMode);
  const teamSize = useOfficeStore((s) => s.teamSize);
  const language = useOfficeStore((s) => s.language);
  const whiteboardMode = useOfficeStore((s) => s.whiteboardMode);

  const setDemoMode = useOfficeStore((s) => s.setDemoMode);
  const setSoundEnabled = useOfficeStore((s) => s.setSoundEnabled);
  const setActivePreset = useOfficeStore((s) => s.setActivePreset);
  const resetCamera = useOfficeStore((s) => s.resetCamera);
  const setSelectedAgent = useOfficeStore((s) => s.setSelectedAgent);
  const openChatRoom = useOfficeStore((s) => s.openChatRoom);
  const setSidebarOpen = useOfficeStore((s) => s.setSidebarOpen);
  const setSidebarTab = useOfficeStore((s) => s.setSidebarTab);
  const setSettingsOpen = useOfficeStore((s) => s.setSettingsOpen);
  const setQuality = useOfficeStore((s) => s.setQuality);
  const setTimeMode = useOfficeStore((s) => s.setTimeMode);
  const setTeamSize = useOfficeStore((s) => s.setTeamSize);
  const setLanguage = useOfficeStore((s) => s.setLanguage);
  const cycleWhiteboardMode = useOfficeStore((s) => s.cycleWhiteboardMode);
  const triggerCompacting = useOfficeStore((s) => s.triggerCompacting);

  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );
  const [dockCollapsed, setDockCollapsed] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClockText(
        new Date().toLocaleTimeString('pt-BR', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Keyboard shortcuts 1-6 and R
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const idx = ['1', '2', '3', '4', '5', '6'].indexOf(e.key);
      if (idx !== -1) {
        setActivePreset(PRESET_BUTTONS[idx].id);
      } else if (e.key.toLowerCase() === 'r') {
        resetCamera();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setActivePreset, resetCamera]);

  const visibleAgents = AGENT_ORDER.slice(0, teamSize);
  const activeCount = visibleAgents.filter(
    (id) => agents[id].status === 'Working' || agents[id].status === 'Delegating' || agents[id].status === 'Thinking'
  ).length;
  const inProgressTasks = tasks.filter((t) => t.status === 'in_progress').length;

  const selectedCfg = selectedAgentId ? AGENT_CONFIGS[selectedAgentId] : null;
  const selectedState = selectedAgentId ? agents[selectedAgentId] : null;
  const selectedTask =
    selectedState?.currentTaskId
      ? tasks.find((t) => t.id === selectedState.currentTaskId)
      : null;

  return (
    <>
      {/* TOP BAR */}
      <header className="fixed top-3 left-3 right-3 z-30 flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl glass-panel">
        <div className="flex items-center gap-4 min-w-0">
          <span className="font-display font-bold text-sm sm:text-base tracking-tight text-white whitespace-nowrap shrink-0">
            AGENT OFFICE <span className="text-[#E8704A]">3D</span>
          </span>

          <div className="hidden lg:flex items-center gap-3 text-xs text-slate-300 font-mono tabular-nums whitespace-nowrap">
            <span className="flex items-center gap-1.5 text-slate-400">
              <Clock className="w-3.5 h-3.5 text-[#E8704A]" />
              {clockText}
            </span>
            <span className="text-slate-600">·</span>
            <span>
              Ativos <strong className="text-white">{activeCount}/{teamSize}</strong>
            </span>
            <span className="text-slate-600">·</span>
            <span>
              Tarefas <strong className="text-white">{inProgressTasks}</strong>
            </span>
            <span className="text-slate-600">·</span>
            <span>
              Tokens <strong className="text-white">{tokensUsed.toLocaleString('pt-BR')}</strong>
            </span>
            <span className="text-slate-600">·</span>
            <button
              type="button"
              onClick={triggerCompacting}
              title="Clique para compactar lixeira de contexto"
              className="flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 text-slate-400" />
              <span>Ctx {contextLevel}%</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={openChatRoom}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E8704A] hover:bg-[#d8613b] text-white text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Falar com Supervisor</span>
            <span className="sm:hidden">Chat</span>
          </button>

          <button
            type="button"
            onClick={() => setDemoMode(!demoMode)}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors cursor-pointer border ${
              demoMode
                ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            Demo {demoMode ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={() => setSoundEnabled(!soundEnabled)}
            title={soundEnabled ? 'Silenciar sons' : 'Ativar sons'}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 transition-colors cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-[#E8704A]" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            title="Configurações"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            title="Alternar painel lateral"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 transition-colors cursor-pointer"
          >
            <Users className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* RIGHT COLLAPSIBLE SIDEBAR */}
      {sidebarOpen && (
        <aside className="hidden md:flex fixed top-18 right-3 bottom-20 w-76 z-20 flex-col rounded-2xl glass-panel overflow-hidden">
          {/* Tabs */}
          <div className="flex items-center gap-1 p-1.5 bg-[#0e121b] border-b border-white/10">
            {[
              { id: 'agents', label: 'Agentes' },
              { id: 'tasks', label: 'Tarefas' },
              { id: 'logs', label: 'Eventos' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSidebarTab(tab.id as 'agents' | 'tasks' | 'logs')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  sidebarTab === tab.id
                    ? 'bg-[#E8704A] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {sidebarTab === 'agents' &&
              visibleAgents.map((id) => {
                const cfg = AGENT_CONFIGS[id];
                const st = agents[id];
                const isSel = selectedAgentId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedAgent(id)}
                    className={`w-full flex items-center gap-2.5 p-2.5 rounded-xl text-left transition-colors cursor-pointer border ${
                      isSel
                        ? 'bg-[#E8704A]/15 border-[#E8704A]/50'
                        : 'bg-white/[0.03] hover:bg-white/[0.07] border-white/5'
                    }`}
                  >
                    <RobloxAvatar sender={id} size={34} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white truncate">
                          {cfg.name}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400 shrink-0">
                          {cfg.roleTitle}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-400 truncate">
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: STATUS_DOT[st.status] }}
                        />
                        <span className="truncate">
                          {STATUS_LABEL_PT[st.status]}
                          {st.bubbleText ? ` · ${st.bubbleText}` : ''}
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  </button>
                );
              })}

            {sidebarTab === 'tasks' && (
              <div className="space-y-2">
                {tasks.map((t) => (
                  <div
                    key={t.id}
                    className="p-2.5 rounded-xl bg-white/[0.03] border border-white/8 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-white truncate">
                        {t.title}
                      </span>
                      <span
                        className={`text-[10px] font-mono shrink-0 ${
                          t.status === 'done'
                            ? 'text-emerald-400'
                            : t.status === 'in_progress'
                              ? 'text-[#E8704A]'
                              : 'text-slate-400'
                        }`}
                      >
                        {t.status === 'done'
                          ? 'Concluído'
                          : t.status === 'in_progress'
                            ? 'Em curso'
                            : 'Na fila'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 line-clamp-2">
                      @{t.assignee} · {t.output || t.instruction}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {sidebarTab === 'logs' && (
              <div className="space-y-2">
                {logs.map((log) => (
                  <div
                    key={log.id}
                    className="p-2.5 rounded-xl bg-white/[0.03] border border-white/6 text-[11px]"
                  >
                    <div className="flex items-center justify-between text-slate-500 font-mono text-[10px] mb-0.5">
                      <span style={{ color: AGENT_CONFIGS[log.agentId].color }}>
                        {AGENT_CONFIGS[log.agentId].name}
                      </span>
                      <span>
                        {new Date(log.timestamp).toLocaleTimeString('pt-BR', {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-slate-300 leading-snug">{log.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      )}

      {/* SELECTED AGENT DETAIL CARD */}
      {selectedCfg && selectedState && (
        <div className="fixed bottom-20 left-3 md:left-auto md:right-82 z-30 w-[calc(100vw-24px)] md:w-80 rounded-2xl glass-panel p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <RobloxAvatar sender={selectedCfg.id} size={42} />
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-white truncate">
                  {selectedCfg.name} · {selectedCfg.roleTitle}
                </h3>
                <p className="text-xs text-slate-400 truncate">{selectedCfg.rolePt}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedAgent(null)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-lg bg-white/[0.04]">
            <span className="text-slate-400">Status</span>
            <span className="font-medium text-white flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: STATUS_DOT[selectedState.status] }}
              />
              {STATUS_LABEL_PT[selectedState.status]}
            </span>
          </div>

          <div className="text-xs space-y-1">
            <span className="text-slate-400">Tarefa atual</span>
            <p className="text-slate-200 bg-white/[0.03] border border-white/8 rounded-lg p-2">
              {selectedTask
                ? selectedTask.title
                : selectedState.bubbleText || 'Em disponibilidade no escritório'}
            </p>
          </div>

          {selectedState.taskHistory.length > 0 && (
            <div className="text-xs space-y-1">
              <span className="text-slate-400">Última entrega</span>
              <div className="bg-white/[0.03] border border-white/8 rounded-lg p-2 max-h-24 overflow-y-auto text-[11px] text-slate-300">
                <div className="font-semibold text-emerald-400 flex items-center gap-1 mb-0.5">
                  <CheckCircle2 className="w-3 h-3" />
                  {selectedState.taskHistory[0].title}
                </div>
                {selectedState.taskHistory[0].output}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              onSendMessageToAgent(
                selectedCfg.id === 'supervisor' ? '' : `@${selectedCfg.id} `
              );
            }}
            className="w-full py-2 rounded-xl bg-[#E8704A] hover:bg-[#d8613b] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Enviar mensagem
          </button>
        </div>
      )}

      {/* BOTTOM CAMERA PRESET DOCK */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center max-w-[95vw]">
        <button
          type="button"
          onClick={() => setDockCollapsed(!dockCollapsed)}
          className="px-3 py-0.5 mb-1 rounded-t-lg glass-panel-soft text-[10px] font-medium text-slate-400 hover:text-white cursor-pointer"
        >
          {dockCollapsed ? 'Mostrar Câmeras' : 'Ocultar Controles'}
        </button>

        {!dockCollapsed && (
          <div className="flex items-center gap-1.5 px-2.5 py-2 rounded-2xl glass-panel overflow-x-auto max-w-full">
            <Camera className="w-4 h-4 text-[#E8704A] shrink-0 mx-1 hidden sm:block" />
            {PRESET_BUTTONS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setActivePreset(p.id)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activePreset === p.id && !selectedAgentId
                    ? 'bg-[#E8704A] text-white'
                    : 'bg-white/5 hover:bg-white/10 text-slate-300'
                }`}
              >
                <span className="font-mono text-[10px] opacity-65 mr-1">{p.key}</span>
                {p.label}
              </button>
            ))}

            <div className="w-px h-5 bg-white/10 mx-1 shrink-0" />

            <button
              type="button"
              onClick={cycleWhiteboardMode}
              title="Alternar modo do Quadro Branco"
              className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-slate-300 whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
            >
              <ListTodo className="w-3.5 h-3.5 text-[#E8704A]" />
              <span className="hidden sm:inline">Quadro: {whiteboardMode.toUpperCase()}</span>
            </button>

            <button
              type="button"
              onClick={resetCamera}
              title="Resetar visão (R)"
              className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-slate-300 whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Resetar</span>
            </button>
          </div>
        )}
      </div>

      {/* SETTINGS MODAL */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <div className="w-full max-w-md rounded-2xl glass-panel p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#E8704A]" />
                <h2 className="text-base font-bold text-white">Configurações do Escritório</h2>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1.5">Qualidade Gráfica</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'low', label: 'Baixa' },
                      { id: 'medium', label: 'Média' },
                      { id: 'high', label: 'Alta' },
                    ] as Array<{ id: GraphicQuality; label: string }>
                  ).map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setQuality(q.id)}
                      className={`py-2 rounded-xl font-medium cursor-pointer ${
                        quality === q.id
                          ? 'bg-[#E8704A] text-white'
                          : 'bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1.5">Ciclo Dia / Noite</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: 'auto', label: 'Auto' },
                      { id: 'morning', label: 'Manhã' },
                      { id: 'afternoon', label: 'Tarde' },
                      { id: 'night', label: 'Noite' },
                    ] as Array<{ id: DayTimeMode; label: string }>
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setTimeMode(m.id)}
                      className={`py-2 rounded-xl font-medium cursor-pointer ${
                        timeMode === m.id
                          ? 'bg-[#E8704A] text-white'
                          : 'bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-slate-400 mb-1.5">
                  <span>Tamanho do Time</span>
                  <span className="font-mono text-white">{teamSize} agentes</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={8}
                  value={teamSize}
                  onChange={(e) => setTeamSize(Number(e.target.value))}
                  className="w-full accent-[#E8704A]"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-slate-300">Idioma da Interface</span>
                <div className="flex gap-1.5">
                  {(['pt-BR', 'en'] as const).map((lng) => (
                    <button
                      key={lng}
                      type="button"
                      onClick={() => setLanguage(lng)}
                      className={`px-3 py-1.5 rounded-lg font-mono cursor-pointer ${
                        language === lng
                          ? 'bg-[#E8704A] text-white'
                          : 'bg-white/5 text-slate-300'
                      }`}
                    >
                      {lng}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-slate-300">Efeitos Sonoros (WebAudio)</span>
                <button
                  type="button"
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer ${
                    soundEnabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/5 text-slate-400'
                  }`}
                >
                  {soundEnabled ? 'Ativado' : 'Desativado'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
