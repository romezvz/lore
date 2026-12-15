/** The nine LORE Faces, in the order of the Stitch selection grid. */
export const EMOTIONS = [
  'happy',
  'calm',
  'neutral',
  'sad',
  'anxious',
  'stressed',
  'overwhelmed',
  'tired',
  'angry',
] as const;
export type Emotion = (typeof EMOTIONS)[number];

/** Reflect categories, in the order of the Stitch selector. */
export const REFLECT_CATEGORIES = [
  'today',
  'self',
  'perspective',
  'gratitude',
  'curiosity',
] as const;
export type ReflectCategory = (typeof REFLECT_CATEGORIES)[number];
