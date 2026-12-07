import { Card, Panel, ScreenShell } from '../kit';

export function CreditsScreen() {
  return (
    <ScreenShell title="Credits" subtitle="Wanderpaw Omnibus — Anatomical Field Explorer">
      <Card>
        <h2 style={{ margin: '0 0 8px', fontFamily: 'var(--wp-font-display)', fontSize: '1.2em' }}>Project Team</h2>
        <p style={{ margin: 0, lineHeight: 1.5, color: 'var(--wp-card-muted)' }}>
          Created and directed by the project owner, co-developed by <strong style={{ color: 'var(--wp-card-ink)' }}>Claude</strong>{' '}
          (3D systems, flight, validation, modeling) and <strong style={{ color: 'var(--wp-card-ink)' }}>Gemini</strong>{' '}
          (UI/HUD, concept art, writing, anatomical database).
        </p>
      </Card>

      <Panel>
        <h2 style={{ margin: '0 0 10px', fontFamily: 'var(--wp-font-display)', fontSize: '1.15em' }}>
          Anatomical & Reference Standards
        </h2>
        <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.65, color: 'var(--wp-hud-muted)' }}>
          <li>
            <strong style={{ color: 'var(--wp-hud-ink)' }}>Terminologia Anatomica (TA2)</strong> — Human/generalized
            mammal visceral and systemic nomenclature.
          </li>
          <li>
            <strong style={{ color: 'var(--wp-hud-ink)' }}>Nomina Anatomica Veterinaria (NAV)</strong> — Comparative
            canid craniofacial, dental, and caudal nomenclature for <em>Vulpes vulpes</em>.
          </li>
          <li>
            <strong style={{ color: 'var(--wp-hud-ink)' }}>BodyParts3D</strong> — © The Database Center for Life
            Science, licensed under CC Attribution 4.0 International (human-curriculum interior zone base meshes).
          </li>
          <li>
            <strong style={{ color: 'var(--wp-hud-ink)' }}>Z-Anatomy</strong> — Used strictly as anatomical visual
            reference (CC BY-SA 4.0); zero Z-Anatomy geometry is shipped.
          </li>
        </ul>
      </Panel>

      <Panel>
        <h2 style={{ margin: '0 0 10px', fontFamily: 'var(--wp-font-display)', fontSize: '1.15em' }}>
          Audio &amp; Open-Source Stack
        </h2>
        <p style={{ margin: 0, color: 'var(--wp-hud-muted)', lineHeight: 1.55 }}>
          All physiological ambience (heartbeat, breathing), scanner chimes, and transition whoosh SFX are synthesized
          procedurally in-browser via the Web Audio API (no third-party audio samples required). Built with TypeScript,
          React, Three.js, React Three Fiber, Drei, Zustand, three-mesh-bvh, and Vite. Full asset attributions are
          maintained in <code>docs/asset-licenses.md</code>.
        </p>
      </Panel>
    </ScreenShell>
  );
}
