# Plan de subida de Expo SDK (solo plan: NO se ha hecho)

Estado a 21 dic 2026. Decide el dueño cuándo se hace. Todo lo marcado **(verificar)** es una sospecha que hay que comprobar en el changelog o probando, no un hecho.

## Por qué
- Trivy cuenta 39 vulnerabilidades de dependencias tras los overrides (1 crítica, 26 altas, 12 medias). Por paquete: `tar` 6.2.1 = 25 (1 crítica, 21 altas, 3 medias; lo pide `@expo/cli` y su versión 8 rompe `expo prebuild`, ver la PR), `postcss` 4, `image-size` 2 (vía metro), `minimatch` 2, `decode-uri-component` 2, y 1 cada uno `glob`, `semver` y `uuid` (2 versiones).
- Casi todo cuelga de `@expo/cli`, metro y su configuración: herramientas de desarrollo y de compilación, no código que se ejecute en el móvil del usuario. La excepción probable es `decode-uri-component` (por `query-string`, que importa `expo-router` en tiempo de ejecución) y `semver` (también de `expo-router`) **(verificar si llegan al bundle)**.
- `npm audit` dice que la corrección es una subida mayor: `expo` 58.1.4 y `expo-updates` 58.0.24. Dentro de SDK 52 no hay arreglo.

## A qué versión
- **SDK 58** (`expo` 58.1.4, la etiqueta `latest` de npm). SDK 59 existe solo como `next`: no.
- Destino de las piezas principales (de `bundledNativeModules.json` de `expo@58.1.4`):

| Paquete | Ahora | SDK 58 |
|---|---|---|
| react-native | 0.76.5 | 0.88.2 |
| react / react-dom | 18.3.1 | 19.3.0 |
| expo-router | ~4.0 | ~58.1 |
| react-native-web | ~0.19 | ~0.21 |
| react-native-gesture-handler | ~2.20 | ~3.3 |
| @react-native-async-storage/async-storage | 1.23.1 | 2.2.0 |
| react-native-safe-area-context | 4.12 | ~5.11 |
| react-native-screens | ~4.4 | ~4.31 |
| @expo/vector-icons | ~14 | ^15 |
| expo-notifications | ~0.29 | ~58.1 |
| expo-updates | ~0.27 | ~58.0 |
| Node (requisito de `expo`) | 22 | ^22.13 o superior |

- Son 6 saltos de SDK (52→58). **Recomendación: ir de uno en uno** (53, 54, 55, 56, 57, 58), como pide Expo, con las pruebas verdes en cada salto, en una rama aparte. Un salto directo mezcla seis lotes de cambios y no se sabe cuál rompe qué.

## Qué cambia en ESTA app (lo más probable que rompa)
1. **React 19** **(verificar)**: `app/_layout.tsx` fija `maxFontSizeMultiplier` con `Text.defaultProps`/`TextInput.defaultProps`; en React 19 `defaultProps` deja de funcionar en componentes de función. Hay que cambiarlo por otra vía. También `@types/react` 18→19 y tipos de refs.
2. **Arquitectura nueva** **(verificar)**: hoy está apagada (no hay `newArchEnabled` en `app.json`). Expo la activa por defecto desde SDK 53 y en versiones posteriores la antigua desaparece. Afecta a gesture-handler (Favoritos «deslizar para quitar»), `expo-image`, `expo-video`, `expo-blur`. El Samsung S8 (Android 9) ya va justo: medir rendimiento.
3. **expo-router 4 → 58**: `RouteHead` usa `expo-router/head`; la web usa `output: static` con 680 fichas (`generateStaticParams`) y `vercel.json` con reescrituras; el SEO depende de esto. Comprobar que el prerrenderizado sigue igual y que no vuelven los errores de hidratación (#418/#422).
4. **react-native-gesture-handler 3** **(verificar)**: el `Swipeable` de `FavoritesList` puede estar obsoleto o cambiado.
5. **Avisos en segundo plano**: usamos `expo-background-fetch` (en el `app.json` como plugin). En SDK 53 pasó a considerarse obsoleto en favor de `expo-background-task` **(verificar)**; sigue incluido en SDK 58, pero conviene migrar. Los avisos son solo locales (sin `aps-environment`, por la firma gratuita): no cambiar eso.
6. **`async-storage` 2**: la API que usamos (`getItem`/`setItem`) debería seguir igual, pero toda la persistencia depende de ello: probar favoritos, avisos y «Ya lo tengo».
7. **Overrides de esta PR** (`tar`, `cross-spawn`, `@xmldom/xmldom`): hay que quitarlos al subir y volver a pasar Trivy.
8. **Node**: la CI usa `22` (sirve si es ≥ 22.13); el ordenador del dueño también debe serlo.

## OTA y binarios (lo que más afecta al usuario)
- `runtimeVersion` sigue a `version` (`appVersion`). Al subir de SDK hay que subir `version` (por ejemplo a 0.7.0 o 1.0.0): **las apps ya instaladas dejan de recibir actualizaciones por aire** hasta instalar un binario nuevo.
- iPhone: nuevo `.ipa` y volver a firmar con Sideloadly (misma `bundleIdentifier`, para conservar datos; firma gratuita de 7 días).
- Android: nuevo APK; instalar encima conserva los datos solo si va firmado con la misma clave **(verificar)**.
- Antes de sobrescribir `app-latest` (los workflows usan `--clobber`), guardar una copia del APK y el IPA 0.6.0 por si hay que volver atrás.
- Mientras la subida vive en su rama, producción no se toca: `expo-update.yml` solo publica desde `main`. No fusionar a `main` hasta que ambos móviles estén probados.

## Pasos
0. **Antes**: etiqueta/copia del estado actual y números de referencia: 397 tests unitarios, 146 e2e, `expo export` de Android y web, `expo-doctor` (hoy 4 avisos previos), y Trivy (39 hallazgos tras esta PR).
1. Rama `claude/expo-sdk-58` aparte. Un commit por salto de SDK.
2. En cada salto: `npx expo install expo@^N` → `npx expo install --fix` → `npx expo-doctor` → leer el changelog de ese SDK → `npm run typecheck`, `npm run lint`, `npx vitest run`, `npm run build:web:e2e` + Playwright, `npx expo export --platform android` y `--platform web`.
3. Al llegar a 58: quitar los overrides, regenerar `public/sitemap.xml` si cambia algo del enrutado, subir `version`, repasar `CLAUDE.md` (varias secciones citan SDK 52).
4. Canal de pruebas de EAS aparte (no `production`) y construir APK e IPA desde la rama (el workflow de iOS pide permiso: es macOS).
5. **Pruebas en móvil** (iPhone y S8): arranque e intro, buscador y ficha, favoritos y deslizar para quitar, aviso de precio, avisos en segundo plano y notificación de prueba, compartir, importar biblioteca, tráiler, cambio de pestañas (el S8 ya tuvo problemas de solape y de ~1 fps), actualización por aire en el canal de pruebas.
6. Si todo pasa: PR a `main`, CI verde (incluida la de seguridad), fusionar, publicar los binarios nuevos y avisar de que hay que reinstalar.

## Riesgos y lo que NO sé
- No he leído los changelogs de los 6 SDK: la lista de arriba son los puntos probables según qué usa la app, no una lista cerrada.
- No sé si las vulnerabilidades de la herramienta de Expo se cierran del todo al subir: se sabe al terminar y repasar con Trivy.
- Esfuerzo estimado: de 1 a 3 jornadas con pruebas en móvil. Es una estimación, no un cálculo.
- Si algo bloquea (p. ej. el rendimiento en el S8 con la arquitectura nueva), la rama se puede abandonar sin afectar a producción.
