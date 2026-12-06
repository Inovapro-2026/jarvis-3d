import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type, ThinkingLevel, GenerateContentResponse } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY) });
});

app.post('/api/chat', async (req, res) => {
  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Chave GEMINI_API_KEY não configurada no painel Settings > Secrets.',
    });
    return;
  }

  const { message, systemInstruction, history } = req.body as {
    message: string;
    systemInstruction: string;
    history?: Array<{ role: 'user' | 'model'; text: string }>;
  };

  if (!message || typeof message !== 'string') {
    res.status(400).json({ error: 'Mensagem inválida.' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    const formattedHistory = (history ?? []).slice(-10).map((h) => ({
      role: h.role,
      parts: [{ text: h.text }],
    }));

    const chat = ai.chats.create({
      model: 'gemini-4-hydrogen',
      history: formattedHistory,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const stream = await chat.sendMessageStream({ message });
    let totalTokens = 0;

    for await (const chunk of stream) {
      const c = chunk as GenerateContentResponse;
      if (c.usageMetadata?.totalTokenCount) {
        totalTokens = c.usageMetadata.totalTokenCount;
      }
      if (c.text) {
        res.write(`data: ${JSON.stringify({ text: c.text })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true, tokens: totalTokens || 180 })}\n\n`);
    res.end();
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro ao consultar Gemini.';
    res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
    res.end();
  }
});

app.post('/api/delegate', async (req, res) => {
  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Chave GEMINI_API_KEY não configurada no painel Settings > Secrets.',
    });
    return;
  }

  const { prompt, officeContext } = req.body as {
    prompt: string;
    officeContext?: string;
  };

  if (!prompt || typeof prompt !== 'string') {
    res.status(400).json({ error: 'Prompt inválido.' });
    return;
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Contexto do escritório:\n${officeContext ?? 'Equipe completa disponível.'}\n\nPedido do usuário:\n${prompt}`,
      config: {
        systemInstruction:
          'Você é o Supervisor (Chefe) do AGENT OFFICE 3D. Responda sempre em português do Brasil, de forma objetiva, amigável e executiva. ' +
          'Se o usuário pedir para criar, pesquisar, escrever, analisar, vender, dar suporte ou configurar infraestrutura/deploy, ou mencionar qualquer agente (@coder, @research, @writer, @sales, @support, @analyst, @ops), ' +
          'quebre o pedido em 1 a 3 subtarefas claras para os agentes adequados. ' +
          'IDs válidos de agentes: "coder", "research", "writer", "sales", "support", "analyst", "ops". ' +
          'Se for apenas uma pergunta ou conversa casual sem necessidade de tarefa, retorne subtasks como array vazio [] e responda normalmente em reply.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: {
              type: Type.STRING,
              description: 'Resposta direta do Supervisor ao usuário em PT-BR (1 a 3 frases).',
            },
            subtasks: {
              type: Type.ARRAY,
              description: 'Subtarefas delegadas aos agentes especializados (0 a 3 itens).',
              items: {
                type: Type.OBJECT,
                properties: {
                  agentId: {
                    type: Type.STRING,
                    description: 'Um de: coder, research, writer, sales, support, analyst, ops',
                  },
                  title: {
                    type: Type.STRING,
                    description: 'Título curto da tarefa (máx 45 caracteres)',
                  },
                  instruction: {
                    type: Type.STRING,
                    description: 'Instrução específica para o agente executar.',
                  },
                },
                required: ['agentId', 'title', 'instruction'],
              },
            },
          },
          required: ['reply', 'subtasks'],
        },
      },
    });

    const jsonText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(jsonText);
    const tokens = response.usageMetadata?.totalTokenCount ?? 220;
    res.json({ ...parsed, tokens });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro na delegação Gemini.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/agent-task', async (req, res) => {
  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Chave GEMINI_API_KEY não configurada no painel Settings > Secrets.',
    });
    return;
  }

  const { systemInstruction, taskTitle, instruction } = req.body as {
    systemInstruction: string;
    taskTitle: string;
    instruction: string;
  };

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Tarefa: ${taskTitle}\nInstrução: ${instruction}\n\nEntregue um resultado prático, conciso e realista em português do Brasil (máximo 4 linhas ou um pequeno trecho de código/relatório).`,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const tokens = response.usageMetadata?.totalTokenCount ?? 260;
    res.json({
      output: (response.text ?? 'Entrega concluída com sucesso.').trim(),
      tokens,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro ao executar tarefa do agente.';
    res.status(500).json({ error: msg });
  }
});

async function startServer() {
  const port = 3000;

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`AGENT OFFICE 3D server running on http://0.0.0.0:${port}`);
  });
}

startServer();
