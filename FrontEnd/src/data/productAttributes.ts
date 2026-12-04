export const MATERIAL_OPTIONS = [
  'Cotton', 'Linen', 'Wool', 'Wood', 'Metal', 'Glass', 'Ceramic',
  'Clay', 'Resin', 'Leather', 'Paper', 'Stone', 'Other',
] as const;

export const COLOR_OPTIONS = [
  'Black', 'White', 'Gray', 'Brown', 'Beige', 'Red', 'Orange', 'Yellow',
  'Green', 'Blue', 'Purple', 'Pink', 'Gold', 'Silver', 'Multicolor',
] as const;

export const normalizeAttribute = (value: string) => value.trim().toLowerCase();
