import type { ClassmateListEntry } from '../../data/types';

// Older offline rosters still have the Vixen teaser in the second slot.
export function playableSlot(slot: ClassmateListEntry):ClassmateListEntry {
  if (slot.displayName !== 'Vixen' || !['coming_soon_1','vixen'].includes(slot.id)) return slot;
  return {
    ...slot,
    id: 'vixen',
    species: 'Street Wolf (Canis lupus)',
    locked: false,
    cardImage: slot.cardImage ?? 'ui/cards/vixen.webp',
    unlockAfter: slot.unlockAfter ?? { classmateId: 'linda', percent: 25 },
  };
}

// Avoid rounding 24.6% up to 25% for either the badge or the launch gate.
export function discoveryPercent(completion:number){
  return Math.floor(completion*100 + 1e-9);
}
export function available(slot:ClassmateListEntry, completion:number, debug:boolean) {
  return !slot.locked && (!slot.unlockAfter || debug || discoveryPercent(completion)>=slot.unlockAfter.percent);
}
