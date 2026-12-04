
export const intentions = [
  'Protection & Cleansing',
  'Love & Self-Love',
  'Abundance & Luck',
  'Peace & Grounding',
  'Intuition & Divination',
  'Confidence & Power',
  'Release & Renewal',
  'Other Intentions'
] as const;

export const intentionKeywords: Record<string, readonly string[]> = {
  'Protection & Cleansing': [
    'protection',
    'cleansing',
    'warding',
    'banishing',
    'aura clearing',
    'home protection',
    'reversing',
  ],

  'Love & Self-Love': [
    'love',
    'self-love',
    'romance',
    'attraction',
    'self-worth',
    'emotional healing',
    'friendship',
  ],

  'Abundance & Luck': [
    'abundance',
    'luck',
    'money',
    'wealth',
    'career',
    'business success',
    'good fortune',
    'prosperity',
  ],

  'Peace & Grounding': [
    'peace',
    'grounding',
    'stress relief',
    'anxiety',
    'sleep',
    'calm',
    'emotional balance',
  ],

  'Intuition & Divination': [
    'intuition',
    'divination',
    'psychic awareness',
    'clarity',
    'dreams',
    'spirit work',
    'third eye',
  ],

  'Confidence & Power': [
    'confidence',
    'power',
    'motivation',
    'creativity',
    'courage',
    'solar plexus',
    'manifestation',
  ],

  'Release & Renewal': [
    'release',
    'renewal',
    'letting go',
    'cord-cutting',
    'shadow work',
    'transformation',
    'grief',
  ],
  'Other Intentions': [
    'other',
  ],
};
