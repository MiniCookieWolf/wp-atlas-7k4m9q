import { lazy, Suspense } from 'react';
import { useSession } from './state';
import { SCREENS } from './game/scenes/screenRegistry';
import { useBackButton } from './game/scenes/flow';
import { LoadingSplash } from './ui/kit';

// The 3D scene is code-split so menus load fast on phones.
const Exploration = lazy(() => import('./game/scenes/Exploration'));

export default function App() {
  const screen = useSession((s) => s.screen);
  useBackButton();
  if (screen === 'exploration') {
    return (
      <Suspense
        fallback={
          <main className="wp-screen">
            <div className="wp-screen-inner wp-screen-inner--center">
              <LoadingSplash message="Initializing 3D anatomical tour…" />
            </div>
          </main>
        }
      >
        <Exploration />
      </Suspense>
    );
  }
  const ScreenComponent = SCREENS[screen];
  return <ScreenComponent />;
}
