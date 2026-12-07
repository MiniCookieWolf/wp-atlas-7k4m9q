import { useState } from 'react';
import { useSettings, type CameraMode, type Quality } from '../../state';
import { useAiHostConfig } from '../hud/askOmni';
import { Button, Modal, Panel, Slider, Toggle, useColorBlindSafe } from '../kit';

const QUALITY_OPTIONS: { value: Quality; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

const CAMERA_OPTIONS: { value: CameraMode; label: string }[] = [
  { value: 'third', label: '3rd Person' },
  { value: 'first', label: '1st Person' },
];

export function SettingsControls({ compact = false }: { compact?: boolean }) {
  const settings = useSettings();
  const [confirmReset, setConfirmReset] = useState(false);
  const [cbSafe, setCbSafe] = useColorBlindSafe();
  const [aiHost, setAiHost] = useAiHostConfig();

  const uiScale = settings.uiScale ?? 1;
  const showCrosshair = settings.showCrosshair ?? true;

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
              <span className="wp-row__hint">Leave blank for offline atlas lookup; keys never ship in client</span>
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
        <div className="wp-row">
          <div className="wp-row__label">
            <span className="wp-row__title">Field Journal Progress</span>
            <span className="wp-row__hint">Clear scanned anatomy entries and replay the intro</span>
          </div>
          <Button variant="danger" onClick={() => setConfirmReset(true)}>
            Reset Progress
          </Button>
        </div>
      </Panel>

      <Modal open={confirmReset} title="Reset all progress?" onClose={() => setConfirmReset(false)}>
        <p style={{ margin: '0 0 16px', color: 'var(--wp-card-muted)', lineHeight: 1.45 }}>
          This clears your Field Journal discoveries and resets the first-run intro flag on this device. Settings are
          kept.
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
