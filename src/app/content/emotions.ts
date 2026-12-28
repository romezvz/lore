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
