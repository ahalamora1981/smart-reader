export type Role = 'system' | 'user' | 'assistant';

export interface ChatMessage {
  role: Role;
  content: string;
}

export interface ProviderInfo {
  id: string;
  label: string;
  model: string;
  endpoint?: string;
}

export interface ProvidersResponse {
  mode: 'proxy' | 'direct';
  providers: ProviderInfo[];
}

export interface ChatRequest {
  providerId: string;
  model?: string;
  messages: ChatMessage[];
  temperature?: number;
  max_tokens?: number;
}

export class LlmError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'LlmError';
    this.status = status;
  }
}
