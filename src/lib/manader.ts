/**
 * Month names in Nynorsk, lower case (January first). Shared by the Keystatic schema
 * (hero image months), the front page («Månadens dikt») and the activity calendar.
 * Kept in its own file because keystatic.config.ts cannot import src/lib/content.ts (circular import).
 */
export const MANADSNAMN = [
  'januar', 'februar', 'mars', 'april', 'mai', 'juni',
  'juli', 'august', 'september', 'oktober', 'november', 'desember',
] as const;
