/**
 * Social-media platforms an editor can choose for a profile (Innstillingar → Sosiale medium).
 * `label` is the display name used in the select list, on the card label and in the button
 * «Følg på <label>». Shared by keystatic.config.ts and src/lib/content.ts.
 */
export const PLATTFORMER = [
  { value: 'facebook', label: 'Facebook' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'youtube', label: 'YouTube' },
] as const;

export type Plattform = (typeof PLATTFORMER)[number]['value'];

/** Display name for a platform value (falls back to the value itself). */
export const plattformNamn = (v: string) => PLATTFORMER.find((p) => p.value === v)?.label ?? v;
