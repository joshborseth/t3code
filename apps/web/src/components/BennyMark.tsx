import { cn } from "../lib/utils";
import { BENNY_HERO, bennyForSlot } from "../benny";

export function BennyMark({
  slot,
  className,
  sizeClassName = "size-6",
}: {
  readonly slot: string;
  readonly className?: string;
  readonly sizeClassName?: string;
}) {
  return (
    <img
      alt="Benny"
      className={cn("shrink-0 rounded-full object-cover", sizeClassName, className)}
      src={slot === "hero" ? BENNY_HERO : bennyForSlot(slot)}
    />
  );
}
