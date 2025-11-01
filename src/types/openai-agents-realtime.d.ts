// src/types/openai-agents-realtime.d.ts
declare module '@openai/agents/realtime' {
  /** Known realtime session events */
  interface RealtimeSessionEvents {
    transcript: (data: { speaker: 'user' | 'assistant'; text: string }) => void;
    close: () => void;
  }

  export class RealtimeAgent {
    constructor(config: { name: string; instructions: string });
  }

  export class RealtimeSession {
    constructor(agent: RealtimeAgent);

    /** Connects to microphone/speaker via WebRTC */
    connect(config: { apiKey: string }): Promise<void>;

    /** Cleanly close the session */
    close(): void;

    /** Event handler with full type safety */
    on<K extends keyof RealtimeSessionEvents>(
      event: K,
      handler: RealtimeSessionEvents[K]
    ): void;
  }
}
