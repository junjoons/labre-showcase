import type {
  Approval,
  Delivery,
  Message,
  Permission,
  Profile,
  Skill,
  Task,
  TaskStep,
  UserItem,
} from '../schema/index';

export interface Clock {
  now(): Date;
}

export interface LlmMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface LlmToolCall {
  id: string;
  name: string;
  input: Record<string, unknown>;
}

export interface LlmRequest {
  model: string;
  system?: string;
  messages: LlmMessage[];
  maxTokens: number;
}

export interface LlmResponse {
  text: string;
  toolCalls: LlmToolCall[];
  inputTokens: number;
  outputTokens: number;
}

export interface LlmPort {
  complete(req: LlmRequest): Promise<LlmResponse>;
}

/** ARCH 4.5 허용 동작만. js 실행·콘솔·네트워크 읽기 없음. */
export interface BrowserPort {
  navigate(url: string): Promise<void>;
  readPage(): Promise<string>;
  find(query: string): Promise<string[]>;
  leftClick(ref: string): Promise<void>;
  type(ref: string, text: string): Promise<void>;
  formInput(ref: string, value: string): Promise<void>;
  scroll(direction: 'up' | 'down', amount?: number): Promise<void>;
  screenshot(): Promise<Uint8Array>;
}

/** 주입기 전용: 에이전트에 노출하지 않는다. */
export interface BrowserOriginReader {
  currentOrigin(): Promise<string>;
}

export interface KmsPort {
  encrypt(plaintext: Uint8Array, context: Record<string, string>): Promise<Uint8Array>;
  decrypt(ciphertext: Uint8Array, context: Record<string, string>): Promise<Uint8Array>;
}

export interface Repository<T extends { id: string | number }> {
  get(id: T['id']): Promise<T | null>;
  list(filter?: Partial<T>): Promise<T[]>;
  put(row: T): Promise<void>;
  delete(id: T['id']): Promise<void>;
}

export interface Store {
  profiles: Repository<Profile & { id: string }>;
  userItems: Repository<UserItem>;
  deliveries: Repository<Delivery>;
  messages: Repository<Message>;
  tasks: Repository<Task>;
  taskSteps: Repository<TaskStep>;
  approvals: Repository<Approval>;
  permissions: Repository<Permission>;
  skills: Repository<Skill>;
}
