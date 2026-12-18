import type { Flow } from './types';

export const FLOWS: { id: Flow; label: string; drops: number }[] = [
  { id: 'spotting', label: 'Spotting', drops: 0 },
  { id: 'light', label: 'Leggero', drops: 1 },
  { id: 'medium', label: 'Medio', drops: 2 },
  { id: 'heavy', label: 'Abbondante', drops: 3 },
];

export interface Chip {
  id: string;
  label: string;
  emoji: string;
}

export const SYMPTOM_GROUPS: { title: string; items: Chip[] }[] = [
  {
    title: 'Dolore',
    items: [
      { id: 'cramps', label: 'Crampi', emoji: '〰️' },
      { id: 'headache', label: 'Mal di testa', emoji: '🤕' },
      { id: 'backache', label: 'Mal di schiena', emoji: '🦴' },
      { id: 'breasts', label: 'Seno teso', emoji: '🍒' },
      { id: 'ovulation_pain', label: 'Dolore ovulatorio', emoji: '📍' },
    ],
  },
  {
    title: 'Corpo',
    items: [
      { id: 'bloating', label: 'Gonfiore', emoji: '🎈' },
      { id: 'acne', label: 'Acne', emoji: '🔴' },
      { id: 'fatigue', label: 'Stanchezza', emoji: '🥱' },
      { id: 'nausea', label: 'Nausea', emoji: '🤢' },
      { id: 'cravings', label: 'Voglie', emoji: '🍫' },
      { id: 'insomnia', label: 'Insonnia', emoji: '🌙' },
    ],
  },
  {
    title: 'Perdite',
    items: [
      { id: 'cm_dry', label: 'Asciutto', emoji: '🏜️' },
      { id: 'cm_sticky', label: 'Appiccicose', emoji: '🍯' },
      { id: 'cm_creamy', label: 'Cremose', emoji: '🥛' },
      { id: 'cm_eggwhite', label: 'Albume', emoji: '🥚' },
    ],
  },
  {
    title: 'Altro',
    items: [
      { id: 'sex', label: 'Rapporto', emoji: '💞' },
      { id: 'sex_protected', label: 'Protetto', emoji: '🛡️' },
      { id: 'libido_high', label: 'Libido alta', emoji: '🔥' },
      { id: 'pill', label: 'Pillola presa', emoji: '💊' },
      { id: 'lh_positive', label: 'Test LH +', emoji: '🧪' },
    ],
  },
];

export const MOODS: Chip[] = [
  { id: 'happy', label: 'Felice', emoji: '😊' },
  { id: 'calm', label: 'Calma', emoji: '😌' },
  { id: 'energetic', label: 'Energica', emoji: '⚡' },
  { id: 'sensitive', label: 'Sensibile', emoji: '🥺' },
  { id: 'sad', label: 'Triste', emoji: '😢' },
  { id: 'irritable', label: 'Irritabile', emoji: '😤' },
  { id: 'anxious', label: 'Ansiosa', emoji: '😰' },
  { id: 'low_energy', label: 'Scarica', emoji: '🪫' },
];
