// Genera 404.html en la web estática: Vercel lo sirve con estado 404 para cualquier ruta sin archivo
// (expo-router no aplica `generateMetadata` a +not-found.html). En el cliente, las rutas inexistentes usan +not-found.
export { default, generateMetadata } from './+not-found';
