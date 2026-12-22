import { createContext, useContext } from 'react';

/**
 * `true` mientras se pinta el HTML guardado al desplegar (y su primera pasada en el navegador): ahí no se puede usar nada que dependa
 * de la fecha, la dirección o el dispositivo, ni consultar tiendas. Justo después la sustituye la página de verdad.
 */
export const BootContext = createContext(false);
export const useBoot = (): boolean => useContext(BootContext);
