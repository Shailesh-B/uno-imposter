import { PackMeta, QuestionPair } from '../types';
import { PACK_CHAOS } from './packsChaos';
import { PACK_DESI } from './packsDesi';
import { PACK_ROOM } from './packsRoom';
import { PACK_NUMBERS } from './packsNumbers';
import { PACK_LIFE } from './packsLife';

export const PACKS: PackMeta[] = [
  {
    id: 'random',
    name: 'All Packs Mix',
    emoji: '🎲',
    tagline: 'Everything shuffled for max chaos',
  },
  {
    id: 'chaos',
    name: 'Unhinged Chaos',
    emoji: '🔥',
    tagline: 'Jaw-dropping traps & wild bluffs',
  },
  {
    id: 'desi',
    name: 'Desi & Nepali Vibes',
    emoji: '🥟',
    tagline: 'Momo, relatives, weddings & traffic',
  },
  {
    id: 'room',
    name: 'Who in This Room?',
    emoji: '👉',
    tagline: 'Tap a friend — zero typing, pure betrayal',
  },
  {
    id: 'numbers',
    name: 'Numbers & Scales',
    emoji: '🔢',
    tagline: 'One innocent number looks completely sus',
  },
  {
    id: 'life',
    name: 'Food, Dates & Life',
    emoji: '🍕',
    tagline: 'Everyday topics with brutal twists',
  },
  {
    id: 'custom',
    name: 'Custom Pack',
    emoji: '✨',
    tagline: 'Your own inside-joke question pairs',
  },
];

export const ALL_QUESTIONS: QuestionPair[] = [
  ...PACK_CHAOS,
  ...PACK_DESI,
  ...PACK_ROOM,
  ...PACK_NUMBERS,
  ...PACK_LIFE,
];
