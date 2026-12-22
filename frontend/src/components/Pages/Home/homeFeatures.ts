export interface HomeFeature {
  number: string;
  title: string;
  text: string;
  label: string;
  to: string;
}

export const homeFeatures: readonly HomeFeature[] = [
  {
    number: '01 / Team up',
    title: 'Find your party.',
    text: "Join your assigned team and see everyone's contribution in one place.",
    label: 'Meet your team',
    to: '/TeamData',
  },
  {
    number: '02 / Chase a tile',
    title: 'Choose the next run.',
    text: "Check task requirements and keep the clan's boss guides close.",
    label: 'Browse resources',
    to: '/Resources',
  },
  {
    number: '03 / Bring the proof',
    title: 'Make the drop count.',
    text: 'Submit your screenshot in Discord. Approved drops move your team up the standings.',
    label: 'Follow the competition',
    to: '/BingoScores',
  },
];
