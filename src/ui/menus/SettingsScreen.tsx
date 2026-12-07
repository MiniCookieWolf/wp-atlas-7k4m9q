import { ScreenShell } from '../kit';
import { SettingsControls } from './SettingsControls';

export function SettingsScreen() {
  return (
    <ScreenShell title="Settings" subtitle="Graphics, UI scale, controls, audio, and accessibility preferences">
      <SettingsControls />
    </ScreenShell>
  );
}
