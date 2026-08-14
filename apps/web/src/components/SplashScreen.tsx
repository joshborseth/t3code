import { BennyMark } from "./BennyMark";

export function SplashScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="flex size-24 items-center justify-center" aria-label="Benny splash screen">
        <BennyMark sizeClassName="size-16" slot="hero" />
      </div>
    </div>
  );
}
