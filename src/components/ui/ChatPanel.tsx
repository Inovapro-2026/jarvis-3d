import React, { useEffect, useRef, useState } from 'react';
import { Send, Trash2, X, MessageSquare } from 'lucide-react';
import { AGENT_CONFIGS, useOfficeStore } from '../../stores/officeStore';
import { handleChatSubmission } from '../../ai/agents';
import type { AgentId } from '../../types/office';

export const RobloxAvatar: React.FC<{ sender: 'user' | AgentId; size?: number }> = ({
  sender,
  size = 32,
}) => {
  if (sender === 'user') {
    return (
      <div
        className="rounded-lg bg-slate-700 border border-white/15 flex items-center justify-center shrink-0 text-xs font-bold text-white"
        style={{ width: size, height: size }}
      >
        EU
      </div>
    );
  }
  const cfg = AGENT_CONFIGS[sender];
  return (
    <div
      className="rounded-lg border border-white/15 flex items-center justify-center shrink-0 overflow-hidden"
      style={{ width: size, height: size, backgroundColor: `${cfg.color}28` }}
      title={`${cfg.name} (${cfg.roleTitle})`}
    >
      <svg viewBox="0 0 32 32" width={size - 4} height={size - 4}>
        {/* Torso */}
        <rect x="7" y="19" width="18" height="11" rx="2.5" fill={cfg.shirtColor} />
        {/* Head */}
        <rect x="9" y="5" width="14" height="13" rx="3" fill={cfg.skinColor} />
        {/* Eyes */}
        <rect x="12" y="10" width="2.2" height="2.6" rx="0.5" fill="#111827" />
        <rect x="17.8" y="10" width="2.2" height="2.6" rx="0.5" fill="#111827" />
        {/* Smile */}
        <rect x="13" y="14.5" width="6" height="1.3" rx="0.6" fill="#111827" />
        {/* Role Crown / Accent */}
        {sender === 'supervisor' && (
          <polygon points="10,5 12,1.5 16,4 20,1.5 22,5" fill="#fbbf24" />
        )}
        {sender === 'ops' && (
          <path d="M8 7 C8 3, 24 3, 24 7 Z" fill="#facc15" />
        )}
        {sender === 'writer' && (
          <ellipse cx="16" cy="5" rx="8" ry="2.2" fill="#0f766e" />
        )}
      </svg>
    </div>
  );
};

export const ChatPanel: React.FC<{
  draftPrefix?: string;
  onConsumeDraft?: () => void;
}> = ({ draftPrefix, onConsumeDraft }) => {
  const isChatOpen = useOfficeStore((s) => s.isChatOpen);
  const setChatOpen = useOfficeStore((s) => s.setChatOpen);
  const chatMessages = useOfficeStore((s) => s.chatMessages);
  const isChatTyping = useOfficeStore((s) => s.isChatTyping);
  const typingAgentId = useOfficeStore((s) => s.typingAgentId);
  const clearChat = useOfficeStore((s) => s.clearChat);

  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (draftPrefix) {
      setInput(draftPrefix);
      onConsumeDraft?.();
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [draftPrefix, onConsumeDraft]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isChatTyping, isChatOpen]);

  if (!isChatOpen) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput('');
    await handleChatSubmission(text);
  };

  const quickCommands = [
    { label: '/agentes', value: '/agentes', sendImmediately: true },
    { label: '/status', value: '/status', sendImmediately: true },
    { label: '/tarefa', value: '/tarefa ', sendImmediately: false },
    { label: '@coder', value: '@coder ', sendImmediately: false },
    { label: '@research', value: '@research ', sendImmediately: false },
  ];

  const typingName = typingAgentId ? AGENT_CONFIGS[typingAgentId].name : 'Supervisor';

  return (
    <div className="fixed inset-0 md:inset-auto md:top-16 md:left-4 md:bottom-20 md:w-[410px] z-40 flex flex-col glass-panel md:rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-[#10141e]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#E8704A]/20 border border-[#E8704A]/40 flex items-center justify-center shrink-0">
            <MessageSquare className="w-4 h-4 text-[#E8704A]" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-white truncate">
              Sala de Chat · Supervisor
            </h2>
            <p className="text-[11px] text-slate-400 truncate">
              Delegue tarefas ao vivo ou fale com @agente
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={clearChat}
            title="Limpar conversa"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setChatOpen(false)}
            title="Fechar chat"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
        {chatMessages.map((msg) => {
          const isUser = msg.sender === 'user';
          const senderCfg = msg.sender === 'user' ? null : AGENT_CONFIGS[msg.sender];
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : ''}`}
            >
              <RobloxAvatar sender={msg.sender} size={32} />
              <div
                className={`max-w-[78%] rounded-xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-wrap break-words ${
                  isUser
                    ? 'bg-[#E8704A] text-white'
                    : 'bg-[#171c28] border border-white/8 text-slate-100'
                }`}
              >
                {!isUser && senderCfg && (
                  <div className="flex items-center gap-1.5 mb-1 text-[11px] font-semibold">
                    <span style={{ color: senderCfg.color }}>{senderCfg.name}</span>
                    <span className="text-slate-500 font-mono text-[10px]">
                      {senderCfg.roleTitle}
                    </span>
                  </div>
                )}
                <span>{msg.text || (msg.isStreaming ? '...' : '')}</span>
              </div>
            </div>
          );
        })}

        {isChatTyping && (
          <div className="flex items-center gap-2 text-xs text-slate-400 pl-1">
            <span className="font-medium text-[#E8704A]">{typingName}</span>
            <span>está digitando…</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick Command Bar */}
      <div className="px-3 py-2 border-t border-white/8 bg-[#0e121b] flex items-center gap-1.5 overflow-x-auto">
        {quickCommands.map((cmd) => (
          <button
            key={cmd.label}
            type="button"
            onClick={() => {
              if (cmd.sendImmediately) {
                handleChatSubmission(cmd.value);
              } else {
                setInput(cmd.value);
                inputRef.current?.focus();
              }
            }}
            className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/12 text-[11px] font-mono text-slate-300 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            {cmd.label}
          </button>
        ))}
      </div>

      {/* Input Composer */}
      <form
        onSubmit={submit}
        className="p-3 border-t border-white/10 bg-[#0b0e16] flex items-center gap-2"
      >
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Peça uma tarefa ao Supervisor ou @agente..."
          className="flex-1 bg-[#161b26] border border-white/10 focus:border-[#E8704A] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-colors"
        />
        <button
          type="submit"
          disabled={!input.trim() || isChatTyping}
          className="px-3.5 py-2.5 rounded-xl bg-[#E8704A] hover:bg-[#d65f3a] disabled:opacity-40 text-white font-medium text-sm flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
