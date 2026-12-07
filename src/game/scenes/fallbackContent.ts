// Used only when public/content is not written yet (Wave 0), so the scene still runs.
import type { ScenarioConfig } from '../../data/types';

export const FALLBACK_SCENARIOS: ScenarioConfig[] = [
  { id: 'cafeteria', title: 'Cafeteria', heartRateBpm: 80, breathsPerMinute: 16, busSpawn: { position: [0, 1.3, 2.2], lookAt: [0, 1.15, 0] } },
  { id: 'couch', title: 'Couch', heartRateBpm: 70, breathsPerMinute: 14, busSpawn: { position: [0, 1.3, 2.2], lookAt: [0, 1.1, 0] } },
  { id: 'sleeping', title: 'Sleeping', heartRateBpm: 55, breathsPerMinute: 10, busSpawn: { position: [0, 1.4, 2.2], lookAt: [0, 0.75, 0] } },
];
