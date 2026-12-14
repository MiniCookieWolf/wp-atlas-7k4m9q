import { describe, expect, it } from 'vitest';
import lindaAnatomyJson from '../public/content/linda/anatomy.json';
import vixenAnatomyJson from '../public/content/vixen/anatomy.json';
import marisAnatomyJson from '../public/content/maris/anatomy.json';
import type { AnatomyDatabase } from '../src/data/types';
import { buildQuizQuestions, computeBadges, getGuidedTours, GUIDED_TOURS } from '../src/ui/hud/studyData';

const anatomy = lindaAnatomyJson as unknown as AnatomyDatabase;
const vixenAnatomy = vixenAnatomyJson as unknown as AnatomyDatabase;
const marisAnatomy = marisAnatomyJson as unknown as AnatomyDatabase;

describe('G5.1 guided tours, clinical quiz & fact badges', () => {
  it('references only valid anatomyIds from Linda anatomy.json in every guided tour', () => {
    expect(GUIDED_TOURS.length).toBeGreaterThanOrEqual(4);
    for (const tour of GUIDED_TOURS) {
      expect(tour.stops.length).toBeGreaterThanOrEqual(4);
      for (const stopId of tour.stops) {
        expect(Object.hasOwn(anatomy, stopId)).toBe(true);
      }
    }
  });

  it('builds 4-option clinical multiple-choice questions with unique choices', () => {
    const questions = buildQuizQuestions(anatomy, 'all', 5, 123);
    expect(questions).toHaveLength(5);
    for (const q of questions) {
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(4);
      expect(q.options[q.correctIndex]).toBe(anatomy[q.anatomyId]?.name);
      expect(q.explanation.length).toBeGreaterThan(10);
    }

    const reproOnly = buildQuizQuestions(anatomy, 'reproductive', 5, 7);
    expect(reproOnly.length).toBe(5);
    for (const q of reproOnly) {
      expect(anatomy[q.anatomyId]?.system).toBe('reproductive');
    }
  });

  it('unlocks achievement badges accurately from scanned ids', () => {
    const empty = computeBadges([], anatomy);
    expect(empty.every((b) => !b.unlocked)).toBe(true);

    const sample = [
      'carnassial_tooth',
      'vomeronasal_organ',
      'caudal_vertebrae',
      'mystacial_vibrissae',
      'incisor_tooth',
      'palatine_rugae',
      'epiglottis',
      'esophageal_lumen',
      'lower_esophageal_sphincter',
      'stomach_cardia',
      'stomach_body',
      'gastric_rugae',
      'pyloric_sphincter',
      'duodenum',
    ];
    const progress = computeBadges(sample, anatomy);
    const byId = Object.fromEntries(progress.map((b) => [b.id, b]));
    expect(byId.first_scan?.unlocked).toBe(true);
    expect(byId.digestive_nav?.unlocked).toBe(true);
    expect(byId.fox_comparative?.unlocked).toBe(true);
    expect(byId.pulmonary_pilot?.unlocked).toBe(false);
  });

  it('tailors guided tours and badges per classmate with zero Linda/vulpine leakage on Maris & Vixen', () => {
    const marisWholeDay = getGuidedTours('maris', 'Maris', marisAnatomy, { inClinic: false });
    expect(marisWholeDay.length).toBeGreaterThanOrEqual(4);
    expect(marisWholeDay.some((t) => t.id === 'cetacean_pelvic')).toBe(false);

    const marisClinic = getGuidedTours('maris', 'Maris', marisAnatomy, { inClinic: true });
    expect(marisClinic.some((t) => t.id === 'cetacean_pelvic')).toBe(true);

    for (const tour of marisClinic) {
      expect(tour.stops.length).toBeGreaterThanOrEqual(4);
      expect(`${tour.title} ${tour.subtitle}`).not.toMatch(/linda|vulpine|cafeteria|\bfox\b/i);
      for (const stopId of tour.stops) {
        expect(Object.hasOwn(marisAnatomy, stopId)).toBe(true);
      }
    }

    const marisBadges = computeBadges(['spermaceti_case', 'blowhole_valve', 'goosebeak_larynx'], marisAnatomy, 'maris', 'Maris');
    expect(marisBadges.some((b) => b.id === 'cetacean_comparative' && b.unlocked)).toBe(true);
    for (const badge of marisBadges) {
      expect(`${badge.title} ${badge.description}`).not.toMatch(/linda|vulpine|\bfox\b/i);
    }

    const vixenTours = getGuidedTours('vixen', 'Vixen', vixenAnatomy, { inClinic: false });
    expect(vixenTours.length).toBeGreaterThanOrEqual(4);
    for (const tour of vixenTours) {
      expect(tour.stops.length).toBeGreaterThanOrEqual(4);
      expect(`${tour.title} ${tour.subtitle}`).not.toMatch(/linda|vulpine|cafeteria|\bfox\b/i);
      for (const stopId of tour.stops) {
        expect(Object.hasOwn(vixenAnatomy, stopId)).toBe(true);
      }
    }

    const vixenBadges = computeBadges([], vixenAnatomy, 'vixen', 'Vixen');
    for (const badge of vixenBadges) {
      expect(`${badge.title} ${badge.description}`).not.toMatch(/linda|vulpine|\bfox\b/i);
    }

    const lindaTours = getGuidedTours('linda', 'Linda', anatomy, { inClinic: false });
    expect(lindaTours.length).toBe(GUIDED_TOURS.length);
    for (const tour of lindaTours) {
      for (const stopId of tour.stops) {
        expect(Object.hasOwn(anatomy, stopId)).toBe(true);
      }
    }
  });
});
