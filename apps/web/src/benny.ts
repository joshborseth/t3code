export const BENNY_PHOTOS = [
  "/benny/benny-1.webp",
  "/benny/benny-2.webp",
  "/benny/benny-3.webp",
  "/benny/benny-4.webp",
  "/benny/benny-5.webp",
] as const;

export const BENNY_HERO = "/benny/benny-hero.webp";

export function bennyForSlot(slot: string): (typeof BENNY_PHOTOS)[number] {
  let hash = 0;
  for (let i = 0; i < slot.length; i++) {
    hash = (Math.imul(hash, 31) + slot.charCodeAt(i)) | 0;
  }
  const index = Math.abs(hash) % BENNY_PHOTOS.length;
  return BENNY_PHOTOS[index]!;
}
