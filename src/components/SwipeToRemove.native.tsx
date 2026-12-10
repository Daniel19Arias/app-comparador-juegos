import type { ReactNode } from 'react';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';

/** Fila que se desliza hacia la izquierda para mostrar `actions` (nativo; exige reanimated, que la web no carga). */
export function SwipeToRemove({ actions, children }: { actions: () => ReactNode; children: ReactNode }) {
  return (
    <Swipeable overshootRight={false} renderRightActions={actions}>
      {children}
    </Swipeable>
  );
}
