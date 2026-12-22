import type { ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';

/**
 * Web: sin la librería de gestos (195 KB de código que la web no usa). Deslizar filas solo existe en la app; en
 * `gestures.native.tsx` están los de verdad.
 */
export function GestureHandlerRootView(props: ViewProps) {
  return <View {...props} />;
}

export function Swipeable({ children }: { children: ReactNode; overshootRight?: boolean; renderRightActions?: () => ReactNode }) {
  return <>{children}</>;
}
