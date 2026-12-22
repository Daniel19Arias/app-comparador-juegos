import { Redirect } from 'expo-router';
import { WEB_APP } from '../src/theme/tokens';
import { GamesPage } from '../src/web';

/** Índice de juegos: solo en la web (en las apps se llega a cada ficha buscándola). */
export default function Juegos() {
  return WEB_APP ? <GamesPage /> : <Redirect href="/" />;
}
