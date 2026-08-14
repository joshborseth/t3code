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
  for (let index = 0; index < slot.length; index += 1) {
    hash = Math.imul(hash, 31) + slot.charCodeAt(index);
  }
  return BENNY_PHOTOS[(hash >>> 0) % BENNY_PHOTOS.length]!;
}
