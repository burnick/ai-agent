import React, { useState, useRef, useEffect } from 'react';
import { Agent, run } from '@openai/agents';
import { RealtimeAgent, RealtimeSession } from '@openai/agents/realtime';
import { Button } from './components/ui/button';

/** Chat message type */
interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

/** Transcript event type */
interface TranscriptEvent {
  speaker: 'user' | 'assistant';
  text: string;
}

/** Streamed response chunk type */
interface StreamChunk {
  output?: string;
}

const App: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceTranscription, setVoiceTranscription] = useState<string>('');

  const sessionRef = useRef<RealtimeSession | null>(null);
  const apiKey = import.meta.env.VITE_OPENAI_API_KEY as string;

  /** 🧠 STREAMING TEXT AGENT **/
  const handleSend = async (): Promise<void> => {
    if (!input.trim()) return;

    const userMsg: ChatMessage = { role: 'user', text: input };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');

    const agent = new Agent({
      name: 'Assistant',
      instructions: 'You are a helpful and concise assistant.',
    });

    // Add placeholder for streamed response
    setMessages((prev) => [...prev, { role: 'assistant', text: '' }]);

    try {
      const stream = await run(agent, input, { stream: true });

      let partial = '';
      for await (const chunk of stream as AsyncIterable<StreamChunk>) {
        if (chunk.output) {
          partial = chunk.output;
          setMessages((prev) => {
            const updated = [...prev];
            updated[updated.length - 1].text = partial;
            return updated;
          });
        }
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Unknown error occurred.';
      console.error('Text agent error:', message);

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: '⚠️ Error fetching response.' },
      ]);
    }
  };

  /** 🎙️ REALTIME VOICE AGENT **/
  const handleToggleVoice = async (): Promise<void> => {
    // Stop session if active
    if (isListening && sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
      setIsListening(false);
      setVoiceTranscription('');
      return;
    }

    const voiceAgent = new RealtimeAgent({
      name: 'Assistant',
      instructions:
        'You are a friendly conversational assistant. Speak naturally and provide helpful replies.',
    });

    const session = new RealtimeSession(voiceAgent);
    sessionRef.current = session;

    try {
      await session.connect({ apiKey });
      setIsListening(true);
      setVoiceTranscription('🎤 Listening...');

      // Typed transcription events
      session.on('transcript', (event: TranscriptEvent) => {
        const { speaker, text } = event;
        setVoiceTranscription(
          speaker === 'user' ? `🧑‍💬 ${text}` : `🤖 ${text}`
        );
      });

      // Handle close event
      (session.on)('close', () => {
        setIsListening(false);
        setVoiceTranscription('');
        sessionRef.current = null;
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Unknown connection error.';
      console.error('Voice connection failed:', message);
      setIsListening(false);
    }
  };

  /** 🧹 Cleanup voice session on unmount */
  useEffect(() => {
    return () => {
      if (sessionRef.current) {
        sessionRef.current.close();
        sessionRef.current = null;
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center p-6">
      <h1 className="text-3xl font-bold mb-6 text-center">
        AI Agent Demo (Text + Voice)
      </h1>

      {/* 💬 Text Chat Section */}
      <div className="bg-white shadow-lg rounded-lg p-4 w-full max-w-xl flex flex-col space-y-3">
        <div className="overflow-y-auto border p-3 rounded-md bg-gray-50 h-[100px] md:h-[300px]">
          {messages.map((msg, i) => msg.text ? (
            <div key={i} className={`mb-2 ${msg.role === 'user' ? 'text-right' : ''}`}>
              <span
                className={`inline-block px-3 py-2 rounded-lg ${
                  msg.role === 'user'
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-200 text-gray-900'
                }`}
              >
                {msg.text} 
              </span>
            </div>
          ) : null)}
        </div>

        <div className="p-4 border-t bg-white flex items-center gap-2">
          <input
           type="text"
          className="flex-1 p-3 border rounded-lg text-gray-900 bg-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Type your message..."
         
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          />
          <Button
            variant="default"
            className="bg-blue-600 text-white px-4 py-2 rounded-lg"
            onClick={handleSend}
          >
            Send
          </Button>
        </div>
      </div>

      {/* 🎧 Voice Section */}
      <div className="mt-6 flex flex-col items-center">
        <Button
          onClick={handleToggleVoice}
          className={`px-6 py-3 rounded-full font-semibold ${
            isListening ? 'bg-red-500' : 'bg-green-500'
          } text-white`}
        >
          {isListening ? 'Stop Voice' : 'Start Voice'}
        </Button>
        {voiceTranscription && (
          <div className="mt-3 bg-white shadow rounded p-3 w-full max-w-md text-center text-gray-700">
            {voiceTranscription}
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
