export interface TtsOptions {
  model?: string;
  voice?: string;
  responseFormat?: string;
  speed?: number;
}

export interface TtsProvider {
  synthesize(text: string, options?: TtsOptions): Promise<Buffer>;
}

export type TtsProviderType = 'openai' | 'google' | 'mock' | 'elevenlabs';
