export const iconPaths = {
  synthese: 'M4 19h16M6 16l4-5 3 3 5-7',
  retraite: 'M12 3v2M5.6 5.6l1.4 1.4M3 12h2M19 12h2M17 7l1.4-1.4M7 16a5 5 0 1 1 10 0M3 20h18',
  saisie: 'M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4',
  scenarios: 'M12 7c-2-1.5-5-2-8-2v13c3 0 6 .5 8 2 2-1.5 5-2 8-2V5c-3 0-6 .5-8 2zM12 7v13',
  alerte: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 8v5M12 16v.01',
  chevron: 'M9 6l6 6-6 6',
} as const;

export const ICON_BOX = 24;

export const logoPath = iconPaths.synthese;

export type IconName = keyof typeof iconPaths;
