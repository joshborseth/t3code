import { Image } from "expo-image";

import { bennyForSlot } from "../benny";

/**
 * Circular Benny mark, matching the desktop sidebar lockup.
 */
export function T3Wordmark(props: { readonly height: number; readonly slot: string }) {
  return (
    <Image
      accessibilityLabel="Benny"
      source={bennyForSlot(props.slot)}
      style={{
        borderRadius: props.height / 2,
        height: props.height,
        width: props.height,
      }}
    />
  );
}
