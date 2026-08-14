const BENNY_PHOTOS = [
  require("../../assets/benny/benny-1.jpg"),
  require("../../assets/benny/benny-2.jpg"),
  require("../../assets/benny/benny-3.jpg"),
  require("../../assets/benny/benny-4.jpg"),
  require("../../assets/benny/benny-5.jpg"),
] as const;

export const BENNY_HERO = require("../../assets/benny/benny-hero.jpg");

export function bennyForSlot(slot: string): (typeof BENNY_PHOTOS)[number] {
  let hash = 0;
  for (let i = 0; i < slot.length; i++) {
    hash = (Math.imul(hash, 31) + slot.charCodeAt(i)) | 0;
  }
  const index = Math.abs(hash) % BENNY_PHOTOS.length;
  return BENNY_PHOTOS[index]!;
}
