export type AgentId =
  | 'supervisor'
  | 'coder'
  | 'research'
  | 'writer'
  | 'sales'
  | 'support'
  | 'analyst'
  | 'ops';

export type AgentStatus =
  | 'Working'
  | 'Idle'
  | 'Thinking'
  | 'Delegating'
  | 'Waiting'
  | 'Done';

export type AgentActivity =
  | 'desk_work'
  | 'walking'
  | 'idle_stand'
  | 'coffee'
  | 'lounge'
  | 'printer'
  | 'delivering'
  | 'delegating_walk'
  | 'compacting'
  | 'celebrating'
  | 'chatting';

export type TaskStatus = 'todo' | 'in_progress' | 'done';

export interface TaskItem {
  id: string;
  title: string;
  instruction: string;
  assignee: AgentId;
  status: TaskStatus;
  output?: string;
  createdAt: number;
  completedAt?: number;
  isDemo?: boolean;
}

export interface LogEntry {
  id: string;
  timestamp: number;
  agentId: AgentId;
  message: string;
  type: 'info' | 'task' | 'done' | 'chat' | 'system';
}

export interface ChatMessage {
  id: string;
  sender: 'user' | AgentId;
  text: string;
  timestamp: number;
  isStreaming?: boolean;
}

export type CameraPresetId =
  | 'overview'
  | 'openspace'
  | 'supervisor'
  | 'chat'
  | 'lounge'
  | 'kitchen';

export type WhiteboardMode = 'kanban' | 'tasks' | 'tools' | 'org';

export type GraphicQuality = 'low' | 'medium' | 'high';

export type DayTimeMode = 'auto' | 'morning' | 'afternoon' | 'night';

export type LanguageCode = 'pt-BR' | 'en';

export interface Vec2 {
  x: number;
  z: number;
}

export interface AgentConfig {
  id: AgentId;
  name: string;
  roleTitle: string;
  rolePt: string;
  color: string;
  shirtColor: string;
  pantsColor: string;
  skinColor: string;
  deskPosition: Vec2;
  chairPosition: Vec2;
  facingAngle: number;
  scale: number;
  systemPrompt: string;
}

export interface AgentRuntimeState {
  id: AgentId;
  status: AgentStatus;
  activity: AgentActivity;
  position: Vec2;
  targetPosition: Vec2;
  waypoints: Vec2[];
  rotationY: number;
  bubbleText: string;
  bubbleExpiresAt: number;
  currentTaskId: string | null;
  lastOutput: string;
  taskHistory: Array<{ title: string; output: string; timestamp: number }>;
  isSeated: boolean;
  celebratingUntil: number;
  coffeeUntil: number;
  nextIdleMoveAt: number;
}
