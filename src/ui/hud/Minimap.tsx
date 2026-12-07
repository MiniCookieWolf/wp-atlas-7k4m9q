import { useEffect, useState } from 'react';
import { assetUrl, loadClassmate } from '../../data/loader';
import { useSession } from '../../state';

export function Minimap({ onExpand }: { onExpand: () => void }) {
  const classmateId = useSession((s) => s.classmateId) ?? 'linda';
  const busPosition = useSession((s) => s.busPosition);

  const [imagePath, setImagePath] = useState('content/linda/minimap.svg');

  useEffect(() => {
    let active = true;
    loadClassmate(classmateId)
      .then((loaded) => {
        if (active && loaded.config.minimap?.image) setImagePath(loaded.config.minimap.image);
      })
      .catch(() => {
        /* keep default path */
      });
    return () => {
      active = false;
    };
  }, [classmateId]);

  const xPct = `${Math.min(95, Math.max(5, busPosition.mapX * 100))}%`;
  const yPct = `${Math.min(95, Math.max(5, busPosition.mapY * 100))}%`;
  const deg = (busPosition.heading * 180) / Math.PI;

  return (
    <button
      type="button"
      className="wp-minimap-widget wp-hud-interactive"
      aria-label="Open body minimap and teleport menu"
      onClick={onExpand}
    >
      <div className="wp-minimap-canvas">
        <img src={assetUrl(imagePath)} alt="" className="wp-minimap-svg" />
        <div className="wp-bus-marker" style={{ left: xPct, top: yPct }}>
          <svg viewBox="0 0 24 24" width="16" height="16" style={{ transform: `rotate(${deg}deg)` }}>
            <polygon points="12,2 21,21 12,16 3,21" fill="#56dfcf" stroke="#141c2c" strokeWidth="2" />
          </svg>
        </div>
      </div>
      {busPosition.region && (
        <span
          style={{
            position: 'absolute',
            bottom: 3,
            left: 4,
            right: 4,
            fontSize: '0.65em',
            fontWeight: 700,
            textAlign: 'center',
            color: 'var(--wp-accent-scanner)',
            background: 'rgba(20, 28, 44, 0.78)',
            borderRadius: 6,
            padding: '1px 4px',
            textTransform: 'capitalize',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {busPosition.region}
        </span>
      )}
    </button>
  );
}
