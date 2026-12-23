import { useCallback, useEffect, useRef } from 'react';
import { BackHandler, Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';

/**
 * Botón o gesto «atrás» de Android en las pantallas de la barra inferior. Las pestañas viven en una sola pila que se reordena al
 * cambiar de una a otra, así que el «atrás» del sistema llevaba a la última visitada; aquí manda la pantalla: `handler` devuelve
 * true si ya se ha encargado. Solo actúa con la pantalla a la vista (con una ficha encima, «atrás» cierra la ficha).
 */
export function useAndroidBack(handler: () => boolean): void {
  const ref = useRef(handler);
  useEffect(() => { ref.current = handler; });
  useFocusEffect(useCallback(() => {
    if (Platform.OS !== 'android') return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => ref.current());
    return () => sub.remove();
  }, []));
}
