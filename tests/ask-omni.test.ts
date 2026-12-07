import { describe, expect, it } from 'vitest';
import lindaAnatomyJson from '../public/content/linda/anatomy.json';
import type { AnatomyDatabase } from '../src/data/types';
import { answerOffline, buildGroundedPrompt, searchAnatomy } from '../src/ui/hud/askOmni';

const anatomy = lindaAnatomyJson as unknown as AnatomyDatabase;

describe('C5.1 Ask OMNI grounded offline retrieval', () => {
  it('ranks Latin terms and comparative fox structures cleanly', () => {
    const lvMatches = searchAnatomy('What is Ventriculus sinister?', anatomy);
    expect(lvMatches[0]?.[0]).toBe('left_ventricle');

    const foxMatches = searchAnatomy('ovarian bursa comparative anatomy', anatomy);
    expect(foxMatches.some(([id]) => id === 'ovary_left' || id === 'ovary_right')).toBe(true);
  });

  it('produces offline grounded answers with citations and safe empty fallback', () => {
    const reply = answerOffline('How does the carnassial tooth work?', anatomy);
    expect(reply.mode).toBe('offline');
    expect(reply.citations).toContain('carnassial_tooth');
    expect(reply.answer.toLowerCase()).toContain('carnassial');

    const miss = answerOffline('xyzzynonexistentterm99', anatomy);
    expect(miss.citations).toEqual([]);
    expect(miss.answer.length).toBeGreaterThan(20);
  });

  it('builds a grounded proxy prompt containing matched entry context', () => {
    const matches = searchAnatomy('sinoatrial node pacemaker', anatomy, 2);
    const prompt = buildGroundedPrompt('Explain the pacemaker.', matches);
    expect(prompt).toContain('sinoatrial_node');
    expect(prompt).toContain('Grounded Anatomy Facts');
  });
});
