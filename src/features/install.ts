import { GITHUB_URL } from './share';

/** APK publicado por el workflow «Android APK» en la release fija `app-latest`. */
export const APK_URL = `${GITHUB_URL}/releases/download/app-latest/Gangazo-android.apk`;

export const IPA_URL = `${GITHUB_URL}/releases/download/app-latest/Gangazo-iPhone.ipa`;

/** Instalar el .ipa con un Apple ID gratuito (Sideloadly). Solo pasos generales: no prometer que funcione en todos. */
export const IPA_INTRO = 'Solo si te manejas bien con el ordenador: es la app en un archivo .ipa que instalas tú. No está en App Store, así que hace falta un ordenador (Windows o Mac), un cable y un Apple ID. Con un Apple ID gratuito deja de abrirse a los 7 días y hay que renovarla. Para usar Gangazo te basta con añadir la web a la pantalla de inicio.';

export const IPA_STEPS = [
  'Instala Sideloadly en el ordenador (sideloadly.io). En Windows pide además iTunes e iCloud descargados de la web de Apple.',
  'Descarga el archivo Gangazo-iPhone.ipa con el botón de abajo, en el ordenador.',
  'Conecta el iPhone con el cable, desbloquéalo y pulsa «Confiar».',
  'Abre Sideloadly, arrastra el .ipa, elige tu iPhone, escribe tu Apple ID y pulsa «Start».',
  'En el iPhone: Ajustes › General › VPN y gestión de dispositivos › tu Apple ID › «Confiar».',
  'Con iOS 16 o posterior: Ajustes › Privacidad y seguridad › Modo de desarrollador, actívalo y reinicia.',
];

export const IPA_NOTES = [
  'Sideloadly es un programa de terceros que te pide tu Apple ID y contraseña. Si no te convence, usa un Apple ID secundario.',
  'Para renovarla, repite el paso 4 antes de que pasen 7 días, sin borrar la app.',
  'Un Apple ID gratuito permite como máximo 3 apps instaladas así. Necesita iOS 15.1 o posterior.',
];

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
    intro: 'Añade Gangazo a tu pantalla de inicio desde Chrome. Se abre como una app.',
    steps: [
      'Abre esta web en Chrome. Si has llegado desde Instagram u otra app, elige antes «Abrir en el navegador».',
      'Pulsa el menú ⋮ de arriba a la derecha.',
      'Elige «Añadir a pantalla de inicio» o «Instalar aplicación».',
    ],
  },
];

export const APK_NOTE = 'También hay un archivo APK para Android. Como no viene de Google Play, el teléfono pedirá permiso para instalar apps de origen desconocido y Play Protect puede avisarte.';

export const INSTALL_FOOT = 'Gangazo no está en App Store ni en Google Play. No hace falta instalar nada: la web funciona igual en el navegador.';
