// Code picks the costume, so he never wears the same one twice in an office.
export const WARDROBE = [
  'a potted ficus with a moustache taped to one leaf', 'the new printer, breathing loudly', 'two interns in one long coat', 'a water cooler with shoes',
  'a pigeon who works in accounts', 'the office fridge, humming on purpose', 'a coat rack that keeps sneezing', 'a very tall birthday cake',
  'a filing cabinet with a scarf', 'the man who fixes the lift, holding a banana as a phone', 'a rolled-up carpet with eyes', 'a snowman who insists he is a plumber',
  'an extra-large stapler', 'a lost tourist inside the ceiling', 'a beanbag with a business card', 'a potato from head office'
];
export const nextCostume = (worn, roll = Math.random) => {
  const free = WARDROBE.filter(w => !worn.includes(w)); const from = free.length ? free : WARDROBE;
  return from[Math.floor(roll() * from.length)];
};
