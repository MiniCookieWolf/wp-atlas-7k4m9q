import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  audioEngine,
  buildStageMask,
  computeCharDelayMs,
  computeSyllablePlan,
  resolveVoiceId,
  shouldTriggerSyllable,
} from '../../audio';
import { voicePlayer } from '../../audio/voice';
import { assetUrl } from '../../data/loader';
import { useSession, useSettings, type DialogueMessage } from '../../state';
import { EXPRESSION_LABELS } from './dialogueFeed';

interface DialogueChatProps {
  hidden?: boolean;
}

const MAX_PENDING_QUEUE = 2;
/** Longest wait for a voice clip before typing starts with Animalese chirps instead. */
const VOICE_WAIT_MS = 700;
/** Voice state of the active line: still loading, unvoiced (Animalese), or the clip length in ms. */
type VoiceState = 'pending' | number;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** Render dialogue text with paired `*...*` stage-direction spans formatted in italics without raw `*` marks. */
function renderFormattedText(text: string, limit = text.length): ReactNode {
  const mask = buildStageMask(text);
  const clamped = Math.max(0, Math.min(text.length, limit));
  const nodes: ReactNode[] = [];

  let i = 0;
  let chunkKey = 0;
  while (i < clamped) {
    const inStage = mask[i] ?? false;
    let buf = '';
    while (i < clamped && (mask[i] ?? false) === inStage) {
      const ch = text[i]!;
      if (!(inStage && ch === '*')) {
        buf += ch;
      }
      i += 1;
    }
    if (!buf) continue;
    if (inStage) {
      nodes.push(
        <em key={chunkKey++} className="wp-dialogue-stage-inline">
          {buf}
        </em>,
      );
    } else {
      nodes.push(<span key={chunkKey++}>{buf}</span>);
    }
  }
  return nodes;
}

function DialogueLogRow({ msg }: { msg: DialogueMessage }) {
  const expLabel = EXPRESSION_LABELS[msg.expression] ?? msg.expression;
  const fullStage = /^\*.*\*$/.test(msg.text.trim());
  return (
    <div className={`wp-dialogue-msg wp-dialogue-msg--${msg.speaker}`}>
      <div className={`wp-dialogue-avatar-ring wp-dialogue-avatar-ring--${msg.expression}`}>
        <img
          src={assetUrl(msg.portrait)}
          alt={`${msg.speakerName} (${expLabel})`}
          className="wp-dialogue-msg__avatar"
        />
      </div>
      <div className="wp-dialogue-msg__body">
        <div className="wp-dialogue-msg__meta">
          <span className={`wp-dialogue-msg__name wp-dialogue-msg__name--${msg.speaker}`}>
            {msg.speakerName}
          </span>
          <span className="wp-dialogue-msg__exp">{expLabel}</span>
        </div>
        <p className={`wp-dialogue-msg__text${fullStage ? ' wp-dialogue-msg__text--stage' : ''}`}>
          {renderFormattedText(msg.text)}
        </p>
      </div>
    </div>
  );
}

export function DialogueChat({ hidden = false }: DialogueChatProps) {
  const dialogueLog = useSession((s) => s.dialogueLog);
  const subtitles = useSettings((s) => s.subtitles);

  const [activeMsg, setActiveMsg] = useState<DialogueMessage | null>(null);
  const [revealedChars, setRevealedChars] = useState(0);
  const [logsOpen, setLogsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [voice, setVoice] = useState<VoiceState>(0);

  const queueRef = useRef<DialogueMessage[]>([]);
  const activeMsgRef = useRef<DialogueMessage | null>(null);
  const logsOpenRef = useRef(false);
  const lastSeenIdRef = useRef(0);
  const lastChirpAtRef = useRef(0);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    activeMsgRef.current = activeMsg;
    useSession.getState().setDialogueBusy(Boolean(activeMsg) || queueRef.current.length > 0 || voicePlayer.speaking);
  }, [activeMsg, voice]);

  useEffect(() => () => useSession.getState().setDialogueBusy(false), []);

  useEffect(() => {
    logsOpenRef.current = logsOpen;
  }, [logsOpen]);

  // Queue incoming dialogue lines cleanly and clear on reset.
  useEffect(() => {
    if (dialogueLog.length === 0) {
      queueRef.current = [];
      lastSeenIdRef.current = 0;
      const t = setTimeout(() => {
        setActiveMsg(null);
        setRevealedChars(0);
        setUnreadCount(0);
      }, 0);
      return () => clearTimeout(t);
    }

    const incoming = dialogueLog.filter((m) => m.id > lastSeenIdRef.current);
    if (incoming.length === 0) return;
    lastSeenIdRef.current = incoming[incoming.length - 1]!.id;

    const reduced = prefersReducedMotion();
    const shouldStartNow = activeMsgRef.current === null;
    const toQueue = shouldStartNow ? incoming.slice(1) : incoming;

    if (toQueue.length > 0) {
      queueRef.current = [...queueRef.current, ...toQueue].slice(-MAX_PENDING_QUEUE);
    }

    const t = setTimeout(() => {
      if (!logsOpenRef.current) {
        setUnreadCount((n) => n + incoming.length);
      }
      if (shouldStartNow) {
        const first = incoming[0]!;
        activeMsgRef.current = first;
        setActiveMsg(first);
        setRevealedChars(reduced ? first.text.length : 0);
      }
    }, 0);
    return () => clearTimeout(t);
  }, [dialogueLog]);

  const activeMask = useMemo(() => (activeMsg ? buildStageMask(activeMsg.text) : []), [activeMsg]);

  // Voice acting: speak the active line (src/audio/voice.ts). Typing waits briefly for the clip, then follows its pace.
  useEffect(() => {
    if (!activeMsg) {
      voicePlayer.stop();
      return;
    }
    let live = true;
    const start = setTimeout(() => live && setVoice('pending'), 0);
    const giveUp = setTimeout(() => {
      if (!live) return;
      live = false;
      voicePlayer.stop();
      setVoice(0);
    }, VOICE_WAIT_MS);
    void voicePlayer.speak(resolveVoiceId(activeMsg.speaker, activeMsg.speakerName), activeMsg.text).then((sec) => {
      if (!live) return;
      live = false;
      clearTimeout(giveUp);
      setVoice(sec ? sec * 1000 : 0);
    });
    return () => {
      live = false;
      clearTimeout(start);
      clearTimeout(giveUp);
    };
  }, [activeMsg]);
  useEffect(() => () => voicePlayer.stop(), []);

  // Typewriter reveal with punctuation pauses, Animalese gibberish chirps, and auto-collapse into compact Comms pill.
  useEffect(() => {
    if (!activeMsg) return;

    const totalLen = activeMsg.text.length;
    const reduced = prefersReducedMotion();

    if (voice === 'pending') return;
    const voicedMs = voice > 0 ? voice : 0;

    if (reduced && revealedChars < totalLen) {
      const t = setTimeout(() => setRevealedChars(totalLen), 0);
      return () => clearTimeout(t);
    }

    if (revealedChars < totalLen) {
      const voiceId = resolveVoiceId(activeMsg.speaker, activeMsg.speakerName);
      const inStage = activeMask[revealedChars] ?? false;
      // Voiced: spread the reveal over ~90% of the clip so the subtitle finishes just before the voice does.
      const delay = voicedMs
        ? Math.max(8, (voicedMs * 0.9) / Math.max(1, totalLen))
        : computeCharDelayMs(activeMsg.text, revealedChars, voiceId, inStage);
      const idx = revealedChars;

      const t = setTimeout(() => {
        if (!voicedMs && !hidden && subtitles && !logsOpenRef.current) {
          const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
          if (shouldTriggerSyllable(activeMsg.text[idx] ?? '', idx, nowMs - lastChirpAtRef.current)) {
            const plan = computeSyllablePlan({
              text: activeMsg.text,
              index: idx,
              voiceId,
              expression: activeMsg.expression,
              inStage,
            });
            if (plan) {
              audioEngine.playSpeechSyllable(plan);
              lastChirpAtRef.current = nowMs;
            }
          }
        }
        setRevealedChars(idx + 1);
      }, delay);
      return () => clearTimeout(t);
    }

    // Hold the finished line; a voiced line always gets to finish speaking.
    const holdMs = Math.max(queueRef.current.length > 0 ? 1800 : 3800, reduced ? voicedMs + 500 : voicedMs * 0.1 + 600);
    const holdTimer = setTimeout(() => {
      const next = queueRef.current.shift() ?? null;
      activeMsgRef.current = next;
      setActiveMsg(next);
      setRevealedChars(next && reduced ? next.text.length : 0);
    }, holdMs);
    return () => clearTimeout(holdTimer);
  }, [activeMsg, activeMask, revealedChars, hidden, subtitles, voice]);

  // Close Comms Logs modal on Escape.
  useEffect(() => {
    if (!logsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setLogsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [logsOpen]);

  // Scroll logs to newest entry when opened or appended.
  useEffect(() => {
    if (!logsOpen) return;
    const raf = requestAnimationFrame(() => {
      const el = listRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    });
    return () => cancelAnimationFrame(raf);
  }, [logsOpen, dialogueLog.length]);

  const openLogs = () => {
    setLogsOpen(true);
    setUnreadCount(0);
  };

  if (hidden || !subtitles) return null;

  const isTyping = activeMsg !== null && revealedChars < activeMsg.text.length;
  const activeExpLabel = activeMsg ? (EXPRESSION_LABELS[activeMsg.expression] ?? activeMsg.expression) : '';

  return (
    <>
      <aside className="wp-dialogue-wrap" aria-label="Comms dialogue feed">
        {activeMsg ? (
          <button
            type="button"
            className="wp-subtitle-bar wp-hud-interactive"
            aria-label={isTyping ? 'Finish subtitle text' : 'Open comms log'}
            onClick={() => {
              if (isTyping) {
                setRevealedChars(activeMsg.text.length);
              } else {
                openLogs();
              }
            }}
          >
            <div className={`wp-dialogue-avatar-ring wp-dialogue-avatar-ring--${activeMsg.expression}`}>
              <img
                src={assetUrl(activeMsg.portrait)}
                alt={`${activeMsg.speakerName} (${activeExpLabel})`}
                className="wp-dialogue-msg__avatar"
              />
            </div>
            <div className="wp-subtitle-bar__body">
              <div className="wp-dialogue-msg__meta">
                <span className={`wp-dialogue-msg__name wp-dialogue-msg__name--${activeMsg.speaker}`}>
                  {activeMsg.speakerName}
                </span>
                <span className="wp-dialogue-msg__exp">{activeExpLabel}</span>
              </div>
              <p className="wp-subtitle-bar__text">
                {renderFormattedText(activeMsg.text, revealedChars)}
                {isTyping && <span className="wp-subtitle-caret" aria-hidden="true" />}
              </p>
            </div>
          </button>
        ) : (
          <button
            type="button"
            className="wp-btn wp-btn--secondary wp-comms-mini-btn wp-hud-interactive"
            aria-label="Open comms log"
            onClick={openLogs}
          >
            <span className="wp-dialogue-live-dot" aria-hidden="true" />
            <span>Comms</span>
            {unreadCount > 0 && <span className="wp-dialogue-badge">{unreadCount}</span>}
          </button>
        )}
      </aside>

      {logsOpen && (
        <div
          className="wp-modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLogsOpen(false);
          }}
        >
          <section className="wp-modal wp-comms-modal wp-hud-interactive" role="dialog" aria-label="Comms log">
            <header className="wp-comms-modal__head">
              <div className="wp-dialogue-chat__title">
                <span className="wp-dialogue-live-dot" aria-hidden="true" />
                <span>Comms Log</span>
                <span className="wp-dialogue-count wp-tabular">{dialogueLog.length}</span>
              </div>
              <button
                type="button"
                className="wp-btn wp-btn--secondary wp-comms-modal__close"
                aria-label="Close comms log"
                onClick={() => setLogsOpen(false)}
              >
                Close
              </button>
            </header>

            <div ref={listRef} className="wp-dialogue-chat__list">
              {dialogueLog.length === 0 ? (
                <p className="wp-dialogue-empty">Telemetry link ready. Explore or scan to begin comms.</p>
              ) : (
                dialogueLog.map((msg) => <DialogueLogRow key={msg.id} msg={msg} />)
              )}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
