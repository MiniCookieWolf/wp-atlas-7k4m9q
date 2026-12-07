import { describe, expect, it } from 'vitest';
import { validateAnatomy, validateClassmateConfig, validateClassmateList } from '../src/data/validate';
import { buildClassmateFiles, validateNewClassmateOpts } from '../tools/classmate-scaffold.mjs';

describe('C5.2 classmate scaffold tooling', () => {
  it('validates classmate scaffold options cleanly', () => {
    expect(validateNewClassmateOpts({ id: 'Milo', displayName: 'Milo', species: 'Otter' })).not.toEqual([]);
    expect(validateNewClassmateOpts({ id: 'milo', displayName: 'Milo', species: 'River Otter' })).toEqual([]);
  });

  it('produces schema-valid classmates.json, classmate.json, anatomy.json, and minimap SVG', () => {
    const files = buildClassmateFiles({
      id: 'milo',
      displayName: 'Milo',
      species: 'North American River Otter (Lontra canadensis)',
    });

    expect(validateClassmateList({ classmates: [files.listEntry] })).toEqual([]);
    expect(validateClassmateConfig(files.config)).toEqual([]);

    const cfg = files.config as { zones: Array<{ id: string }>; minimap: { regions: Array<{ id: string }> } };
    const zoneIds = new Set(['exterior', ...cfg.zones.map((z) => z.id)]);
    const regionIds = new Set(cfg.minimap.regions.map((r) => r.id));

    const anatomyIssues = validateAnatomy(files.anatomy, { zoneIds, regionIds });
    expect(anatomyIssues.filter((i) => i.level === 'error')).toEqual([]);
    expect(files.minimapSvg).toContain('<svg');
    expect(files.minimapSvg).toContain('id="head"');
  });
});
