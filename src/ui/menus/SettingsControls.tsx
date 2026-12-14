import { useState } from 'react';
import { APP_VERSION, CHANGELOG } from '../../data/changelog';
import {
  clearAutopilotFailures,
  formatAutopilotFailuresMarkdown,
  getAutopilotFailures,
} from '../../game/systems/autopilotTelemetry';
import { useSettings, type CameraMode, type Quality } from '../../state';
import { checkForUpdate, type UpdateResult } from '../../pwa/update';
import { useAiHostConfig } from '../hud/askOmni';
import { Button, Modal, Panel, Slider, Toggle, useColorBlindSafe } from '../kit';

const QUALITY_OPTIONS: { value: Quality; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

const UPDATE_HINT: Record<UpdateResult | 'checking' | 'idle', string> = {
  idle: 'Download the newest version now and reload',
  checking: 'Looking for a newer version…',
  updating: 'New version found. Installing and reloading…',
  latest: `You have the newest version (v${APP_VERSION})`,
  offline: 'Could not reach the server. Check your connection and try again',
  unsupported: 'Reloading to fetch the newest files…',
};

const CAMERA_OPTIONS: { value: CameraMode; label: string }[] = [
  { value: 'third', label: '3rd Person' },
  { value: 'first', label: '1st Person' },
];

export function SettingsControls({ compact = false }: { compact?: boolean }) {
  const settings = useSettings();
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDebug, setConfirmDebug] = useState(false);
  const [showChangelog, setShowChangelog] = useState(false);
  const [failureCount, setFailureCount] = useState(() => getAutopilotFailures().length);
  const [copiedFailures, setCopiedFailures] = useState(false);
  const [update, setUpdate] = useState<UpdateResult | 'checking' | null>(null);
  const [cbSafe, setCbSafe] = useColorBlindSafe();
  const [aiHost, setAiHost] = useAiHostConfig();

  const uiScale = settings.uiScale ?? 1;
  const showCrosshair = settings.showCrosshair ?? true;
  const debugUnlockAll = settings.debugUnlockAll ?? false;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: compact ? 12 : 16 }}>
      <Panel>
        <div className="wp-row">
          <div className="wp-row__label">
            <span className="wp-row__title">Graphics Quality</span>
            <span className="wp-row__hint">Low disables bloom & shadows for older phones</span>
          </div>
          <div className="wp-seg" role="group" aria-label="Graphics Quality">
            {QUALITY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`wp-seg__item${settings.quality === opt.value ? ' wp-seg__item--active' : ''}`}
                onClick={() => settings.set({ quality: opt.value })}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="wp-row">
          <div className="wp-row__label">
            <span className="wp-row__title">Default Camera</span>
            <span className="wp-row__hint">Starting view when entering exploration</span>
          </div>
          <div className="wp-seg" role="group" aria-label="Default Camera">
            {CAMERA_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`wp-seg__item${settings.defaultCamera === opt.value ? ' wp-seg__item--active' : ''}`}
                onClick={() => settings.set({ defaultCamera: opt.value })}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <Slider
          label="Master Volume"
          value={settings.volume.master}
          onChange={(master) => settings.set({ volume: { ...settings.volume, master } })}
        />
        <Slider
          label="Music Volume"
          value={settings.volume.music}
          onChange={(music) => settings.set({ volume: { ...settings.volume, music } })}
        />
        <Slider
          label="SFX Volume"
          value={settings.volume.sfx}
          onChange={(sfx) => settings.set({ volume: { ...settings.volume, sfx } })}
        />
        <Slider
          label="Voice Volume"
          hint="Spoken dialogue from OMNI and your classmate"
          value={settings.volume.voice ?? 1}
          onChange={(voice) => settings.set({ volume: { ...settings.volume, voice } })}
        />
      </Panel>

      <Panel>
        <Slider
          label="UI Size"
          hint="Scales HUD buttons, sliders, minimap, and touch controls"
          min={0.65}
          max={1.25}
          step={0.05}
          value={uiScale}
          onChange={(next) => settings.set({ uiScale: next })}
        />
        <Slider
          label="Text Size"
          hint="Scales menus, HUD labels, and anatomy cards"
          min={0.85}
          max={1.4}
          step={0.05}
          value={settings.textScale}
          onChange={(textScale) => settings.set({ textScale })}
        />
        <Slider
          label="Touch / Look Sensitivity"
          min={0.25}
          max={2}
          step={0.05}
          formatValue={(v) => `${v.toFixed(2)}×`}
          value={settings.touchSensitivity}
          onChange={(touchSensitivity) => settings.set({ touchSensitivity })}
        />
        <Toggle
          label="Invert Look Y"
          hint="Flight-sim style pitch inversion"
          checked={settings.invertY}
          onChange={(invertY) => settings.set({ invertY })}
        />
        <Toggle
          label="Center Crosshair"
          hint="Show center aiming reticle during flight"
          checked={showCrosshair}
          onChange={(next) => settings.set({ showCrosshair: next })}
        />
        <Toggle
          label="Clinic · Pelvic anatomy"
          hint="Show the vestibule and separate urinary and reproductive openings on the exam table."
          checked={settings.clinicPelvis}
          onChange={(clinicPelvis) => settings.set({ clinicPelvis })}
        />
        <Toggle
          label="Clinic · Mammary glands"
          hint="Show simple surface areola and nipple anatomy on the exam table. Hold Scan to locate the duct entrance into the internal mammary cutaway."
          checked={settings.clinicMammary}
          onChange={(clinicMammary) => settings.set({ clinicMammary })}
        />
        <Toggle
          label="Hide Omnibus in Hide UI mode"
          hint="Also hide the Omnibus exterior and cockpit when UI is hidden"
          checked={settings.hideBusInCleanView}
          onChange={(hideBusInCleanView) => settings.set({ hideBusInCleanView })}
        />
        <Toggle
          label="Subtitles & Comms Feed"
          hint="Show OMNI & classmate side-chat dialogue"
          checked={settings.subtitles}
          onChange={(subtitles) => settings.set({ subtitles })}
        />
        <Toggle
          label="Color-Blind-Safe Palette"
          hint="High-contrast system colors + geometric shape badges"
          checked={cbSafe}
          onChange={setCbSafe}
        />
        <div className="wp-row">
          <div className="wp-row__label">
            <span className="wp-row__title">Language</span>
            <span className="wp-row__hint">Additional languages planned after Wave 4</span>
          </div>
          <span className="wp-pill">English</span>
        </div>
      </Panel>

      <Panel>
        <Toggle
          label="Ask OMNI Mode (Beta)"
          hint="Adds an anatomy Q&A tab inside Field Journal (works 100% offline; optional proxy URL below)"
          checked={aiHost.enabled}
          onChange={(enabled) => setAiHost({ ...aiHost, enabled })}
        />
        {aiHost.enabled && (
          <div className="wp-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
            <label htmlFor="wp-ai-proxy" className="wp-row__label">
              <span className="wp-row__title">Optional LLM Proxy Endpoint</span>
              <span className="wp-row__hint">
                Leave blank for offline atlas lookup; keys never ship in client
              </span>
            </label>
            <input
              id="wp-ai-proxy"
              type="url"
              className="wp-input"
              placeholder="Leave blank for 100% offline anatomy Q&A"
              value={aiHost.proxyUrl}
              onChange={(e) => setAiHost({ ...aiHost, proxyUrl: e.target.value })}
            />
          </div>
        )}
      </Panel>

      <Panel>
        <Toggle
          label="Unlock All Teleports & Unlocks (Debug)"
          hint="Allow Instant Teleport to undiscovered areas and bypass 10%/25% discovery locks"
          checked={debugUnlockAll}
          onChange={(next) => {
            if (next) setConfirmDebug(true);
            else settings.set({ debugUnlockAll: false });
          }}
        />
        {(debugUnlockAll || failureCount > 0) && (
          <div className="wp-row">
            <div className="wp-row__label">
              <span className="wp-row__title">Autopilot Failure Log ({failureCount})</span>
              <span className="wp-row__hint">
                Records unreachable targets &amp; exact Omnibus coordinates for docs/AUTOPILOT_ISSUES.md
              </span>
            </div>
            <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
              <Button
                variant="secondary"
                disabled={failureCount === 0}
                onClick={() => {
                  const md = formatAutopilotFailuresMarkdown();
                  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                    void navigator.clipboard.writeText(md).then(() => {
                      setCopiedFailures(true);
                      setTimeout(() => setCopiedFailures(false), 2000);
                    });
                  }
                }}
              >
                {copiedFailures ? 'Copied!' : 'Copy Agent Report'}
              </Button>
              {failureCount > 0 && (
                <Button
                  variant="danger"
                  onClick={() => {
                    clearAutopilotFailures();
                    setFailureCount(0);
                    setCopiedFailures(false);
                  }}
                >
                  Clear
                </Button>
              )}
            </div>
          </div>
        )}
      </Panel>

      <Panel>
        <div className="wp-row">
          <div className="wp-row__label">
            <span className="wp-row__title">Field Journal Progress</span>
            <span className="wp-row__hint">
              Clear scanned anatomy entries, zone discoveries, and replay the intro
            </span>
          </div>
          <Button variant="danger" onClick={() => setConfirmReset(true)}>
            Reset Progress
          </Button>
        </div>
      </Panel>

      <Panel>
        <div className="wp-row">
          <div className="wp-row__label">
            <span className="wp-row__title">Wanderpaw Omnibus v{APP_VERSION}</span>
            <span className="wp-row__hint">Version history &amp; anatomical atlas release notes</span>
          </div>
          <Button variant="secondary" onClick={() => setShowChangelog((v) => !v)}>
            {showChangelog ? 'Hide Changelog' : 'View Changelog'}
          </Button>
        </div>
        <div className="wp-row">
          <div className="wp-row__label">
            <span className="wp-row__title">Updates</span>
            <span className="wp-row__hint" role="status" aria-live="polite">
              {UPDATE_HINT[update ?? 'idle']}
            </span>
          </div>
          <Button
            variant="secondary"
            disabled={update === 'checking' || update === 'updating'}
            onClick={() => {
              setUpdate('checking');
              void checkForUpdate().then(setUpdate);
            }}
          >
            {update === 'checking' ? 'Checking…' : update === 'updating' ? 'Updating…' : 'Check for Update'}
          </Button>
        </div>
        {showChangelog && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 10 }}>
            {CHANGELOG.map((rel) => (
              <div
                key={rel.version}
                style={{
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: 'rgba(13, 19, 30, 0.55)',
                  border: '1px solid rgba(244, 198, 122, 0.18)',
                }}
              >
                <div
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}
                >
                  <strong style={{ color: 'var(--wp-accent-primary)', fontFamily: 'var(--wp-font-display)' }}>
                    v{rel.version} · {rel.title}
                  </strong>
                  <span style={{ fontSize: '0.78em', color: 'var(--wp-hud-muted)' }}>{rel.date}</span>
                </div>
                <ul
                  style={{
                    margin: '6px 0 0',
                    paddingLeft: 18,
                    fontSize: '0.84em',
                    lineHeight: 1.45,
                    color: 'var(--wp-hud-ink)',
                  }}
                >
                  {rel.items.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Modal open={confirmDebug} title="Are you sure?" onClose={() => setConfirmDebug(false)}>
        <p style={{ margin: '0 0 16px', color: 'var(--wp-card-muted)', lineHeight: 1.45 }}>
          Enabling Debug Unlock lets you Instant Teleport to undiscovered body areas and bypasses the 10%
          Clinical Exam Table and 25% classmate unlock requirements. You can turn this back off anytime in
          Settings.
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <Button variant="onCard" onClick={() => setConfirmDebug(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              settings.set({ debugUnlockAll: true });
              setConfirmDebug(false);
            }}
          >
            Yes, Enable Debug
          </Button>
        </div>
      </Modal>

      <Modal open={confirmReset} title="Reset all progress?" onClose={() => setConfirmReset(false)}>
        <p style={{ margin: '0 0 16px', color: 'var(--wp-card-muted)', lineHeight: 1.45 }}>
          This clears your Field Journal discoveries and resets the first-run intro flag on this device.
          Settings are kept.
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <Button variant="onCard" onClick={() => setConfirmReset(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              settings.resetProgress();
              setConfirmReset(false);
            }}
          >
            Yes, Reset
          </Button>
        </div>
      </Modal>
    </div>
  );
}
