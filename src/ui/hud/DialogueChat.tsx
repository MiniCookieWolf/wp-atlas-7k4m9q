import { useEffect, useRef, useState } from 'react';
import { assetUrl } from '../../data/loader';
import { useSession, useSettings, type DialogueMessage } from '../../state';
import { EXPRESSION_LABELS } from './dialogueFeed';

interface DialogueChatProps {
  hidden?: boolean;
}

const isStageDirection = (text: string) => /^\*.*\*$/.test(text.trim());

function DialogueRow({ msg }: { msg: DialogueMessage }) {
  const stage = isStageDirection(msg.text);
  const expLabel = EXPRESSION_LABELS[msg.expression] ?? msg.expression;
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
        <p className={`wp-dialogue-msg__text${stage ? ' wp-dialogue-msg__text--stage' : ''}`}>
          {msg.text}
        </p>
      </div>
    </div>
  );
}

export function DialogueChat({ hidden = false }: DialogueChatProps) {
  const dialogueLog = useSession((s) => s.dialogueLog);
  const subtitles = useSettings((s) => s.subtitles);

  const [collapsed, setCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 640 || window.innerHeight <= 520 : false,
  );
  const [peekMsg, setPeekMsg] = useState<DialogueMessage | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  const listRef = useRef<HTMLDivElement>(null);
  const lastSeenIdRef = useRef<number>(0);

  useEffect(() => {
    const latest = dialogueLog[dialogueLog.length - 1];
    if (!latest) {
      lastSeenIdRef.current = 0;
      const t = setTimeout(() => {
        setPeekMsg(null);
        setUnreadCount(0);
      }, 0);
      return () => clearTimeout(t);
    }

    if (latest.id === lastSeenIdRef.current) return;
    lastSeenIdRef.current = latest.id;

    if (!collapsed) {
      const el = listRef.current;
      if (el) {
        const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 64;
        if (nearBottom) {
          requestAnimationFrame(() => {
            el.scrollTop = el.scrollHeight;
          });
        }
      }
      return;
    }

    const showTimer = setTimeout(() => {
      setUnreadCount((n) => n + 1);
      setPeekMsg(latest);
    }, 0);
    const hideTimer = setTimeout(() => {
      setPeekMsg((cur) => (cur?.id === latest.id ? null : cur));
    }, 6200);
    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
    };
  }, [dialogueLog, collapsed]);

  const openChat = () => {
    setCollapsed(false);
    setUnreadCount(0);
    setPeekMsg(null);
    requestAnimationFrame(() => {
      const el = listRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    });
  };

  if (hidden || !subtitles) return null;

  return (
    <aside className="wp-dialogue-wrap" aria-label="Comms dialogue feed">
      {collapsed ? (
        <div className="wp-dialogue-dock wp-hud-interactive">
          <button
            type="button"
            className="wp-btn wp-btn--secondary wp-dialogue-toggle"
            aria-label="Open dialogue chat"
            onClick={openChat}
          >
            <span className="wp-dialogue-live-dot" aria-hidden="true" />
            <span>Comms</span>
            {unreadCount > 0 && <span className="wp-dialogue-badge">{unreadCount}</span>}
          </button>

          {peekMsg && (
            <button
              type="button"
              className="wp-dialogue-peek"
              aria-label="Open full dialogue chat"
              onClick={openChat}
            >
              <DialogueRow msg={peekMsg} />
            </button>
          )}
        </div>
      ) : (
        <section className="wp-dialogue-chat wp-hud-interactive" aria-live="polite">
          <header className="wp-dialogue-chat__head">
            <div className="wp-dialogue-chat__title">
              <span className="wp-dialogue-live-dot" aria-hidden="true" />
              <span>Comms</span>
              <span className="wp-dialogue-count wp-tabular">{dialogueLog.length}</span>
            </div>
            <button
              type="button"
              className="wp-dialogue-collapse-btn"
              aria-label="Collapse dialogue chat"
              onClick={() => setCollapsed(true)}
            >
              _
            </button>
          </header>

          <div ref={listRef} className="wp-dialogue-chat__list">
            {dialogueLog.length === 0 ? (
              <p className="wp-dialogue-empty">Telemetry link ready. Explore or scan to begin comms.</p>
            ) : (
              dialogueLog.map((msg) => <DialogueRow key={msg.id} msg={msg} />)
            )}
          </div>
        </section>
      )}
    </aside>
  );
}
