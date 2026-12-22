import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

/** ¿Es esta la pantalla que se ve? Las anteriores siguen montadas debajo, ocultas. */
export function useFocused(): boolean {
  const [focused, setFocused] = useState(true);
  useFocusEffect(useCallback(() => {
    setFocused(true);
    return () => setFocused(false);
  }, []));
  return focused;
}
