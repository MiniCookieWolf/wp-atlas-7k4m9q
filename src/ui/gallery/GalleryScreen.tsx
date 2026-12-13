// Gallery (C5.4): inspect 3D models and animations, browse reference art, and play every voice clip.
import { lazy, Suspense, useEffect, useState } from 'react';
import { voicePlayer } from '../../audio/voice';
import { goBack } from '../../game/scenes/flow';
import { LoadingSplash } from '../kit';
import { ReferenceGallery } from './ReferenceGallery';
import { VoiceArchive } from './VoiceArchive';
import './gallery.css';

const ModelGallery = lazy(() => import('./ModelGallery'));

type Tab = 'models' | 'refs' | 'voices';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'models', label: 'Models', icon: '◈' },
  { id: 'refs', label: 'References', icon: '▣' },
  { id: 'voices', label: 'Voices', icon: '♪' },
];

export function GalleryScreen() {
  const [tab, setTab] = useState<Tab>('models');
  useEffect(() => () => voicePlayer.stop(), []);
  useEffect(() => {
    if (tab !== 'voices') voicePlayer.stop();
  }, [tab]);

  return (
    <main className="wpg">
      <header className="wpg-top">
        <button type="button" className="wpg-back" onClick={() => goBack()} aria-label="Back to main menu">
          ←
        </button>
        <h1 className="wpg-title">Gallery</h1>
        <nav className="wpg-tabs" role="tablist" aria-label="Gallery sections">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={`wpg-tab${tab === t.id ? ' is-active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              <span aria-hidden="true">{t.icon}</span> {t.label}
            </button>
          ))}
        </nav>
      </header>
      <section className="wpg-body">
        {tab === 'models' && (
          <Suspense fallback={<LoadingSplash message="Loading model viewer…" />}>
            <ModelGallery />
          </Suspense>
        )}
        {tab === 'refs' && <ReferenceGallery />}
        {tab === 'voices' && <VoiceArchive />}
      </section>
    </main>
  );
}
