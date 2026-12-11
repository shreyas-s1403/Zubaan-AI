import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import {
  GoogleGenAI,
  Modality,
  Type,
  type FunctionDeclaration,
  type LiveServerMessage,
} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

const LANGUAGE_NAMES: Record<string, string> = {
  hi: 'Hindi (spoken conversational Hindi)',
  ta: 'Tamil (spoken conversational Tamil)',
  te: 'Telugu (spoken conversational Telugu)',
  bn: 'Bengali (spoken conversational Bengali)',
  en: 'Indian English (simple, warm, easy to understand)',
};

const navigateToScreenDeclaration: FunctionDeclaration = {
  name: 'navigateToScreen',
  description:
    'Navigate the Zubaan app UI directly to a requested screen when the user asks to open a page or feature (for example "open speak option", "open terms and conditions", "open read back", "open verification", "open sealed card", "open check in", "open dispute", "open wage ledger / financial dashboard", "open helper view", or "open keypad / IVR mode").',
  parameters: {
    type: Type.OBJECT,
    properties: {
      screen: {
        type: Type.STRING,
        description:
          'Target screen ID. Use: "language" (language selection / start), "deal" (speak option / speak deal / microphone recording), "terms" (terms and conditions / agreed terms / check terms), "readback" (read-back / Haan or Nahi confirmation), "verify" (4-digit code verification), "seal" (sealed evidence card / SHA-256 record), "checkin" (daily & weekly check-in tracker), "dispute" (dispute / I was not paid / settlement), "finance" (digital wage ledger / financial dashboard / cash or UPI records / PDF proof / discrepancy check), "helper" (legal-aid helper desk / complaint letter), "keypad" (feature-phone IVR & keypad simulator).',
        enum: [
          'language',
          'deal',
          'terms',
          'readback',
          'verify',
          'seal',
          'checkin',
          'dispute',
          'finance',
          'helper',
          'keypad',
        ],
      },
      reason: {
        type: Type.STRING,
        description: 'Short label of what the user asked to open.',
      },
    },
    required: ['screen'],
  },
};

const setUserLanguageDeclaration: FunctionDeclaration = {
  name: 'setUserLanguage',
  description:
    'Switch the active worker language in the app when the user asks to use Hindi, Tamil, Telugu, Bengali, or English.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      language: {
        type: Type.STRING,
        enum: ['hi', 'ta', 'te', 'bn', 'en'],
        description: 'Language code: hi, ta, te, bn, or en.',
      },
    },
    required: ['language'],
  },
};

const useSampleDealDeclaration: FunctionDeclaration = {
  name: 'useSampleDeal',
  description:
    'Open the Speak Deal screen and load the Hindi sample work agreement when the user asks to load or try the sample deal.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      scenario: {
        type: Type.STRING,
        enum: ['naka', 'domestic'],
        description: 'Optional scenario choice.',
      },
    },
  },
};

const updateDealTermsDeclaration: FunctionDeclaration = {
  name: 'updateDealTerms',
  description:
    'Record and update the Zubaan agreement dashboard fields whenever the user mentions or updates any work deal details such as work type, location/place, daily rate in rupees, number of days, advance, payday, or work timings/hours. Call this immediately whenever deal details are spoken.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      workType: {
        type: Type.STRING,
        description:
          'Type of work, e.g. Masonry, Painting, Domestic work, Site work, Office helper.',
      },
      place: {
        type: Type.STRING,
        description:
          'Work location or address, e.g. State Bank Colony, Indira Nagar.',
      },
      dailyRate: {
        type: Type.NUMBER,
        description: 'Daily pay rate in Indian Rupees, e.g. 200 or 600.',
      },
      days: {
        type: Type.NUMBER,
        description: 'Total number of work days, e.g. 10.',
      },
      advance: {
        type: Type.NUMBER,
        description: 'Advance amount in Indian Rupees, e.g. 0 or 2000.',
      },
      payday: {
        type: Type.STRING,
        description:
          'Payment schedule or payday, e.g. Every Saturday, Daily, Weekly, After 10 days.',
      },
      timings: {
        type: Type.STRING,
        description:
          'Work timings and daily hours, e.g. Flexible 10 AM to 6 PM (6 hours/day).',
      },
      spokenSummary: {
        type: Type.STRING,
        description:
          'Concise 1-sentence summary of the spoken deal details to log in the transcript.',
      },
      openTermsScreen: {
        type: Type.BOOLEAN,
        description:
          'Set to true to immediately display the updated Terms dashboard cards on screen.',
      },
    },
  },
};

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/live/status', (_req, res) => {
    const key = process.env.GEMINI_API_KEY?.trim();
    res.json({
      configured: Boolean(key && key !== 'MY_GEMINI_API_KEY'),
      model: 'gemini-3.8-live',
    });
  });

  const ttsCache = new Map<string, string>();
  app.post('/api/tts', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not set. Add GEMINI_API_KEY to your environment or .env to enable regional TTS.',
      });
      return;
    }

    const text =
      typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const lang =
      typeof req.body?.lang === 'string' ? req.body.lang.trim() : 'en';

    if (!text) {
      res.status(400).json({ error: 'Text is required for speech synthesis.' });
      return;
    }

    const cacheKey = `${lang}:${text}`;
    const cached = ttsCache.get(cacheKey);
    if (cached) {
      res.json({ audioBase64: cached, mimeType: 'audio/wav', cached: true });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        apiVersion: 'v1beta',
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const langName = LANGUAGE_NAMES[lang] || 'English';
      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text,
                speechMetadata: {
                  style: `Warm, clear native ${langName} speaker reading slowly for low-literacy listeners`,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!base64Audio) {
        res.status(502).json({ error: 'No audio returned by TTS model.' });
        return;
      }

      if (ttsCache.size >= 80) {
        const oldestKey = ttsCache.keys().next().value;
        if (oldestKey) ttsCache.delete(oldestKey);
      }
      ttsCache.set(cacheKey, base64Audio);

      res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'TTS generation failed.';
      res.status(500).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/api/live' });

  wss.on('connection', async (clientWs: WebSocket, req) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      clientWs.send(
        JSON.stringify({
          error:
            'GEMINI_API_KEY is not set. Add GEMINI_API_KEY to your environment or .env to enable Live AI Voice. All core Zubaan steps work without a key.',
        })
      );
      clientWs.close();
      return;
    }

    const reqUrl = new URL(req.url || '/api/live', `http://localhost:${PORT}`);
    const langCode = reqUrl.searchParams.get('lang') || 'en';
    const langLabel = LANGUAGE_NAMES[langCode] || LANGUAGE_NAMES.en;

    const ai = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    let closed = false;
    const sessionTerms: {
      workType?: string;
      place?: string;
      dailyRate?: number;
      days?: number;
      advance?: number;
      payday?: string;
      timings?: string;
    } = {};

    const sendJson = (payload: unknown) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    const sessionPromise = ai.live
      .connect({
        model: 'gemini-3.8-live',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          tools: [
            {
              functionDeclarations: [
                navigateToScreenDeclaration,
                setUserLanguageDeclaration,
                useSampleDealDeclaration,
                updateDealTermsDeclaration,
              ],
            },
          ],
          systemInstruction: `You are Zubaan's warm, single-voice navigator for workers and employers in India.
Speak primarily in ${langLabel}, using short, simple, everyday words suitable for people with low literacy.
Your job:
1. Explain Zubaan's features clearly when asked (speaking the deal, 20-second read-back with Haan/Nahi, 4-digit verification & sealed evidence card, daily/weekly check-ins, dispute settlement & legal-aid helper desk, and button-phone keypad mode).
2. Whenever the user asks to open or go to any page or option—such as "I want to open speak option", "open terms and conditions", "open readback", "open check-in", "open dispute", "open helper view", or "open keypad mode"—IMMEDIATELY call the navigateToScreen tool with the matching screen ID, and then briefly confirm in 1 short sentence that you opened it.
3. Whenever the user states ANY work deal details (number of days, daily pay rate, work timings/hours like "flexible 10 to 6, 6 hours/day", location/place like "State Bank Colony, Indira Nagar", work type, advance, or payday), ALWAYS call updateDealTerms IMMEDIATELY with every detail extracted (and set openTermsScreen: true unless they asked to stay elsewhere) BEFORE replying aloud. Never say you noted the terms without calling updateDealTerms.
4. After calling updateDealTerms, inspect the missingFields returned in the tool response. If any field in missingFields remains, briefly confirm the update and ask clearly for ONLY ONE missing field in your voice (for example, type of work, advance amount, or payday). Keep your reply short and calm because you are the only voice speaking to the user.
Never claim agreements are "legally binding"; describe the sealed card as evidence of what was agreed.`,
        },
        callbacks: {
          onopen: () => {
            // Connected state is sent once sessionPromise resolves so session is ready for incoming frames.
          },
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;

            if (content?.inputTranscription?.text) {
              sendJson({ inputTranscript: content.inputTranscription.text });
            }

            if (content?.outputTranscription?.text) {
              sendJson({ outputTranscript: content.outputTranscription.text });
            }

            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                sendJson({ audio: part.inlineData.data });
              }
            }

            if (content?.interrupted) {
              sendJson({ interrupted: true });
            }

            if (content?.turnComplete) {
              sendJson({ turnComplete: true });
            }

            for (const call of message.toolCall?.functionCalls ?? []) {
              sendJson({
                toolCall: {
                  id: call.id,
                  name: call.name,
                  args: call.args || {},
                },
              });

              let toolResult: Record<string, unknown> = {
                ok: true,
                executed: call.name,
                args: call.args || {},
              };

              if (call.name === 'updateDealTerms' && call.args) {
                const args = call.args as Record<string, unknown>;
                if (typeof args.workType === 'string' && args.workType.trim()) {
                  sessionTerms.workType = args.workType.trim();
                }
                if (typeof args.place === 'string' && args.place.trim()) {
                  sessionTerms.place = args.place.trim();
                }
                if (typeof args.dailyRate === 'number' && !Number.isNaN(args.dailyRate)) {
                  sessionTerms.dailyRate = args.dailyRate;
                }
                if (typeof args.days === 'number' && !Number.isNaN(args.days)) {
                  sessionTerms.days = args.days;
                }
                if (typeof args.advance === 'number' && !Number.isNaN(args.advance)) {
                  sessionTerms.advance = args.advance;
                }
                if (typeof args.payday === 'string' && args.payday.trim()) {
                  sessionTerms.payday = args.payday.trim();
                }
                if (typeof args.timings === 'string' && args.timings.trim()) {
                  sessionTerms.timings = args.timings.trim();
                }

                const missingFields: string[] = [];
                if (!sessionTerms.workType) missingFields.push('workType');
                if (!sessionTerms.place) missingFields.push('place');
                if (!sessionTerms.dailyRate) missingFields.push('dailyRate');
                if (!sessionTerms.days) missingFields.push('days');
                if (sessionTerms.advance === undefined) missingFields.push('advance');
                if (!sessionTerms.payday) missingFields.push('payday');

                toolResult = {
                  ok: true,
                  updatedTerms: sessionTerms,
                  missingFields,
                };
              }

              sessionPromise
                .then((session) => {
                  if (session && !closed) {
                    session.sendToolResponse({
                      functionResponses: [
                        {
                          id: call.id,
                          name: call.name,
                          response: toolResult,
                        },
                      ],
                    });
                  }
                })
                .catch(() => {});
            }
          },
          onerror: (err: { message?: string }) => {
            sendJson({
              error:
                err?.message ||
                'Gemini Live connection error. Check your API key in Settings > Secrets.',
            });
          },
          onclose: (ev?: { code?: number; reason?: string }) => {
            if (!closed) {
              if (ev?.code && ev.code !== 1000 && ev.reason) {
                sendJson({ error: ev.reason });
              }
              sendJson({ closed: true });
            }
          },
        },
      })
      .then((session) => {
        if (closed) {
          try {
            session.close();
          } catch {
            // ignore
          }
          return null;
        }
        sendJson({ connected: true, lang: langCode });
        return session;
      })
      .catch((err) => {
        const msg =
          err instanceof Error
            ? err.message
            : 'Failed to connect to Gemini Live API.';
        sendJson({ error: msg });
        clientWs.close();
        return null;
      });

    clientWs.on('message', async (raw) => {
      if (closed) return;
      try {
        const msg = JSON.parse(raw.toString()) as {
          audio?: string;
          text?: string;
        };
        const session = await sessionPromise;
        if (!session || closed) return;
        if (msg.audio) {
          session.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (msg.text) {
          session.sendClientContent({
            turns: [{ role: 'user', parts: [{ text: msg.text }] }],
            turnComplete: true,
          });
        }
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Failed to send Live input.';
        sendJson({ error: msg });
      }
    });

    clientWs.on('close', () => {
      closed = true;
      sessionPromise
        .then((session) => {
          try {
            session?.close();
          } catch {
            // ignore
          }
        })
        .catch(() => {});
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Zubaan server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Zubaan server:', err);
  process.exit(1);
});
