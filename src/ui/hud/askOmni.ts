// C5.1 Optional "Ask OMNI anything" (PLAN.md §4.6): 100% offline anatomy retrieval with opt-in proxy mode.
import { useEffect, useState } from 'react';
import type { AnatomyDatabase, AnatomyEntry } from '../../data/types';

export interface AiHostConfig {
  enabled: boolean;
  proxyUrl: string;
}

const STORAGE_KEY = 'wanderpaw.aiHost';
const DEFAULT_CONFIG: AiHostConfig = { enabled: false, proxyUrl: '' };
const listeners = new Set<(c: AiHostConfig) => void>();

export function getAiHostConfig(): AiHostConfig {
  try {
    if (typeof window === 'undefined') return DEFAULT_CONFIG;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<AiHostConfig>;
    return {
      enabled: Boolean(parsed.enabled),
      proxyUrl: typeof parsed.proxyUrl === 'string' ? parsed.proxyUrl : '',
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function setAiHostConfig(next: AiHostConfig): void {
  const clean: AiHostConfig = { enabled: Boolean(next.enabled), proxyUrl: next.proxyUrl.trim() };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((fn) => fn(clean));
}

export function useAiHostConfig(): [AiHostConfig, (next: AiHostConfig) => void] {
  const [cfg, setCfg] = useState<AiHostConfig>(getAiHostConfig);
  useEffect(() => {
    const fn = (v: AiHostConfig) => setCfg(v);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return [cfg, setAiHostConfig];
}

const STOP_WORDS = new Set([
  'a',
  'an',
  'and',
  'are',
  'as',
  'at',
  'be',
  'between',
  'by',
  'can',
  'could',
  'describe',
  'do',
  'does',
  'explain',
  'for',
  'from',
  'how',
  'in',
  'is',
  'it',
  'me',
  'of',
  'on',
  'or',
  'tell',
  'that',
  'the',
  'this',
  'to',
  'what',
  'where',
  'which',
  'why',
  'with',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

/** Rank `anatomy` entries matching keywords in `question`. */
export function searchAnatomy(
  question: string,
  anatomy: AnatomyDatabase,
  limit = 3,
): Array<[string, AnatomyEntry]> {
  const tokens = tokenize(question);
  if (tokens.length === 0) return [];

  const scored: Array<{ id: string; entry: AnatomyEntry; score: number }> = [];
  for (const [id, entry] of Object.entries(anatomy)) {
    const idNorm = id.replace(/_/g, ' ');
    const nameLow = entry.name.toLowerCase();
    const latinLow = (entry.latin ?? '').toLowerCase();
    const sysLow = entry.system.toLowerCase();
    const zoneLow = entry.zone.replace(/_/g, ' ').toLowerCase();
    const bodyLow = `${entry.function} ${entry.funFact ?? ''}`.toLowerCase();

    let score = 0;
    for (const tok of tokens) {
      if (idNorm.includes(tok)) score += 6;
      if (nameLow.includes(tok)) score += 6;
      if (latinLow.includes(tok)) score += 6;
      if (sysLow.includes(tok) || zoneLow.includes(tok)) score += 3;
      if (bodyLow.includes(tok)) score += 2;
    }
    if (score > 0) scored.push({ id, entry, score });
  }

  scored.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  return scored.slice(0, limit).map((s) => [s.id, s.entry]);
}

/** Grounded system + factual context block for an optional external LLM proxy. */
export function buildGroundedPrompt(question: string, matches: Array<[string, AnatomyEntry]>): string {
  const context = matches
    .map(
      ([id, e]) =>
        `- ${id} (${e.name}${e.latin ? ` / ${e.latin}` : ''}, system: ${e.system}, zone: ${e.zone}): ${e.function}${
          e.funFact ? ` Note: ${e.funFact}` : ''
        }`,
    )
    .join('\n');
  return [
    'You are OMNI, the ship AI of Wanderpaw Omnibus. Answer concisely in a dry, witty, kind clinical voice using ONLY the grounded facts below.',
    '',
    'Grounded Anatomy Facts:',
    context || '(No matching entries in loaded anatomy database.)',
    '',
    `Pilot Question: ${question.trim()}`,
  ].join('\n');
}

export interface AskOmniReply {
  answer: string;
  citations: string[];
  mode: 'offline' | 'proxy';
}

/** Synthesize a concise, grounded response strictly from local `anatomy.json` entries (100% offline). */
export function answerOffline(question: string, anatomy: AnatomyDatabase): AskOmniReply {
  const trimmed = question.trim();
  if (!trimmed) {
    return {
      answer: 'State a clinical landmark, Latin term, or physiological question and I will cross-reference the atlas.',
      citations: [],
      mode: 'offline',
    };
  }
  const matches = searchAnatomy(trimmed, anatomy, 3);
  if (matches.length === 0) {
    return {
      answer:
        'Nothing in my loaded anatomical database matched those terms cleanly. Try naming an organ, Latin structure, or comparative fox landmark.',
      citations: [],
      mode: 'offline',
    };
  }
  const [, top] = matches[0]!;
  const extra =
    matches.length > 1
      ? ` Related structures: ${matches
          .slice(1)
          .map(([, e]) => e.name)
          .join(', ')}.`
      : '';
  const note = top.funFact ? ` ${top.funFact}` : '';
  return {
    answer: `${top.name}${top.latin ? ` (${top.latin})` : ''} — ${top.function}${note}${extra}`,
    citations: matches.map(([id]) => id),
    mode: 'offline',
  };
}

/** Ask OMNI using an optional configured proxy URL, automatically falling back to local grounded retrieval if offline. */
export async function askOmni(
  question: string,
  anatomy: AnatomyDatabase,
  config: AiHostConfig,
): Promise<AskOmniReply> {
  const matches = searchAnatomy(question, anatomy, 3);
  const proxy = config.proxyUrl.trim();
  if (!config.enabled || !proxy) {
    return answerOffline(question, anatomy);
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(proxy, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: question.trim(),
        prompt: buildGroundedPrompt(question, matches),
        citations: matches.map(([id]) => id),
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return answerOffline(question, anatomy);
    const data = (await res.json()) as { answer?: unknown };
    if (typeof data.answer === 'string' && data.answer.trim()) {
      return {
        answer: data.answer.trim(),
        citations: matches.map(([id]) => id),
        mode: 'proxy',
      };
    }
  } catch {
    /* offline or proxy error → grounded local fallback */
  }
  return answerOffline(question, anatomy);
}
