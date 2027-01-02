/** Unique id for the clip paths of one flag (Spraakflagg.astro): several flags can stand on the same page. */
let n = 0;
export const flaggId = () => `flagg-${++n}`;
