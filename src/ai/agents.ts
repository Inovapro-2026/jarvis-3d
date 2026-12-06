import {
  AGENT_CONFIGS,
  AGENT_ORDER,
  useOfficeStore,
} from '../stores/officeStore';
import type { AgentId } from '../types/office';
import { soundEngine } from '../utils/soundEngine';

const DEMO_SCENARIOS: Array<{
  agentId: Exclude<AgentId, 'supervisor'>;
  title: string;
  instruction: string;
  output: string;
}> = [
  {
    agentId: 'coder',
    title: 'Refatorar hooks de câmera 3D',
    instruction: 'Otimizar interpolação exponential damping no loop principal.',
    output: 'Hook useCameraDamp implementado com 0 alocação por frame (60 FPS estáveis).',
  },
  {
    agentId: 'research',
    title: 'Pesquisa: agentes autônomos 2026',
    instruction: 'Mapear padrões de orquestração multi-agente com Gemini 4.',
    output: 'Relatório concluído: roteamento hierárquico reduz tokens em 34%.',
  },
  {
    agentId: 'writer',
    title: 'Copy para página de lançamento',
    instruction: 'Criar headline e pitch de produto para o Agent Office 3D.',
    output: 'Headline aprovada: "Sua equipe de IA trabalhando ao vivo diante dos seus olhos."',
  },
  {
    agentId: 'analyst',
    title: 'Análise de conversão Q4',
    instruction: 'Cruzar taxa de retenção com tempo médio de resposta.',
    output: 'Retenção subiu +18% quando respostas ocorrem abaixo de 1.5s.',
  },
  {
    agentId: 'sales',
    title: 'Proposta Enterprise TechCorp',
    instruction: 'Montar proposta comercial de 50 assentos.',
    output: 'Proposta enviada com ROI estimado em 4 meses e desconto anual de 15%.',
  },
  {
    agentId: 'support',
    title: 'Triagem fila prioritária #402',
    instruction: 'Responder dúvidas sobre integração de webhook.',
    output: '4 tickets resolvidos com CSAT médio de 4.9/5.',
  },
  {
    agentId: 'ops',
    title: 'Healthcheck cluster & GPU',
    instruction: 'Verificar uso de memória e latência nos racks.',
    output: 'Todos os 3 racks operando a 99.98% uptime, temperatura 42°C.',
  },
];

let demoInterval: number | null = null;
let idleInterval: number | null = null;

function isValidAgentId(id: string): id is Exclude<AgentId, 'supervisor'> {
  return ['coder', 'research', 'writer', 'sales', 'support', 'analyst', 'ops'].includes(id);
}

export async function dispatchTaskToAgent(
  agentId: Exclude<AgentId, 'supervisor'>,
  title: string,
  instruction: string,
  useRealGemini: boolean,
  demoOutput?: string
) {
  const store = useOfficeStore.getState();
  const cfg = AGENT_CONFIGS[agentId];

  // Check if agent is within active teamSize
  const idx = AGENT_ORDER.indexOf(agentId);
  if (idx >= store.teamSize) {
    store.addLog('supervisor', `${cfg.roleTitle} está fora do tamanho atual da equipe.`, 'info');
    return;
  }

  const taskId = store.addTask({
    title,
    instruction,
    assignee: agentId,
    status: 'todo',
    isDemo: !useRealGemini,
  });

  // 1. Supervisor visually walks near the agent's desk to delegate!
  store.updateAgentState('supervisor', { status: 'Delegating', activity: 'delegating_walk' });
  store.setAgentBubble('supervisor', `Delegando para ${cfg.roleTitle}: ${title.slice(0, 26)}`, 4000);
  store.moveAgentTo(
    'supervisor',
    { x: cfg.chairPosition.x + 0.9, z: cfg.chairPosition.z + 0.5 },
    'delegating_walk',
    'Delegating'
  );
  store.addLog('supervisor', `Delegou "${title}" para ${cfg.name} (${cfg.roleTitle}).`, 'task');

  // Agent goes to desk & prepares
  store.updateTaskStatus(taskId, 'in_progress');
  store.updateAgentState(agentId, { currentTaskId: taskId });
  store.sendAgentToDesk(agentId, 'Thinking', 'Recebendo briefing...');

  // Wait brief travel moment
  await new Promise((r) => setTimeout(r, 1800));

  // Supervisor returns to office or chat
  const supState = useOfficeStore.getState().agents.supervisor;
  if (supState.activity === 'delegating_walk') {
    useOfficeStore.getState().sendAgentToDesk('supervisor', 'Idle');
  }

  useOfficeStore.getState().updateAgentState(agentId, { status: 'Working' });
  useOfficeStore.getState().setAgentBubble(agentId, `Trabalhando: ${title.slice(0, 26)}...`, 5000);

  let finalOutput = demoOutput ?? 'Tarefa concluída com sucesso.';
  let tokens = 140;

  if (useRealGemini) {
    try {
      const res = await fetch('/api/agent-task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId,
          systemInstruction: cfg.systemPrompt,
          taskTitle: title,
          instruction,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { output: string; tokens: number };
        finalOutput = data.output;
        tokens = data.tokens || 240;
      } else {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        finalOutput = `Aviso API: ${errData.error ?? 'Falha na resposta Gemini.'}`;
      }
    } catch {
      finalOutput = 'Erro de conexão ao consultar Gemini.';
    }
  } else {
    // Simulated thinking/typing time in demo mode
    await new Promise((r) => setTimeout(r, 3400 + Math.random() * 2000));
  }

  const latest = useOfficeStore.getState();
  latest.updateTaskStatus(taskId, 'done', finalOutput);
  latest.addTokens(tokens);
  latest.addLog(agentId, `Concluiu "${title}": ${finalOutput.slice(0, 90)}`, 'done');
  soundEngine.playNotification();

  // Celebrate & record history
  const prevHistory = latest.agents[agentId].taskHistory;
  latest.updateAgentState(agentId, {
    status: 'Done',
    activity: 'celebrating',
    currentTaskId: null,
    lastOutput: finalOutput,
    celebratingUntil: Date.now() + 2400,
    taskHistory: [{ title, output: finalOutput, timestamp: Date.now() }, ...prevHistory.slice(0, 9)],
  });
  latest.setAgentBubble(agentId, 'Tarefa concluída! Imprimindo...', 4000);

  // If real user task, also report back in chat!
  if (useRealGemini) {
    latest.addChatMessage({
      sender: agentId,
      text: `Entrega "${title}":\n${finalOutput}`,
    });
  }

  // Walk to printer after brief celebration
  setTimeout(() => {
    const cur = useOfficeStore.getState().agents[agentId];
    if (!cur.currentTaskId) {
      useOfficeStore.getState().sendAgentToPrinter(agentId, title);
    }
  }, 2500);
}

export async function handleChatSubmission(rawInput: string) {
  const input = rawInput.trim();
  if (!input) return;

  const store = useOfficeStore.getState();
  store.addChatMessage({ sender: 'user', text: input });

  // Slash commands
  if (input.startsWith('/')) {
    const parts = input.slice(1).trim().split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts.slice(1).join(' ');

    if (cmd === 'agentes') {
      const list = AGENT_ORDER.map((id) => {
        const c = AGENT_CONFIGS[id];
        const a = store.agents[id];
        return `• @${id} (${c.name} - ${c.rolePt}): ${a.status}`;
      }).join('\n');
      store.addChatMessage({ sender: 'supervisor', text: `Equipe do escritório:\n${list}` });
      return;
    }

    if (cmd === 'status') {
      const working = AGENT_ORDER.filter((id) => store.agents[id].status === 'Working').length;
      const todo = store.tasks.filter((t) => t.status === 'todo').length;
      const inProg = store.tasks.filter((t) => t.status === 'in_progress').length;
      const done = store.tasks.filter((t) => t.status === 'done').length;
      store.addChatMessage({
        sender: 'supervisor',
        text: `Status do Escritório:\n• Agentes trabalhando: ${working}/${store.teamSize}\n• Tarefas: ${todo} a fazer · ${inProg} em andamento · ${done} concluídas\n• Tokens: ${store.tokensUsed} (Contexto: ${store.contextLevel}%)`,
      });
      return;
    }

    if (cmd === 'demo') {
      const next = arg.toLowerCase() === 'on' ? true : arg.toLowerCase() === 'off' ? false : !store.demoMode;
      store.setDemoMode(next);
      store.addChatMessage({
        sender: 'supervisor',
        text: next ? 'Modo Demo ativado! A equipe gerará atividades automaticamente.' : 'Modo Demo desativado. Agora apenas suas tarefas serão executadas.',
      });
      return;
    }

    if (cmd === 'tarefa' && arg) {
      await orchestrateWithSupervisor(arg);
      return;
    }
  }

  // Direct @agent mention (e.g. "@coder crie uma função...")
  const mentionMatch = input.match(/^@([a-zA-Z]+)\s+([\s\S]+)/);
  if (mentionMatch) {
    const target = mentionMatch[1].toLowerCase();
    const promptBody = mentionMatch[2].trim();
    if (isValidAgentId(target)) {
      await directChatWithAgent(target, promptBody);
      return;
    }
  }

  await orchestrateWithSupervisor(input);
}

async function directChatWithAgent(agentId: Exclude<AgentId, 'supervisor'>, message: string) {
  const store = useOfficeStore.getState();
  const cfg = AGENT_CONFIGS[agentId];
  store.setChatTyping(true, agentId);
  store.setAgentBubble(agentId, 'Respondendo no chat...', 4000);

  const msgId = store.addChatMessage({
    sender: agentId,
    text: '',
    isStreaming: true,
  });

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        systemInstruction: cfg.systemPrompt,
      }),
    });

    if (!res.ok || !res.body) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      store.updateChatMessage(msgId, err.error ?? 'Erro ao conectar com o agente.', false);
      store.setChatTyping(false);
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let accumulated = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      const chunkStr = decoder.decode(value, { stream: true });
      const lines = chunkStr.split('\n');
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const payload = JSON.parse(line.slice(6)) as { text?: string; done?: boolean; tokens?: number; error?: string };
        if (payload.error) {
          accumulated = payload.error;
        } else if (payload.text) {
          accumulated += payload.text;
          store.updateChatMessage(msgId, accumulated, true);
        }
        if (payload.done && payload.tokens) {
          store.addTokens(payload.tokens);
        }
      }
    }

    store.updateChatMessage(msgId, accumulated || 'Pronto!', false);
    store.setAgentBubble(agentId, accumulated.slice(0, 60), 4500);
    store.addLog(agentId, `Respondeu diretamente no chat.`, 'chat');

    // If the message looks like an actionable task, also dispatch it visually!
    if (message.length > 14 && /cri|faz|gera|escrev|analis|pesquis|config|build|code|crie|faça/i.test(message)) {
      dispatchTaskToAgent(agentId, message.slice(0, 42), message, false, accumulated.slice(0, 120));
    }
  } catch {
    store.updateChatMessage(msgId, 'Falha de rede ao falar com o agente.', false);
  } finally {
    store.setChatTyping(false);
  }
}

async function orchestrateWithSupervisor(prompt: string) {
  const store = useOfficeStore.getState();
  store.setChatTyping(true, 'supervisor');
  store.updateAgentState('supervisor', { status: 'Thinking' });
  store.setAgentBubble('supervisor', 'Analisando seu pedido...', 4000);

  // First try structured delegation to know whether subtasks should be spawned
  try {
    const officeContext = AGENT_ORDER.map(
      (id) => `${id}: ${AGENT_CONFIGS[id].rolePt} (${store.agents[id].status})`
    ).join('\n');

    const delRes = await fetch('/api/delegate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, officeContext }),
    });

    if (delRes.ok) {
      const data = (await delRes.json()) as {
        reply: string;
        subtasks: Array<{ agentId: string; title: string; instruction: string }>;
        tokens?: number;
      };

      store.addTokens(data.tokens ?? 200);
      store.addChatMessage({ sender: 'supervisor', text: data.reply });
      store.setAgentBubble('supervisor', data.reply.slice(0, 65), 5000);
      store.addLog('supervisor', `Chat: "${prompt.slice(0, 50)}"`, 'chat');
      store.setChatTyping(false);
      store.updateAgentState('supervisor', { status: 'Idle' });

      if (Array.isArray(data.subtasks) && data.subtasks.length > 0) {
        data.subtasks.forEach((sub, idx) => {
          const aid = sub.agentId?.toLowerCase();
          if (aid && isValidAgentId(aid)) {
            setTimeout(() => {
              dispatchTaskToAgent(aid, sub.title, sub.instruction, true);
            }, idx * 900);
          }
        });
      }
      return;
    }

    // Fallback to streaming chat if /delegate returns non-ok (e.g. missing key -> display clear message)
    const errBody = (await delRes.json().catch(() => ({}))) as { error?: string };
    if (delRes.status === 503 && errBody.error) {
      store.addChatMessage({
        sender: 'supervisor',
        text: `${errBody.error}\nDica: Enquanto isso, você pode usar "/demo on" para simular tarefas visuais no escritório.`,
      });
      store.setChatTyping(false);
      store.updateAgentState('supervisor', { status: 'Idle' });
      return;
    }

    throw new Error(errBody.error ?? 'Falha na delegação');
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erro ao consultar Supervisor.';
    store.addChatMessage({ sender: 'supervisor', text: `Não foi possível processar: ${msg}` });
    store.setChatTyping(false);
    store.updateAgentState('supervisor', { status: 'Idle' });
  }
}

export function startOfficeSimulation() {
  if (demoInterval !== null) return;

  // Periodic Demo Task Dispatcher (every 9s when demoMode is ON)
  demoInterval = window.setInterval(() => {
    const store = useOfficeStore.getState();
    if (!store.demoMode || store.isCompacting) return;

    // Pick an idle specialist within active teamSize
    const candidates = AGENT_ORDER.slice(1, store.teamSize).filter((id) => {
      const a = store.agents[id];
      return !a.currentTaskId && a.status !== 'Working' && a.status !== 'Thinking';
    });

    if (candidates.length === 0) return;
    const chosenId = candidates[Math.floor(Math.random() * candidates.length)] as Exclude<
      AgentId,
      'supervisor'
    >;

    const matchingScenarios = DEMO_SCENARIOS.filter((s) => s.agentId === chosenId);
    const scenario =
      matchingScenarios[Math.floor(Math.random() * matchingScenarios.length)] ??
      DEMO_SCENARIOS[0];

    dispatchTaskToAgent(chosenId, scenario.title, scenario.instruction, false, scenario.output);
  }, 8500);

  // Autonomous idle movement (coffee, lounge, back to desk)
  idleInterval = window.setInterval(() => {
    const store = useOfficeStore.getState();
    const now = Date.now();
    AGENT_ORDER.slice(1, store.teamSize).forEach((id) => {
      const a = store.agents[id];
      if (a.currentTaskId || a.status === 'Working' || a.status === 'Thinking') return;
      if (now < a.nextIdleMoveAt) return;

      const roll = Math.random();
      if (roll < 0.35) {
        store.sendAgentToCoffee(id);
      } else if (roll < 0.72) {
        store.sendAgentToLounge(id);
      } else {
        store.sendAgentToDesk(id, 'Idle');
      }
      store.updateAgentState(id, { nextIdleMoveAt: now + 11000 + Math.random() * 9000 });
    });
  }, 3500);
}

export function stopOfficeSimulation() {
  if (demoInterval !== null) {
    clearInterval(demoInterval);
    demoInterval = null;
  }
  if (idleInterval !== null) {
    clearInterval(idleInterval);
    idleInterval = null;
  }
}
