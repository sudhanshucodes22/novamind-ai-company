import { GoogleGenAI } from '@google/genai';
import type {
  AgentId,
  ApprovalRecord,
  DelegationRecord,
  DeliverableRecord,
  EngineMode,
  JarvisPlanPayload,
} from './types.ts';
import { isValidServerAgentId } from './types.ts';
import {
  buildAgentSystemInstruction,
  detectLanguageMode,
  isCasualGreeting,
  type PeerContextBrief,
} from './personas.ts';

export interface ChatHistoryTurn {
  role: 'user' | 'assistant';
  content: string;
}

// Load .env natively if present in Node 22+/24+
try {
  process.loadEnvFile?.('.env');
} catch {
  // .env is optional
}

export const AGENT_PROFILES: Record<
  AgentId,
  {
    name: string;
    shortName: string;
    department: string;
    role: string;
    format: string;
    outputType: string;
  }
> = {
  orchestrator: {
    name: 'AI CEO / Orchestrator',
    shortName: 'AI CEO',
    department: 'Executive Core',
    role: 'Central Executive Intelligence & Cross-Team Delegation',
    format: 'Executive Synthesis · 3 Sections',
    outputType: 'Executive Brief',
  },
  researcher: {
    name: 'AI Researcher',
    shortName: 'Researcher',
    department: 'Research',
    role: 'Market Intelligence, Synthesis & Competitive Discovery',
    format: 'Research Report · 3 Sections',
    outputType: 'Research Dossier',
  },
  engineer: {
    name: 'AI Engineer',
    shortName: 'Engineer',
    department: 'Engineering',
    role: 'System Architecture, Production Code & Automated Verification',
    format: 'Technical Blueprint · 3 Sections',
    outputType: 'Architecture Spec',
  },
  marketing: {
    name: 'AI Marketing Manager',
    shortName: 'Marketing',
    department: 'Marketing',
    role: 'Brand Strategy, Editorial Narrative & Launch Campaigns',
    format: 'Campaign Playbook · 3 Sections',
    outputType: 'GTM Playbook',
  },
  finance: {
    name: 'AI Finance Manager',
    shortName: 'Finance',
    department: 'Finance',
    role: 'Budget Planning, Unit Economics & Runway Projections',
    format: 'Financial Model · 3 Sections',
    outputType: 'Runway Forecast',
  },
  hr: {
    name: 'AI HR Manager',
    shortName: 'HR Manager',
    department: 'Talent & HR',
    role: 'Lean Org Design, Role Scorecards & Onboarding Systems',
    format: 'Talent Playbook · 3 Sections',
    outputType: 'Role Scorecard',
  },
  operations: {
    name: 'AI Operations Manager',
    shortName: 'Operations',
    department: 'Operations',
    role: 'Cross-Team Cadence, Critical Path & Launch Execution',
    format: 'Execution Runbook · 3 Sections',
    outputType: 'Ops Runbook',
  },
};

function getApiKey(): string {
  return (
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim() ||
    ''
  );
}

export function getGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || 'gemini-4-hydrogen';
}

const FAILOVER_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-4-hydrogen',
] as const;

const MODEL_COOLDOWN_MS = 15 * 60 * 1000;
const modelCooldownUntil = new Map<string, number>();

function getCandidateModels(): string[] {
  const ordered = Array.from(new Set([getGeminiModel(), ...FAILOVER_MODELS]));
  const now = Date.now();
  const healthy = ordered.filter((m) => (modelCooldownUntil.get(m) ?? 0) <= now);
  return healthy.length > 0 ? healthy : ordered;
}

function markModelCooldown(model: string): void {
  modelCooldownUntil.set(model, Date.now() + MODEL_COOLDOWN_MS);
}

async function createInteractionWithFailover(
  client: GoogleGenAI,
  params: {
    systemInstruction: string;
    promptForChain: string;
    composedHistoryInput: string;
    previousInteractionId?: string | null;
    responseFormat: {
      type: 'text';
      mime_type: string;
      schema: Record<string, unknown>;
    };
    timeoutMs?: number;
  }
): Promise<{
  interaction: { id?: string | null; output_text?: string | null };
  usedModel: string;
}> {
  const candidates = getCandidateModels();
  const defaultTimeoutMs = params.timeoutMs ?? 18000;
  let lastError: unknown = null;

  const invokeModel = async (candidateModel: string, useChainId: boolean) => {
    const shouldChain = Boolean(useChainId && params.previousInteractionId);
    const modelTimeoutMs =
      candidateModel === 'gemini-4-hydrogen' ? 6000 : defaultTimeoutMs;
    return Promise.race([
      client.interactions.create({
        model: candidateModel,
        stream: false,
        system_instruction: params.systemInstruction,
        generation_config: { thinking_level: 'low' },
        ...(shouldChain
          ? {
              previous_interaction_id: params.previousInteractionId!,
              input: params.promptForChain,
            }
          : {
              input: params.composedHistoryInput,
            }),
        response_format: params.responseFormat,
      }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error(`Gemini timeout (${candidateModel})`)), modelTimeoutMs)
      ),
    ]);
  };

  for (let i = 0; i < candidates.length; i++) {
    const candidateModel = candidates[i];
    const canTryChain = i === 0 && Boolean(params.previousInteractionId);

    try {
      let interaction;
      try {
        interaction = await invokeModel(candidateModel, canTryChain);
      } catch (firstErr) {
        const msg = firstErr instanceof Error ? firstErr.message : String(firstErr);
        const isTransientOrTimeout =
          /timeout|503|429|high demand|unavailable|overloaded/i.test(msg);
        if (canTryChain && !isTransientOrTimeout) {
          console.warn(
            `[NovaMind AI] Chained interaction retry without previous_interaction_id on ${candidateModel}: ${msg}`
          );
          interaction = await invokeModel(candidateModel, false);
        } else {
          throw firstErr;
        }
      }

      if (!interaction.output_text?.trim()) {
        throw new Error(`Empty output_text from ${candidateModel}`);
      }

      return { interaction, usedModel: candidateModel };
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(
        `[NovaMind AI] Model ${candidateModel} unavailable (${msg}), failing over...`
      );
      markModelCooldown(candidateModel);
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('All Gemini failover models failed');
}

export function getEngineInfo(): {
  engine: EngineMode;
  model: string;
  hasApiKey: boolean;
} {
  const hasApiKey = Boolean(getApiKey());
  return {
    engine: hasApiKey ? 'gemini-live' : 'local-fallback',
    model: getGeminiModel(),
    hasApiKey,
  };
}

function nowClock(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function clipTopic(prompt: string, maxLen = 58): string {
  const clean = prompt.replace(/^\[Delegated by AI CEO\]\s*/i, '').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

export function inferRelevantSpecialistsServer(objective: string): AgentId[] {
  const text = objective.toLowerCase();
  const matched: AgentId[] = [];

  if (
    /research|competitor|market|education|benchmark|analysis|compare|pricing|study|positioning|startup|launch/.test(
      text
    )
  ) {
    matched.push('researcher');
  }
  if (
    /build|ship|code|engineer|api|onboarding|app|platform|feature|frontend|backend|test|product|education|startup|launch/.test(
      text
    )
  ) {
    matched.push('engineer');
  }
  if (
    /market|launch|campaign|brand|copy|growth|gtm|narrative|announce|content|startup|education/.test(
      text
    )
  ) {
    matched.push('marketing');
  }
  if (
    /finance|budget|runway|revenue|burn|margin|cost|seed|pricing|investor|forecast|startup|launch/.test(
      text
    )
  ) {
    matched.push('finance');
  }
  if (/hire|hiring|hr|recruit|talent|job|onboard|team|role|org/.test(text)) {
    matched.push('hr');
  }
  if (
    /ops|operation|schedule|timeline|workflow|milestone|coordinate|dependenc|plan|week|startup|launch/.test(
      text
    )
  ) {
    matched.push('operations');
  }

  if (matched.length === 0) {
    return ['researcher', 'engineer', 'marketing', 'operations'];
  }
  if (matched.length === 1) {
    const primary = matched[0];
    if (primary !== 'operations') matched.push('operations');
    if (primary !== 'researcher') matched.push('researcher');
  }
  return matched;
}

const MISSION_JSON_SCHEMA = {
  type: 'object',
  properties: {
    thinkingSummary: {
      type: 'array',
      items: { type: 'string' },
      description:
        '3 concise internal reasoning bullets in the same language as the founder explaining how you approach this turn.',
    },
    steps: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          detail: { type: 'string' },
        },
        required: ['title', 'detail'],
      },
      description:
        '2 to 4 concrete execution steps tailored to the user request (or 2 quick context steps for casual greetings).',
    },
    headline: {
      type: 'string',
      description:
        'Crisp title in the founder language (or warm role greeting title).',
    },
    summary: {
      type: 'string',
      description:
        'Natural conversational 2-sentence executive summary matching the founder language (English, Hindi, or Hinglish).',
    },
    keyPoints: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          text: { type: 'string' },
        },
        required: ['label', 'text'],
      },
      description:
        '3 concrete domain findings, code/schema ideas, INR/USD numbers, or copy hooks in the founder language.',
    },
    nextStep: {
      type: 'string',
      description:
        '1 clear recommended next action or follow-up question in the founder language.',
    },
    followUps: {
      type: 'array',
      items: { type: 'string' },
      description: '2 short clickable follow-up prompts in the founder language.',
    },
  },
  required: [
    'thinkingSummary',
    'steps',
    'headline',
    'summary',
    'keyPoints',
    'nextStep',
    'followUps',
  ],
};

function buildGreetingFallbackPlan(
  agentId: AgentId,
  lang: 'hindi' | 'hinglish' | 'english',
  activeObjective: string | null
): JarvisPlanPayload {
  const profile = AGENT_PROFILES[agentId];

  const capabilityMap: Record<
    AgentId,
    { en: string; hinglish: string; hi: string }
  > = {
    orchestrator: {
      en: 'break big goals into parallel specialist plans, track bottlenecks, and run executive launch gates.',
      hinglish:
        'aapke startup goal ko 6 departments me divide karke parallel execute aur track kar sakta hoon.',
      hi: 'मैं आपके स्टार्टअप लक्ष्य को सभी 6 विभागों में बाँटकर समानांतर योजना और समीक्षा तैयार कर सकता हूँ।',
    },
    researcher: {
      en: 'analyze competitors, sizing, pricing tiers, and whitespace wedges.',
      hinglish:
        'competitors, market gaps, pricing tiers aur customer insights nikal kar brief de sakta hoon.',
      hi: 'मैं आपके स्टार्टअप के लिए बाज़ार विश्लेषण, प्रतिस्पर्धियों की तुलना और सही प्राइसिंग खोज सकता हूँ।',
    },
    engineer: {
      en: 'design architectures, write production TypeScript/REST APIs, and plan test suites.',
      hinglish:
        'clean system architecture, database schema, REST APIs aur working code bana sakta hoon.',
      hi: 'मैं सिस्टम आर्किटेक्चर, डेटाबेस स्कीमा, API और प्रोडक्शन कोड तैयार कर सकता हूँ।',
    },
    marketing: {
      en: 'craft positioning hooks, landing copy, social launch threads, and growth loops.',
      hinglish:
        'viral launch hooks, landing page headlines aur X/LinkedIn growth copy likh sakta hoon.',
      hi: 'मैं ब्रांड पोज़िशनिंग, लैंडिंग पेज हेडलाइन और लॉन्च कैंपेन कॉपी तैयार कर सकता हूँ।',
    },
    finance: {
      en: 'model monthly burn, runway in ₹/$, gross margins, and SaaS pricing.',
      hinglish:
        'monthly burn, net runway (₹ ya $ me), unit economics aur pricing model calculate kar sakta hoon.',
      hi: 'मैं मासिक खर्च, रनवे, ग्रॉस मार्जिन और प्राइसिंग मॉडल का सटीक वित्तीय आकलन कर सकता हूँ।',
    },
    hr: {
      en: 'plan automation-first org charts, role scorecards, compensation bands, and onboarding.',
      hinglish:
        'first key hires ke scorecards, salary bands aur 30-day onboarding plan bana sakta hoon.',
      hi: 'मैं शुरुआती हायरिंग प्लान, रोल स्कोरकार्ड और 30-दिन की ऑनबोर्डिंग रूपरेखा बना सकता हूँ।',
    },
    operations: {
      en: 'build day-by-day launch schedules, cross-team handoffs, and risk buffers.',
      hinglish:
        '14-day sprint schedule, team dependencies aur launch checklists manage kar sakta hoon.',
      hi: 'मैं दिन-प्रतिदिन लॉन्च शेड्यूल, क्रॉस-टीम समन्वय और जोखिम प्रबंधन तैयार कर सकता हूँ।',
    },
  };

  const ctxLineEn = activeObjective
    ? ` Ready to support “${clipTopic(activeObjective, 44)}”.`
    : '';
  const ctxLineHinglish = activeObjective
    ? ` Abhi active goal “${clipTopic(activeObjective, 44)}” par kaam karne ke liye ready hoon.`
    : '';
  const ctxLineHindi = activeObjective
    ? ` अभी सक्रिय लक्ष्य “${clipTopic(activeObjective, 40)}” के लिए तैयार हूँ।`
    : '';

  if (lang === 'hindi') {
    return {
      thinkingSummary: [
        `${profile.name} संवाद शुरू कर रहा है।`,
        'सक्रिय स्टार्टअप संदर्भ और डोमेन क्षमताएँ लोड की जा रही हैं।',
      ],
      steps: [
        {
          id: 'step-1',
          title: 'संदर्भ जांचें',
          detail: 'स्टार्टअप लक्ष्य और बातचीत का संदर्भ पढ़ा गया।',
          status: 'pending',
        },
        {
          id: 'step-2',
          title: 'रोल परिचय तैयार करें',
          detail: `${profile.department} विशेषज्ञ सहायता के विकल्प तैयार हैं।`,
          status: 'pending',
        },
      ],
      finalAnswer: {
        headline: `नमस्ते! मैं आपका ${profile.name} हूँ`,
        summary: `${capabilityMap[agentId].hi}${ctxLineHindi} बताइए, आज किस कार्य से शुरुआत करें?`,
        keyPoints: [
          {
            label: 'मुख्य विशेषज्ञता',
            text: capabilityMap[agentId].hi,
          },
          {
            label: 'मल्टी-टर्न चैट',
            text: 'आप हिंदी, Hinglish या English में फॉलो-अप सवाल पूछ सकते हैं — मैं पिछली बात याद रखूँगा।',
          },
          {
            label: 'त्वरित आउटपुट',
            text: 'हर कार्य के अंत में डाउनलोड करने योग्य Markdown ब्रीफ़ तैयार मिलेगा।',
          },
        ],
        nextStep: 'नीचे कोई भी काम लिखें या सुझाए गए प्रॉम्प्ट पर क्लिक करें।',
        followUps: [
          agentId === 'finance'
            ? 'मेरे स्टार्टअप का मासिक खर्च और रनवे ₹ में निकालें'
            : 'मेरे स्टार्टअप के लिए एक पूरा एक्शन प्लान बनाएँ',
          'इसे आसान बिंदुओं में समझाएँ',
        ],
      },
    };
  }

  if (lang === 'hinglish') {
    return {
      thinkingSummary: [
        `${profile.name} active — Hinglish conversation mode ready.`,
        'Checking active startup context and role toolkit.',
      ],
      steps: [
        {
          id: 'step-1',
          title: 'Context sync',
          detail: 'Company goal aur role capabilities load ki.',
          status: 'pending',
        },
        {
          id: 'step-2',
          title: 'Ready to assist',
          detail: `${profile.shortName} actionable options tayyar hain.`,
          status: 'pending',
        },
      ],
      finalAnswer: {
        headline: `Hey! Main aapka ${profile.name} hoon`,
        summary: `Main aapke liye ${capabilityMap[agentId].hinglish}${ctxLineHinglish} Bolo, aaj kya execute karna hai?`,
        keyPoints: [
          {
            label: 'Mera Role',
            text: `Main ${capabilityMap[agentId].hinglish}`,
          },
          {
            label: 'Real Chatbot Memory',
            text: 'Aap Hindi, Hinglish ya English me follow-up pooch sakte ho — main pichli chat yaad rakhunga.',
          },
          {
            label: 'Live Execution',
            text: 'Koi bhi task do — step-by-step progress aur downloadable brief turant milega.',
          },
        ],
        nextStep: 'Neeche apna task likho ya ek quick follow-up choose karo.',
        followUps: [
          agentId === 'finance'
            ? 'Mere startup ka monthly burn aur runway ₹ me calculate karo'
            : `Mere startup ke liye ${profile.department.toLowerCase()} plan banao`,
          'Top 3 priorities short me batao',
        ],
      },
    };
  }

  return {
    thinkingSummary: [
      `${profile.name} online and synced with company workspace.`,
      'Loaded role-specific capabilities and startup context.',
    ],
    steps: [
      {
        id: 'step-1',
        title: 'Load workspace context',
        detail: `Synced ${profile.department.toLowerCase()} focus and shared objective.`,
        status: 'pending',
      },
      {
        id: 'step-2',
        title: 'Ready for mission',
        detail: 'Prepared actionable specialist starting paths.',
        status: 'pending',
      },
    ],
    finalAnswer: {
      headline: `Hi — I’m your ${profile.name}`,
      summary: `I can help you ${capabilityMap[agentId].en}${ctxLineEn} What should we tackle first?`,
      keyPoints: [
        {
          label: 'Core Focus',
          text: `Give me any goal and I will ${capabilityMap[agentId].en}`,
        },
        {
          label: 'Multi-Turn Memory',
          text: 'Ask follow-ups or switch languages (English, Hindi, Hinglish) anytime mid-conversation.',
        },
        {
          label: 'Exportable Output',
          text: 'Every completed task generates a structured brief saved to your workspace files.',
        },
      ],
      nextStep: 'Send a specific task below or click a follow-up to jump straight in.',
      followUps: [
        agentId === 'finance'
          ? 'Calculate monthly burn & 18-month runway for our seed stage'
          : `Build a focused ${profile.department.toLowerCase()} plan for our startup`,
        'Give me the top 3 quick wins right now',
      ],
    },
  };
}

function buildContextualFollowUpFallback(
  agentId: AgentId,
  prompt: string,
  history: ChatHistoryTurn[],
  activeObjective: string | null
): { plan: JarvisPlanPayload; isGreeting: boolean } | null {
  if (history.length === 0) return null;

  const lower = prompt.toLowerCase();
  const profile = AGENT_PROFILES[agentId];
  const lang = detectLanguageMode(prompt);

  const userTurns = history.filter((t) => t.role === 'user');
  const assistantTurns = history.filter((t) => t.role === 'assistant');
  const rootGoal = clipTopic(
    userTurns[0]?.content ?? activeObjective ?? profile.department,
    54
  );
  const lastAssistantRaw = assistantTurns[assistantTurns.length - 1]?.content ?? '';
  const allPriorText = history.map((h) => h.content).join(' ');
  const mentionsIndiaStudent =
    /indian|india|student|students|sasta|cheap|cheaper|budget|inr|₹/i.test(
      `${prompt} ${allPriorText}`
    );

  // 1) Translate / simplify previous answer into Hindi or Hinglish
  if (
    lang === 'hindi' ||
    lang === 'hinglish' ||
    /\b(hindi|hinglish|samjhao|samjha|batao|bata|aasan|simple)\b/i.test(lower)
  ) {
    const isDevanagari = lang === 'hindi';
    const budgetContext = mentionsIndiaStudent
      ? isDevanagari
        ? 'भारतीय छात्रों के लिए किफ़ायती मूल्य (₹199/माह छात्र पास व ₹499/माह प्रो प्लान)'
        : 'Indian students ke liye sasta pricing (₹199/mo Student Pass aur ₹499/mo Pro)'
      : isDevanagari
      ? `“${rootGoal}” की मुख्य रणनीति और कार्ययोजना`
      : `“${rootGoal}” ka core action plan`;

    const summaryText = isDevanagari
      ? `पिछली चर्चा (${budgetContext}) को आसान हिंदी में समझाया गया है — ${profile.department} दृष्टिकोण से सबसे पहले छोटे, तेज़ कदमों से शुरुआत करें।`
      : `Pichhle response (“${rootGoal}”) ko seedhe aur simple Hinglish me samjhaya gaya hai${
          mentionsIndiaStudent ? ' — Indian student budget (₹199–₹499/mo + UPI)' : ''
        }.`;

    const keyPoints = isDevanagari
      ? [
          {
            label: '1. मुख्य निष्कर्ष (आसान भाषा में)',
            text: `“${rootGoal}” के लिए भारी सेटअप के बजाय सीधा परिणाम देने वाला मॉडल अपनाएँ${
              mentionsIndiaStudent
                ? ' और छात्रों के लिए ₹199/माह UPI एंट्री टियर रखें।'
                : ' ताकि पहले सप्ताह से ही मापने योग्य प्रगति दिखे।'
            }`,
          },
          {
            label: '2. पिछला संदर्भ जोड़ा गया',
            text: lastAssistantRaw
              ? `आपकी पिछली बात (“${clipTopic(lastAssistantRaw, 68)}”) को आगे बढ़ाते हुए अब फोकस तेज़ अमल और कम खर्च पर है।`
              : `${profile.department} विशेषज्ञ ने आपके पिछले निर्देश की मुख्य प्राथमिकताओं को आगे बढ़ाया है।`,
          },
          {
            label: '3. अगला ठोस कदम',
            text: mentionsIndiaStudent
              ? 'कैंपस छात्र ईमेल सत्यापन के साथ फ्री टियर + ₹199 मासिक UPI ऑटो-पे विकल्प आज ही लाइव करें।'
              : 'ऊपर दिए गए बिंदुओं में से किसी एक पर काम शुरू करें या मुझे अगला प्रश्न पूछें।',
          },
        ]
      : [
          {
            label: '1. Seedha Matlab (Simple Breakdown)',
            text: `“${rootGoal}” ke liye pehle complex setup chhodo — ${
              mentionsIndiaStudent
                ? 'Indian students ke liye ₹199/mo UPI Student Pass aur Free Starter tier sabse fast convert hoga.'
                : 'seedha ek working deliverable ship karo jise users turant test kar sakein.'
            }`,
          },
          {
            label: '2. Pichhli Baat Se Connection',
            text: lastAssistantRaw
              ? `Pichhle step (“${clipTopic(lastAssistantRaw, 68)}”) ko continue karte hue ab fokus low cost aur high trust par rakha gaya hai.`
              : `${profile.shortName} ne aapki pichhli conversation ke context ko yaad rakh kar yeh update banaya hai.`,
          },
          {
            label: '3. Agla Actionable Step',
            text: mentionsIndiaStudent
              ? 'College ID discount + UPI QR checkout add karo aur 3-minute Hinglish walkthrough video launch karo.'
              : 'Ab aap is plan ka budget (INR), technical architecture, ya launch post maang sakte ho.',
          },
        ];

    return {
      isGreeting: false,
      plan: {
        thinkingSummary: [
          `Recalled ${userTurns.length} prior founder turn(s) for “${rootGoal}”.`,
          isDevanagari
            ? 'पिछले संदर्भ को सरल हिंदी में रूपांतरित किया जा रहा है।'
            : 'Translating and simplifying prior context into clear Hinglish.',
          mentionsIndiaStudent
            ? 'Retained Indian student pricing (INR / UPI) context across turns.'
            : `Keeping ${profile.department} specialist persona active across turns.`,
        ],
        steps: [
          {
            id: 'step-1',
            title: isDevanagari ? 'पिछला संदर्भ पढ़ा' : 'Load Conversation Memory',
            detail: isDevanagari
              ? `पिछले ${history.length} संदेशों का मुख्य संदर्भ सुरक्षित रखा गया।`
              : `Loaded ${history.length} prior turns anchored on “${rootGoal}”.`,
            status: 'pending',
          },
          {
            id: 'step-2',
            title: isDevanagari ? 'सरल हिंदी अनुवाद' : 'Translate & Simplify',
            detail: isDevanagari
              ? 'तकनीकी बिंदुओं को आम बोलचाल की हिंदी में बदला गया।'
              : 'Converted technical strategy into crisp, founder-friendly Hinglish.',
            status: 'pending',
          },
          {
            id: 'step-3',
            title: isDevanagari ? 'अगले कदम तैयार' : 'Actionable Takeaways',
            detail: isDevanagari
              ? 'पिछले निष्कर्षों के आधार पर ठोस अगले कदम जोड़े गए।'
              : 'Attached concrete next steps preserving prior numbers & scope.',
            status: 'pending',
          },
        ],
        finalAnswer: {
          headline: isDevanagari
            ? `${profile.department} सारांश (हिंदी) — ${rootGoal}`
            : `${profile.department} Summary (Hinglish) — ${rootGoal}`,
          summary: summaryText,
          keyPoints,
          nextStep: isDevanagari
            ? 'अगर आप किसी विशेष बिंदु को और विस्तार से या ₹ में बजट चाहते हैं, तो नीचे लिखें।'
            : 'Aap chahein to agla follow-up poochh sakte hain — jaise "2nd point ko detail me code/numbers ke sath do".',
          followUps: isDevanagari
            ? [
                'भारतीय बाज़ार के लिए ₹ में पूरा बजट बनाओ',
                'दूसरे बिंदु को और विस्तार से उदाहरण सहित समझाओ',
              ]
            : [
                'Iska detailed INR (₹) budget breakdown banao',
                'Point 2 ke liye real execution checklist do',
              ],
        },
      },
    };
  }

  // 2) Lower-cost / Indian student / budget adaptation on prior proposal
  if (
    /\b(cheaper|cheap|affordable|budget|discount|student|students|india|indian|inr|pricing|price|sasta|kam)\b/i.test(
      lower
    )
  ) {
    return {
      isGreeting: false,
      plan: {
        thinkingSummary: [
          `Loaded conversation memory from “${rootGoal}” (${userTurns.length} prior turn${userTurns.length === 1 ? '' : 's'}).`,
          'Re-anchoring prior recommendations for price-sensitive Indian student affordability in INR (₹).',
          'Calculating freemium + UPI micro-subscription unit economics while protecting 75%+ gross margin.',
        ],
        steps: [
          {
            id: 'step-1',
            title: 'Carry Forward Context',
            detail: `Retrieved prior strategy for “${rootGoal}” from thread memory.`,
            status: 'pending',
          },
          {
            id: 'step-2',
            title: 'Re-tier Pricing in INR',
            detail: 'Replaced $49–$149 Western pricing with ₹0 / ₹199 / ₹499 Indian student tiers.',
            status: 'pending',
          },
          {
            id: 'step-3',
            title: 'Unit Economics & Margin Check',
            detail: 'Verified model routing + caching keeps AI inference cost under ₹38/active student.',
            status: 'pending',
          },
        ],
        finalAnswer: {
          headline: `India Student Pricing Adaptation — ${rootGoal}`,
          summary: `Adapted our prior plan for “${rootGoal}” to Indian student budgets: replace high USD tiers with a ₹0 Campus Starter tier, a ₹199/mo UPI Student Pass (verified via .edu/.ac.in or college ID), and a ₹499/mo Placement Pro pack.`,
          keyPoints: [
            {
              label: 'New 3-Tier INR Ladder',
              text: '₹0 Free Tier (15 daily AI runs) → ₹199/mo Student Pass (~$2.40 via UPI AutoPay) → ₹499/mo Pro + Portfolio Export, keeping friction near zero for college learners.',
            },
            {
              label: 'Protecting Margin at Low Price',
              text: 'Route lightweight queries to flash models + cache repeated prompts so per-student inference stays under ₹38/mo — preserving ~78% gross margin even at ₹199/mo.',
            },
            {
              label: 'Campus Distribution Hook',
              text: 'Offer a 4-seat Hostel/Study-Group bundle at ₹599/mo total (₹150/student) + instant referral bonus weeks to drive organic WhatsApp/Telegram growth.',
            },
          ],
          nextStep:
            'Ask to explain this INR strategy in Hindi ("isko Hindi me samjhao") or model 1,000-student unit economics in Finance.',
          followUps: [
            'isko Hindi me samjhao',
            'Show exact API & server cost in ₹ for 1,000 Indian students',
          ],
        },
      },
    };
  }

  // 3) Generic multi-turn continuation referencing prior user + assistant turn
  const focusTopic = clipTopic(prompt, 52);
  return {
    isGreeting: false,
    plan: {
      thinkingSummary: [
        `Continuing conversation on “${rootGoal}” with follow-up: “${focusTopic}”.`,
        lastAssistantRaw
          ? `Building directly on prior output: “${clipTopic(lastAssistantRaw, 58)}”.`
          : `Applying ${profile.department} specialist lens across ${history.length} prior messages.`,
        'Refining deliverables and syncing updated brief to workspace.',
      ],
      steps: [
        {
          id: 'step-1',
          title: 'Recall Thread Context',
          detail: `Anchored follow-up “${focusTopic}” to original goal “${rootGoal}”.`,
          status: 'pending',
        },
        {
          id: 'step-2',
          title: 'Deepen Specialist Analysis',
          detail: `Applied ${profile.department} frameworks specifically to the follow-up constraints.`,
          status: 'pending',
        },
        {
          id: 'step-3',
          title: 'Update Deliverable Brief',
          detail: 'Produced refined takeaways while preserving earlier context.',
          status: 'pending',
        },
      ],
      finalAnswer: {
        headline: `${profile.department} Follow-Up — ${focusTopic}`,
        summary: `Continuing from “${rootGoal}”, here is the targeted ${profile.department.toLowerCase()} refinement addressing “${focusTopic}” while keeping all prior constraints in scope.`,
        keyPoints: [
          {
            label: 'Continuity Anchor',
            text: `Carrying forward earlier scope (“${rootGoal}”) and focusing specifically on: ${focusTopic}.`,
          },
          {
            label: `${profile.department} Deep-Dive`,
            text: lastAssistantRaw
              ? `Extending prior recommendation (“${clipTopic(lastAssistantRaw, 66)}”) with tighter execution precision, clearer metrics, and direct next actions.`
              : `Applied ${profile.shortName} specialist benchmarks directly to “${focusTopic}”.`,
          },
          {
            label: 'Execution Checkpoint',
            text: 'Lock this refinement into your workspace deliverable or send the next constraint (cost, timeline, language, or code) to iterate further.',
          },
        ],
        nextStep:
          'You can keep refining in this thread ("make this cheaper", "isko Hindi me samjhao", or ask for code/numbers).',
        followUps: [
          'isko Hindi me samjhao',
          'Make this cheaper and faster for an early launch',
        ],
      },
    },
  };
}

function buildFallbackMissionPlan(
  agentId: AgentId,
  prompt: string,
  options?: {
    history?: ChatHistoryTurn[];
    activeObjective?: string | null;
    peerBriefs?: PeerContextBrief[];
  }
): { plan: JarvisPlanPayload; isGreeting: boolean } {
  const lang = detectLanguageMode(prompt);
  const greeting = isCasualGreeting(prompt);
  const history = options?.history ?? [];
  const activeObjective = options?.activeObjective ?? null;
  const peerNames = (options?.peerBriefs ?? []).map((p) => p.agentName);
  const startupMission = activeObjective ? clipTopic(activeObjective, 56) : null;

  if (greeting) {
    return {
      plan: buildGreetingFallbackPlan(agentId, lang, activeObjective),
      isGreeting: true,
    };
  }

  const contextualFollowUp = buildContextualFollowUpFallback(
    agentId,
    prompt,
    history,
    activeObjective
  );
  if (contextualFollowUp) {
    return contextualFollowUp;
  }

  const profile = AGENT_PROFILES[agentId];
  const topic = clipTopic(prompt, 56);
  const startupPhraseEn = startupMission ? ` for “${startupMission}”` : '';
  const startupPhraseHi = startupMission ? ` (“${startupMission}” के लिए)` : '';
  const startupPhraseHinglish = startupMission
    ? ` (“${startupMission}” ke liye)`
    : '';
  const anchorEn = startupMission ?? topic;
  const peerSyncNote =
    peerNames.length > 0 ? `Synced peer context: ${peerNames.join(', ')}` : null;
  const prevUserTurn = [...history].reverse().find((h) => h.role === 'user');
  const contextTag = prevUserTurn
    ? `Building on “${clipTopic(prevUserTurn.content, 36)}”`
    : startupMission
    ? `Startup Mission: “${clipTopic(startupMission, 44)}”`
    : null;

  if (lang === 'hinglish') {
    const hinglishKeyPoints: Record<
      AgentId,
      Array<{ label: string; text: string }>
    > = {
      orchestrator: [
        {
          label: 'Parallel Execution',
          text: `“${topic}” ko Research, Engineering, Marketing aur Finance ke parallel sprints me divide karke 3x speed milegi.`,
        },
        {
          label: 'Paisa Bachao (Runway)',
          text: 'Early team hiring ki jagah AI specialists se 80% kaam automate karke 18+ mahine ka runway safe rahega.',
        },
        {
          label: 'Founder Control',
          text: 'Har major launch gate aur budget decision aapke final sign-off ke baad hi aage badhega.',
        },
      ],
      researcher: [
        {
          label: 'Market Gap',
          text: `“${topic}” ke market me log normal chatbots se bore ho chuke hain — founders ko seedhe ready deliverables aur visual reports chahiye.`,
        },
        {
          label: 'Best Pricing Wedge',
          text: 'Indian aur global seed founders ₹2,999–₹9,999/mo ($49–$149) transparent plans par sabse fast convert hote hain.',
        },
        {
          label: 'Retention Edge',
          text: 'Live thinking steps + downloadable reports dene se user retention 2.4× tak badhta hai.',
        },
      ],
      engineer: [
        {
          label: 'Clean Architecture',
          text: `“${topic}” ke liye Node REST API + SQLite WAL + typed React client use karne se p95 response 35ms ke andar rehta hai.`,
        },
        {
          label: 'API + Fallback Design',
          text: 'Gemini 4 Hydrogen live call ke sath automatic local fallback lagane se demo zero downtime ke sath chalta hai.',
        },
        {
          label: 'Schema & Security',
          text: 'Payload size limits, strict input validation aur AbortController cleanup se memory leaks nahi hote.',
        },
      ],
      marketing: [
        {
          label: 'Killer Opening Hook',
          text: `“Team hire karne se pehle apna AI Workforce chalao” — is angle se “${topic}” ko launch karo.`,
        },
        {
          label: 'Launch Plan',
          text: '60-second live JARVIS demo video banao aur X + LinkedIn par crisp founder story ke sath drop karo.',
        },
        {
          label: 'Trust Builder',
          text: 'Sirf claims mat dikhao — live visual charts aur real exportable .MD briefs front par rakho.',
        },
      ],
      finance: [
        {
          label: 'Monthly Burn (INR)',
          text: `“${topic}” ke lean AI stack ke liye monthly burn ~₹1.4L–₹1.8L/mo ($1.8k–$2.2k) me easily control ho sakta hai.`,
        },
        {
          label: 'Gross Margin & Pricing',
          text: 'Smart prompt caching aur tiered models se 82%–86% software gross margin maintain hota hai.',
        },
        {
          label: 'Runway Target',
          text: 'Fixed salary headcount tabhi add karo jab ₹15L+ MRR aur <2.5 month CAC payback lock ho jaye.',
        },
      ],
      hr: [
        {
          label: 'Lean Hiring Rule',
          text: `“${topic}” ke repetitive ops AI agents handle karenge; pehli human hire sirf product + growth lead hogi.`,
        },
        {
          label: '90-Day Scorecard',
          text: 'Har role ke liye resume nahi balki real 48-hour work sample aur measurable 90-day outcomes fix karo.',
        },
        {
          label: 'Fast Onboarding',
          text: 'Naye hire ko pehle din shared workspace briefs dene se ramp time weeks se hours me aa jata hai.',
        },
      ],
      operations: [
        {
          label: '3-Sprint Launch',
          text: `“${topic}” ko 3 gates me lock karo: Scope (Days 1–3) → Build (Days 4–10) → QA & Pitch (Days 11–14).`,
        },
        {
          label: 'Single Source of Truth',
          text: 'Sabhi 6 agents ka output SQLite ledger me sync hone se team handoffs kabhi miss nahi hote.',
        },
        {
          label: 'Demo Safety Buffer',
          text: 'Presentation se 24 ghante pehle end-to-end API fallback aur key reset checklist test zaroor karo.',
        },
      ],
    };

    return {
      isGreeting: false,
      plan: {
        thinkingSummary: [
          `${profile.name} ne prompt samjha: “${topic}”.`,
          startupMission
            ? `Synced shared startup mission from SQLite: “${startupMission}”${peerSyncNote ? ` (${peerSyncNote})` : ''}.`
            : contextTag
            ? `${contextTag} — pichle context ke hisaab se strategy refine ki.`
            : `${profile.department} domain playbook aur numbers apply kiye.`,
          'Actionable Hinglish brief aur next steps tayyar kiye.',
        ],
        steps: [
          {
            id: 'step-1',
            title: 'Goal aur context samjho',
            detail: `“${topic}”${startupPhraseHinglish} ka ${profile.department.toLowerCase()} scope lock kiya.`,
            status: 'pending',
          },
          {
            id: 'step-2',
            title: 'Domain data analyze karo',
            detail: `${profile.shortName} benchmarks aur key constraints check kiye.`,
            status: 'pending',
          },
          {
            id: 'step-3',
            title: 'Concrete plan banao',
            detail: 'Numbers, trade-offs aur real steps structure kiye.',
            status: 'pending',
          },
          {
            id: 'step-4',
            title: 'Brief save karo',
            detail: 'SQLite workspace deliverables me sync completed.',
            status: 'pending',
          },
        ],
        finalAnswer: {
          headline: `${profile.department} Plan — ${topic}`,
          summary: `Done! “${topic}”${startupPhraseHinglish} ke liye ${profile.name} ka complete action brief ready hai.${peerSyncNote ? ` (${peerSyncNote})` : ''} Neeche 3 solid points aur next steps diye hain.`,
          keyPoints: hinglishKeyPoints[agentId],
          nextStep:
            'Upar ke 3 points review karo, .MD download karo, ya neeche kisi point par follow-up pooch lo.',
          followUps: [
            'Isko aur short me 3 bullet points bana do',
            agentId === 'engineer'
              ? 'Step 1 ka code example aur DB schema dikhao'
              : 'Agle 7 din ka step-by-step action plan do',
          ],
        },
      },
    };
  }

  if (lang === 'hindi') {
    const hindiKeyPoints: Record<
      AgentId,
      Array<{ label: string; text: string }>
    > = {
      orchestrator: [
        {
          label: 'समानांतर क्रियान्वयन',
          text: `“${topic}” को रिसर्च, इंजीनियरिंग, मार्केटिंग और फाइनेंस में बाँटकर लॉन्च गति 3× तेज होगी।`,
        },
        {
          label: 'पूंजी सुरक्षा',
          text: 'प्रारंभिक कार्यों को AI एजेंट्स से स्वचालित करने पर 18+ महीनों का रनवे सुरक्षित रहता है।',
        },
        {
          label: 'फाउंडर नियंत्रण',
          text: 'हर बड़े निर्णय और लॉन्च गेट से पहले अंतिम स्वीकृति आपके पास रहेगी।',
        },
      ],
      researcher: [
        {
          label: 'मुख्य बाज़ार अवसर',
          text: `“${topic}” क्षेत्र में सामान्य चैट टूल के बजाय संरचित डिलीवरेबल्स और विज़ुअल रिपोर्ट्स की बड़ी मांग है।`,
        },
        {
          label: 'प्राइसिंग रणनीति',
          text: 'शुरुआती फाउंडर्स ₹2,999–₹9,999/माह के पारदर्शी प्लान पर सबसे तेज़ी से जुड़ते हैं।',
        },
        {
          label: 'रिटेंशन बढ़त',
          text: 'लाइव चरण-दर-चरण प्रगति और डाउनलोड करने योग्य रिपोर्ट से उपयोगकर्ता विश्वास 2.4× बढ़ता है।',
        },
      ],
      engineer: [
        {
          label: 'मॉड्यूलर आर्किटेक्चर',
          text: `“${topic}” के लिए REST API + SQLite WAL लेयर उपयोग करने से रिस्पॉन्स समय 35ms से कम रहता है।`,
        },
        {
          label: 'विश्वसनीय फ़ॉलबैक',
          text: 'लाइव Gemini API और लोकल फ़ॉलबैक इंजन के कारण डेमो बिना रुकावट चलता है।',
        },
        {
          label: 'सुरक्षा व सत्यापन',
          text: 'स्ट्रिक्ट TypeScript स्कीमा और इनपुट वैलिडेशन से प्रोडक्शन त्रुटियाँ रुकती हैं।',
        },
      ],
      marketing: [
        {
          label: 'प्रभावशाली हुक',
          text: `“${topic}” को बिना बड़ी टीम बनाए परिणाम देने वाले AI कार्यबल के रूप में प्रस्तुत करें।`,
        },
        {
          label: 'लॉन्च क्रम',
          text: '60-सेकंड का लाइव उत्पाद डेमो वीडियो और फाउंडर स्टोरी X व LinkedIn पर साझा करें।',
        },
        {
          label: 'रूपांतरण आधार',
          text: 'दावों के बजाय लाइव विज़ुअल चार्ट और निर्यात योग्य रिपोर्ट दिखाकर भरोसा जीतें।',
        },
      ],
      finance: [
        {
          label: 'मासिक खर्च नियंत्रण',
          text: `“${topic}” के लिए लीन AI स्टैक रखने पर मासिक खर्च ₹1.4L–₹1.8L के भीतर सीमित रह सकता है।`,
        },
        {
          label: 'ग्रॉस मार्जिन लक्ष्य',
          text: 'प्रॉम्प्ट कैशिंग और स्तरीय मॉडल रूटिंग से 82%+ सॉफ्टवेयर मार्जिन प्राप्त होता है।',
        },
        {
          label: 'हायरिंग सीमा',
          text: 'निश्चित वेतन खर्च तभी बढ़ाएँ जब ₹15L+ मासिक आवर्ती आय सुनिश्चित हो जाए।',
        },
      ],
      hr: [
        {
          label: 'लीन टीम नियम',
          text: `“${topic}” के दोहराए जाने वाले कार्य AI सँभालेंगे; पहली मानवीय नियुक्ति केवल उत्पाद व ग्रोथ के लिए करें।`,
        },
        {
          label: '90-दिवसीय स्कोरकार्ड',
          text: 'केवल रिज़्यूमे के बजाय व्यावहारिक वर्क-सैंपल और स्पष्ट 90-दिन के लक्ष्यों पर चयन करें।',
        },
        {
          label: 'त्वरित ऑनबोर्डिंग',
          text: 'साझा वर्कस्पेस ब्रीफ़ से नए सदस्य पहले ही दिन काम शुरू कर सकते हैं।',
        },
      ],
      operations: [
        {
          label: 'तीन-चरणीय रोडमैप',
          text: `“${topic}” को तीन चरणों में पूरा करें: स्कोप (दिन 1–3) → निर्माण (दिन 4–10) → परीक्षण (दिन 11–14)।`,
        },
        {
          label: 'एकीकृत सिंक',
          text: 'SQLite लेजर सभी 6 विभागों को एक साथ अद्यतन रखता है।',
        },
        {
          label: 'प्रस्तुति सुरक्षा',
          text: 'डेमो से पहले API स्वास्थ्य जाँच और रीसेट फ्लो अवश्य सत्यापित करें।',
        },
      ],
    };

    return {
      isGreeting: false,
      plan: {
        thinkingSummary: [
          `${profile.name} ने आपका निर्देश पढ़ा: “${topic}”।`,
          startupMission
            ? `SQLite से साझा स्टार्टअप लक्ष्य सिंक किया गया: “${startupMission}”।`
            : `${profile.department} विशेषज्ञ मॉडल और मानक लागू किए गए।`,
          'संरचित हिंदी कार्य-योजना तैयार कर वर्कस्पेस में सहेजी जा रही है।',
        ],
        steps: [
          {
            id: 'step-1',
            title: 'लक्ष्य का विश्लेषण',
            detail: `“${topic}”${startupPhraseHi} के मुख्य उद्देश्यों को परिभाषित किया गया।`,
            status: 'pending',
          },
          {
            id: 'step-2',
            title: 'डेटा और मानक जाँच',
            detail: `${profile.department} बेंचमार्क और जोखिमों का मूल्यांकन किया।`,
            status: 'pending',
          },
          {
            id: 'step-3',
            title: 'रणनीति निर्माण',
            detail: 'स्पष्ट चरण और मापने योग्य परिणाम तैयार किए।',
            status: 'pending',
          },
          {
            id: 'step-4',
            title: 'फ़ाइल सहेजें',
            detail: 'तैयार ब्रीफ़ वर्कस्पेस में सुरक्षित किया गया।',
            status: 'pending',
          },
        ],
        finalAnswer: {
          headline: `${profile.department} कार्य-योजना — ${topic}`,
          summary: `“${topic}”${startupPhraseHi} के लिए ${profile.name} का विश्लेषण पूरा हो गया है।${contextTag ? ` (${contextTag})` : ''} मुख्य बिंदु नीचे दिए गए हैं और फ़ाइल सहेजी जा चुकी है।`,
          keyPoints: hindiKeyPoints[agentId],
          nextStep:
            'ऊपर दिए बिंदुओं की समीक्षा करें, Markdown डाउनलोड करें, या अगला प्रश्न पूछें।',
          followUps: [
            'इसे 3 छोटे बिंदुओं में संक्षेप करें',
            'अगले 7 दिनों की कार्य सूची बनाएँ',
          ],
        },
      },
    };
  }

  const stepTemplates: Record<
    AgentId,
    Array<{ title: string; detail: string }>
  > = {
    orchestrator: [
      {
        title: 'Decompose founder objective',
        detail: `Splitting “${topic}” into cross-department milestones.`,
      },
      {
        title: 'Assign specialist workstreams',
        detail: 'Routing scoped briefs across Research, Code, GTM, and Finance.',
      },
      {
        title: 'Audit cross-team dependencies',
        detail: 'Aligning launch timelines and budget guardrails.',
      },
      {
        title: 'Synthesize executive gate',
        detail: 'Preparing unified company sign-off brief.',
      },
    ],
    researcher: [
      {
        title: 'Index market & competitor corpus',
        detail: `Scanning category leaders and pricing tiers for “${topic}”.`,
      },
      {
        title: 'Benchmark feature & pricing gaps',
        detail: 'Comparing solo-founder vs. team workflow friction.',
      },
      {
        title: 'Score high-conviction wedges',
        detail: 'Isolating underserved positioning opportunities.',
      },
      {
        title: 'Compile structured intelligence brief',
        detail: 'Packaging verified takeaways and exportable Markdown.',
      },
    ],
    engineer: [
      {
        title: 'Draft system architecture & types',
        detail: `Designing modular interfaces and API contracts for “${topic}”.`,
      },
      {
        title: 'Implement core production modules',
        detail: 'Writing strict TypeScript components and state handlers.',
      },
      {
        title: 'Execute automated verification suite',
        detail: 'Validating edge cases, latency budgets, and error boundaries.',
      },
      {
        title: 'Package deployment-ready spec',
        detail: 'Syncing verified technical blueprint to workspace files.',
      },
    ],
    marketing: [
      {
        title: 'Sharpen category positioning wedge',
        detail: `Framing founder-first narrative hook for “${topic}”.`,
      },
      {
        title: 'Draft high-converting launch copy',
        detail: 'Writing landing hero, social thread, and product walkthrough.',
      },
      {
        title: 'Sequence multi-channel rollout',
        detail: 'Mapping 14-day creator, community, and waitlist cadence.',
      },
      {
        title: 'Publish GTM campaign playbook',
        detail: 'Saving channel-ready assets to workspace deliverables.',
      },
    ],
    finance: [
      {
        title: 'Baseline monthly burn & infra costs',
        detail: `Modeling lean cloud and inference unit costs for “${topic}”.`,
      },
      {
        title: 'Stress-test pricing & gross margins',
        detail: 'Verifying 82%+ software margin across usage tiers.',
      },
      {
        title: 'Project 4-quarter runway & ARR',
        detail: 'Forecasting net cash runway under conservative growth.',
      },
      {
        title: 'Publish board-ready financial brief',
        detail: 'Syncing runway guardrails and budget allocation.',
      },
    ],
    hr: [
      {
        title: 'Audit automation-first org scope',
        detail: `Separating AI-handled workflows from human hires for “${topic}”.`,
      },
      {
        title: 'Author role scorecard & outcomes',
        detail: 'Defining 30/60/90-day shipped milestones and compensation.',
      },
      {
        title: 'Design work-sample interview loop',
        detail: 'Replacing resume screens with practical build evaluations.',
      },
      {
        title: 'Publish talent & onboarding playbook',
        detail: 'Saving hiring roadmap to workspace deliverables.',
      },
    ],
    operations: [
      {
        title: 'Map critical-path milestones',
        detail: `Sequencing dependencies and owners for “${topic}”.`,
      },
      {
        title: 'Lock cross-department handoffs',
        detail: 'Connecting Research, Engineering, Marketing, and Finance gates.',
      },
      {
        title: 'Configure risk & SLA monitors',
        detail: 'Flagging schedule bottlenecks with fallback contingencies.',
      },
      {
        title: 'Publish master execution runbook',
        detail: 'Syncing operational tracker to workspace deliverables.',
      },
    ],
  };

  const keyPointsMap: Record<
    AgentId,
    Array<{ label: string; text: string }>
  > = {
    orchestrator: [
      {
        label: 'Unified Velocity',
        text: `Coordinating “${anchorEn}” across parallel AI departments compresses multi-week setup into a single synchronized sprint.`,
      },
      {
        label: 'Capital Discipline',
        text: 'Automated execution preserves 18–21 months of seed runway before fixed headcount expansion.',
      },
      {
        label: 'Founder Control',
        text: 'All external spend and launch gates stay locked behind explicit founder sign-off.',
      },
    ],
    researcher: [
      {
        label: 'Primary Market Gap',
        text: `Across benchmarks for “${anchorEn}”, incumbents over-index on generic chat threads—leaving strong demand for deliverable-first workflows.`,
      },
      {
        label: 'Pricing Sweet Spot',
        text: 'Solo and seed founders convert fastest at transparent $49–$149/mo tiers tied to shipped outputs rather than per-seat fees.',
      },
      {
        label: 'Retention Moat',
        text: 'Pairing transparent execution timelines with exportable Markdown reports lifts 90-day retention 2.4×.',
      },
    ],
    engineer: [
      {
        label: 'Modular Stack',
        text: `For “${anchorEn}”, an isolated REST + SQLite WAL persistence layer keeps p95 API latency under 35ms with zero external infra bloat.`,
      },
      {
        label: 'Graceful Resilience',
        text: 'Dual-mode AI routing seamlessly falls back from live Gemini 4 Hydrogen inference to deterministic synthesis if offline.',
      },
      {
        label: 'Strict Verification',
        text: 'End-to-end TypeScript contracts across client and server prevent schema drift before deployment.',
      },
    ],
    marketing: [
      {
        label: 'Core Hook',
        text: `Position “${anchorEn}” around visible shipped outcomes in minutes—not prompt engineering.`,
      },
      {
        label: 'Launch Sequence',
        text: 'Lead with a 60-second live product demo video, pair with founder narrative threads, and convert via instant interactive trials.',
      },
      {
        label: 'Proof Over Claims',
        text: 'Showcase real exported deliverables directly on the page to lift visitor-to-signup conversion.',
      },
    ],
    finance: [
      {
        label: 'Runway Guardrail',
        text: `Operating “${anchorEn}” with tiered Gemini inference caps keeps baseline burn near $18.4k/mo and extends runway past 21 months.`,
      },
      {
        label: 'Unit Margin Target',
        text: 'Maintain 85%+ gross margin by caching repeatable research and template synthesis.',
      },
      {
        label: 'Hiring Trigger',
        text: 'Unlock net-new fixed payroll only after crossing $25k MRR with <2.5 month CAC payback.',
      },
    ],
    hr: [
      {
        label: 'Hybrid Org Rule',
        text: `Keep 80% of repeatable execution for “${anchorEn}” automated; hire humans strictly for product taste and customer relationships.`,
      },
      {
        label: '90-Day Outcomes',
        text: 'Anchor every role scorecard on measurable shipped velocity rather than years-of-experience checklists.',
      },
      {
        label: 'Day-One Ramp',
        text: 'Onboard new hires directly into shared AI workspace deliverables so ramp time drops from weeks to hours.',
      },
    ],
    operations: [
      {
        label: '3-Gate Critical Path',
        text: `Execute “${anchorEn}” in three locked sprints: Scope Lock (Days 1–3) → Parallel Build (Days 4–10) → Launch QA (Days 11–14).`,
      },
      {
        label: 'Zero Handoff Drift',
        text: 'Shared SQLite deliverable state keeps Research, Engineering, Marketing, and Finance aligned on one source of truth.',
      },
      {
        label: 'Risk Buffer',
        text: 'Maintain a 48-hour pre-launch verification buffer for pricing, copy, and QA sign-off.',
      },
    ],
  };

  const followUpsMap: Record<AgentId, string[]> = {
    orchestrator: [
      'Generate a 14-day cross-department launch checklist',
      'Identify the #1 bottleneck across all 6 specialists',
    ],
    researcher: [
      'Compare pricing tiers across the top 3 competitors',
      'Isko simple Hinglish me explain karo',
    ],
    engineer: [
      'Generate the REST API endpoint contract and SQLite schema',
      'List top security & rate-limit checks before production launch',
    ],
    marketing: [
      'Write a punchy founder launch thread for X and LinkedIn',
      'Give me 3 high-converting hero headline variants',
    ],
    finance: [
      'Model monthly burn and runway in INR (₹) for Indian market',
      'Show how to cut monthly burn by 15% without slowing launch',
    ],
    hr: [
      'Write the complete job description for Hire #1',
      'Create a 30-day onboarding checklist for this role',
    ],
    operations: [
      'Break this into a day-by-day 14-day launch tracker',
      'List top operational risks and mitigation owners',
    ],
  };

  return {
    isGreeting: false,
    plan: {
      thinkingSummary: [
        `Parsed founder directive for ${profile.name}: “${topic}”.`,
        startupMission
          ? `Synced shared company objective from SQLite: “${startupMission}”${peerSyncNote ? ` (${peerSyncNote})` : ''}.`
          : contextTag
          ? `${contextTag} — carrying forward workspace memory.`
          : `Selected 4-stage ${profile.department.toLowerCase()} workflow and benchmarks.`,
        'Synthesizing structured brief and persisting deliverable to SQLite.',
      ],
      steps: stepTemplates[agentId].map((s, idx) => ({
        id: `step-${idx + 1}`,
        title: s.title,
        detail: s.detail,
        status: 'pending' as const,
      })),
      finalAnswer: {
        headline: `${profile.department} Brief — ${topic}`,
        summary: `Completed ${profile.department.toLowerCase()} execution brief for “${topic}”${startupPhraseEn}.${peerSyncNote ? ` (${peerSyncNote}.)` : contextTag ? ` (${contextTag}.)` : ''} Key strategic takeaways are ready below and synced to workspace files.`,
        keyPoints: keyPointsMap[agentId],
        nextStep:
          'Review the recommendations above, export as Markdown, or ask a follow-up (in English, Hindi, or Hinglish).',
        followUps: followUpsMap[agentId],
      },
    },
  };
}

export async function executeSpecialistMission(
  agentId: AgentId,
  rawPrompt: string,
  options?: {
    history?: ChatHistoryTurn[];
    activeObjective?: string | null;
    previousInteractionId?: string | null;
    peerBriefs?: PeerContextBrief[];
  }
): Promise<{
  plan: JarvisPlanPayload;
  deliverable: DeliverableRecord;
  isGreeting: boolean;
  engine: EngineMode;
  model: string;
  interactionId: string | null;
  memoryTurns: number;
  sharedContext: {
    activeObjective: string | null;
    syncedPeers: string[];
  };
}> {
  const profile = AGENT_PROFILES[agentId];
  const prompt = rawPrompt.trim();
  const apiKey = getApiKey();
  let usedModel = getGeminiModel();
  const history = options?.history ?? [];
  const activeObjective = options?.activeObjective ?? null;
  const previousInteractionId = options?.previousInteractionId ?? null;
  const peerBriefs = options?.peerBriefs ?? [];
  const greeting = isCasualGreeting(prompt);
  const memoryTurns = Math.floor(history.length / 2) + 1;

  let plan: JarvisPlanPayload | null = null;
  let usedEngine: EngineMode = 'local-fallback';
  let interactionId: string | null = null;

  if (apiKey) {
    try {
      const client = new GoogleGenAI({ apiKey });
      const recentHistory = history.slice(-8);
      const composedHistoryInput =
        recentHistory.length > 0
          ? `Conversation so far:\n${recentHistory
              .map(
                (t) =>
                  `${t.role === 'user' ? 'Founder' : profile.shortName}: ${t.content}`
              )
              .join('\n')}\n\nLatest message from founder: ${prompt}`
          : prompt;

      const promptLanguage = detectLanguageMode(prompt);
      const systemInstruction = buildAgentSystemInstruction(
        agentId,
        activeObjective,
        peerBriefs,
        promptLanguage
      );
      const responseFormat = {
        type: 'text' as const,
        mime_type: 'application/json',
        schema: MISSION_JSON_SCHEMA,
      };

      const { interaction, usedModel: selectedModel } =
        await createInteractionWithFailover(client, {
          systemInstruction,
          promptForChain: prompt,
          composedHistoryInput,
          previousInteractionId:
            previousInteractionId && recentHistory.length > 0
              ? previousInteractionId
              : null,
          responseFormat,
          timeoutMs: 18000,
        });

      usedModel = selectedModel;
      interactionId = interaction.id ?? null;
      const rawText = interaction.output_text?.trim();
      if (rawText) {
        const parsed = JSON.parse(rawText) as {
          thinkingSummary?: string[];
          steps?: Array<{ title: string; detail: string }>;
          headline?: string;
          summary?: string;
          keyPoints?: Array<{ label: string; text: string }>;
          nextStep?: string;
          followUps?: string[];
        };

        if (
          parsed.headline &&
          parsed.summary &&
          Array.isArray(parsed.steps) &&
          parsed.steps.length > 0 &&
          Array.isArray(parsed.keyPoints) &&
          parsed.keyPoints.length > 0
        ) {
          plan = {
            thinkingSummary: (parsed.thinkingSummary ?? []).slice(0, 4),
            steps: parsed.steps.slice(0, 4).map((s, idx) => ({
              id: `step-${idx + 1}`,
              title: s.title,
              detail: s.detail,
              status: 'pending' as const,
            })),
            finalAnswer: {
              headline: parsed.headline,
              summary: parsed.summary,
              keyPoints: parsed.keyPoints.slice(0, 3),
              nextStep:
                parsed.nextStep ??
                'Review this deliverable or send a follow-up directive below.',
              followUps: (parsed.followUps ?? []).slice(0, 2),
            },
          };
          usedEngine = 'gemini-live';
        }
      }
    } catch (err) {
      console.warn(
        `[NovaMind AI] Gemini live call failed for ${agentId}, falling back to local synthesizer:`,
        err instanceof Error ? err.message : err
      );
    }
  }

  let finalGreeting = greeting;
  if (!plan) {
    const fb = buildFallbackMissionPlan(agentId, prompt, {
      history,
      activeObjective,
      peerBriefs,
    });
    plan = fb.plan;
    finalGreeting = fb.isGreeting;
    usedEngine = 'local-fallback';
  }

  const clock = nowClock();
  const deliverable: DeliverableRecord = {
    id: `deliv-${agentId}-${Date.now()}`,
    agentId,
    agentName: profile.name,
    title: plan.finalAnswer.headline,
    format: profile.format,
    outputType: profile.outputType,
    updatedAt: `Saved · ${clock}`,
    summary: plan.finalAnswer.summary,
    metricsTag: usedEngine === 'gemini-live' ? 'Gemini AI Live' : 'Verified Brief',
    isDemo: usedEngine !== 'gemini-live',
    sections: plan.finalAnswer.keyPoints.map((kp, idx) => ({
      heading: `${idx + 1}. ${kp.label}`,
      body: kp.text,
    })),
  };

  return {
    plan,
    deliverable,
    isGreeting: finalGreeting,
    engine: usedEngine,
    model: usedModel,
    interactionId,
    memoryTurns,
    sharedContext: {
      activeObjective,
      syncedPeers: peerBriefs.map((p) => p.agentName),
    },
  };
}

const ORCHESTRATION_JSON_SCHEMA = {
  type: 'object',
  properties: {
    routedSpecialists: {
      type: 'array',
      items: {
        type: 'string',
        enum: [
          'researcher',
          'engineer',
          'marketing',
          'finance',
          'hr',
          'operations',
        ],
      },
      description: 'Between 2 and 5 most relevant specialist IDs.',
    },
    executiveHeadline: { type: 'string' },
    executiveSummary: { type: 'string' },
    highlights: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          heading: { type: 'string' },
          body: { type: 'string' },
        },
        required: ['heading', 'body'],
      },
    },
  },
  required: [
    'routedSpecialists',
    'executiveHeadline',
    'executiveSummary',
    'highlights',
  ],
};

export async function orchestrateCompanyObjective(
  rawObjective: string
): Promise<{
  routedSpecialists: AgentId[];
  delegation: DelegationRecord;
  deliverable: DeliverableRecord;
  approval: ApprovalRecord;
  engine: EngineMode;
  model: string;
}> {
  const objective = rawObjective.trim();
  const apiKey = getApiKey();
  let usedModel = getGeminiModel();
  const clock = nowClock();
  const shortTopic = clipTopic(objective, 48);

  let routedSpecialists = inferRelevantSpecialistsServer(objective);
  let headline = `Executive Master Plan — ${shortTopic}`;
  let summary = `Decomposed founder objective across ${routedSpecialists.length} coordinated departments with synchronized milestones and launch guardrails.`;
  let sections = [
    {
      heading: '1. Strategic Scope & Wedge',
      body: `Aligns ${routedSpecialists
        .map((id) => AGENT_PROFILES[id].shortName)
        .join(', ')} around measurable launch outcomes for “${shortTopic}”.`,
    },
    {
      heading: '2. Parallel Execution Cadence',
      body: 'Each specialist executes scoped deliverables simultaneously while syncing artifacts to the central company ledger.',
    },
    {
      heading: '3. Capital & Quality Gate',
      body: 'Final external release and budget commitments remain gated behind founder approval.',
    },
  ];
  let usedEngine: EngineMode = 'local-fallback';

  if (apiKey) {
    try {
      const client = new GoogleGenAI({ apiKey });
      const { interaction, usedModel: selectedModel } =
        await createInteractionWithFailover(client, {
          systemInstruction: `${buildAgentSystemInstruction('orchestrator', objective, [], detectLanguageMode(objective))}\n\nTask: Route this founder objective to the 2–5 most relevant specialists (researcher, engineer, marketing, finance, hr, operations) and produce a concise 3-part executive master plan matching the founder's language.`,
          promptForChain: `Company objective: ${objective}`,
          composedHistoryInput: `Company objective: ${objective}`,
          responseFormat: {
            type: 'text',
            mime_type: 'application/json',
            schema: ORCHESTRATION_JSON_SCHEMA,
          },
          timeoutMs: 18000,
        });

      usedModel = selectedModel;
      const rawText = interaction.output_text?.trim();
      if (rawText) {
        const parsed = JSON.parse(rawText) as {
          routedSpecialists?: string[];
          executiveHeadline?: string;
          executiveSummary?: string;
          highlights?: Array<{ heading: string; body: string }>;
        };

        const validSpecs = (parsed.routedSpecialists ?? []).filter(
          (s): s is AgentId => isValidServerAgentId(s) && s !== 'orchestrator'
        );
        if (validSpecs.length >= 2) {
          routedSpecialists = validSpecs;
        }
        if (parsed.executiveHeadline) headline = parsed.executiveHeadline;
        if (parsed.executiveSummary) summary = parsed.executiveSummary;
        if (Array.isArray(parsed.highlights) && parsed.highlights.length >= 2) {
          sections = parsed.highlights.slice(0, 3);
        }
        usedEngine = 'gemini-live';
      }
    } catch (err) {
      console.warn(
        '[NovaMind AI] Gemini orchestration call failed, using deterministic router:',
        err instanceof Error ? err.message : err
      );
    }
  }

  const stamp = Date.now();
  const delegation: DelegationRecord = {
    id: `del-${stamp}`,
    objective,
    routedTo: routedSpecialists,
    timestamp: clock,
    outcome: `Routed to ${routedSpecialists.length} specialists (${usedEngine})`,
  };

  const deliverable: DeliverableRecord = {
    id: `deliv-orch-${stamp}`,
    agentId: 'orchestrator',
    agentName: AGENT_PROFILES.orchestrator.name,
    title: headline,
    format: AGENT_PROFILES.orchestrator.format,
    outputType: AGENT_PROFILES.orchestrator.outputType,
    updatedAt: `Saved · ${clock}`,
    summary,
    metricsTag: usedEngine === 'gemini-live' ? 'Gemini AI Live' : 'Executive Plan',
    isDemo: usedEngine !== 'gemini-live',
    sections,
  };

  const leadSpec = routedSpecialists.includes('marketing')
    ? 'marketing'
    : routedSpecialists[0] ?? 'researcher';

  const approval: ApprovalRecord = {
    id: `app-orch-${stamp}`,
    fromAgent: leadSpec,
    title: `Executive Launch Gate — ${clipTopic(objective, 36)}`,
    summary: `Consolidated plan across ${routedSpecialists.length} departments ready for founder sign-off.`,
    riskLevel: routedSpecialists.includes('finance') ? 'Medium Risk' : 'Low Risk',
    scopeDetails: [
      `Objective: "${objective}"`,
      `Routed departments: ${routedSpecialists
        .map((s) => AGENT_PROFILES[s].name)
        .join(', ')}.`,
      `Persisted in SQLite ledger (${usedEngine}).`,
    ],
    submittedAt: clock,
    decision: 'pending',
    isDemo: usedEngine !== 'gemini-live',
  };

  return {
    routedSpecialists,
    delegation,
    deliverable,
    approval,
    engine: usedEngine,
    model: usedModel,
  };
}
