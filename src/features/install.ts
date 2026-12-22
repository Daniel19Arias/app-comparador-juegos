import { GITHUB_URL } from './share';

/** APK publicado por el workflow «Android APK» en la release fija `app-latest`. */
export const APK_URL = `${GITHUB_URL}/releases/download/app-latest/Gangazo-android.apk`;

export interface InstallSection {
  title: string;
  intro: string;
  steps: string[];
  note?: string;
}

/** Solo lo que existe hoy: web instalable y APK de Android. No estamos en App Store ni en Google Play. */
export const INSTALL_SECTIONS: InstallSection[] = [
  {
    title: 'iPhone y iPad',
    intro: 'Añade Gangazo a tu pantalla de inicio desde Safari. Se abre como una app, sin descargar nada de ninguna tienda.',
    steps: [
      'Abre esta web en Safari. Si has llegado desde Instagram u otra app, elige antes «Abrir en el navegador».',
      'Pulsa el botón Compartir (el cuadrado con la flecha hacia arriba).',
      'Elige «Añadir a pantalla de inicio» y confirma con «Añadir».',
    ],
    note: 'La app de la pantalla de inicio guarda sus favoritos aparte de los de Safari.',
  },
  {
    title: 'Android',
    intro: 'La forma más sencilla: instalar la web desde Chrome.',
    steps: [
      'Abre esta web en Chrome. Si has llegado desde Instagram u otra app, elige antes «Abrir en el navegador».',
      'Pulsa el menú ⋮ de arriba a la derecha.',
      'Elige «Instalar aplicación» o «Añadir a pantalla de inicio».',
    ],
  },
];

export const APK_NOTE = 'También hay un archivo APK para Android. Como no viene de Google Play, el teléfono pedirá permiso para instalar apps de origen desconocido y Play Protect puede avisarte.';

export const INSTALL_FOOT = 'Gangazo no está en App Store ni en Google Play. No hace falta instalar nada: la web funciona igual en el navegador.';
