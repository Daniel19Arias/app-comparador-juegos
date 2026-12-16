# Gangazo · Comparador de juegos

Compara el precio de un videojuego entre **Steam, Epic, GOG, Xbox, PlayStation y Nintendo eShop** y encuentra dónde sale más barato. Con ofertas del momento, juegos gratis, novedades, historial de precios y avisos de bajada.

Es un proyecto personal, gratuito y sin anuncios. Hay app para **Android**, app para **iPhone** y una versión web.

### 👉 [Probar ahora en la web](https://app-comparador-juegos.vercel.app) — sin instalar nada. En el móvil puedes añadirla a la pantalla de inicio y se usa como una app.

Proyecto personal, código público en GitHub, sin anuncios y sin cuenta obligatoria. Tus favoritos y avisos se quedan en tu móvil.

## Capturas
<p align="center">
  <img src="docs/capturas/inicio.png" width="220" alt="Inicio con las mejores ofertas">
  <img src="docs/capturas/busqueda.png" width="220" alt="Búsqueda entre tiendas">
  <img src="docs/capturas/ficha.png" width="220" alt="Ficha con el precio en cada tienda">
</p>
<p align="center"><sub><b>Ofertas y gratis de la semana</b> · <b>Busca en 6 tiendas a la vez</b> · <b>Historial y mínimo histórico antes de comprar</b></sub></p>

## Qué te aporta
- **No pagues de más:** escribe un juego y ve su precio en Steam, Epic, GOG, Xbox, PlayStation y Nintendo a la vez, con el descuento. Si una tienda falla, las demás siguen.
- **¿Es buen momento para comprar?** Historial de precios, mínimo histórico y un veredicto «¿Merece la pena?».
- **Que te avise él:** avisos cuando un juego baja de tu precio, llega a su mínimo o supera un descuento, sin mirar cada día.
- **Gratis y novedades:** juegos gratis de Epic de la semana, los de Amazon Prime, más vendidos y próximos lanzamientos.
- **Tus listas:** favoritos y «Ya lo tengo», con importación desde Steam, Epic y GOG. Los precios en otros países, bajo demanda.
- **Cuenta opcional** para sincronizar entre dispositivos. Sin cuenta, todo se guarda solo en tu móvil.

## Descargar la última versión
Siempre están aquí las últimas versiones compiladas, con enlace fijo:

| Plataforma | Descarga |
|---|---|
| **Android** (APK) | [Gangazo-android.apk](https://github.com/Daniel19Arias/app-comparador-juegos/releases/download/app-latest/Gangazo-android.apk) |
| **iPhone** (IPA sin firmar) | [Gangazo-iPhone.ipa](https://github.com/Daniel19Arias/app-comparador-juegos/releases/download/app-latest/Gangazo-iPhone.ipa) |

Todas las descargas: [página de la release](https://github.com/Daniel19Arias/app-comparador-juegos/releases/tag/app-latest).

> Una vez instalada, la app se actualiza sola al abrirla (los cambios de código llegan «por aire»). Solo hace falta descargar un archivo nuevo cuando cambia algo nativo; en ese caso, este mismo enlace tendrá la última versión.

## Instalar en Android
Necesitas Android 7 o superior.

> **Android te avisará de que la app no viene de Google Play.** Es normal en apps instaladas fuera de la tienda: pulsa **Instalar de todas formas**. ¿Prefieres no instalar nada? Usa la [web](https://app-comparador-juegos.vercel.app).

1. Descarga el APK desde el móvil (enlace de arriba) o pásalo desde el ordenador.
2. Ábrelo. Si Android lo pide, permite **instalar apps de este origen** (Ajustes → Seguridad o «Instalar apps desconocidas»).
3. Si aparece un aviso de **Play Protect** («app no verificada»), pulsa **Instalar de todas formas**: el APK no viene de Google Play y por eso aparece.
4. Abre **Gangazo**. Cierra y abre la app un par de veces la primera vez para que baje las últimas mejoras.

No caduca: no hace falta volver a instalarla.

## Instalar en iPhone
> **¿Solo quieres probarla?** Abre la [web](https://app-comparador-juegos.vercel.app) en Safari → Compartir → **Añadir a pantalla de inicio**. Funciona como una app, sin firmar nada y sin caducar. La instalación de abajo es la opción avanzada (app nativa).

Apple no permite instalar un archivo `.ipa` suelto: hay que **firmarlo** con tu Apple ID. Con un Apple ID **gratuito** funciona, pero con estas condiciones:

- La firma dura **7 días**; después hay que volver a firmarla con el mismo procedimiento (tus datos se conservan).
- Máximo 3 apps instaladas así a la vez.
- Necesitas un ordenador (Windows o Mac) con el iPhone conectado por USB la primera vez.
- Sin notificaciones push de Apple (los avisos de precio funcionan de forma local en la app).

### Qué necesitas
- Un iPhone con iOS 15.1 o superior.
- Un ordenador con **Windows o macOS** y un cable USB.
- Un **Apple ID** (vale el de siempre).
- El archivo [Gangazo-iPhone.ipa](https://github.com/Daniel19Arias/app-comparador-juegos/releases/download/app-latest/Gangazo-iPhone.ipa).

### Opción recomendada: Sideloadly (Windows y Mac)
[Sideloadly](https://sideloadly.io) es un programa gratuito que firma e instala el `.ipa`.

**En Windows**
1. Instala **iTunes** y **iCloud** descargándolos de la web de Apple (no de la Microsoft Store: las versiones de la tienda no sirven).
2. Instala Sideloadly y ábrelo.
3. Conecta el iPhone por USB y pulsa «Confiar en este ordenador» en el móvil.
4. Arrastra `Gangazo-iPhone.ipa` a Sideloadly, escribe tu Apple ID y pulsa **Start**.

**En Mac**
1. Instala Sideloadly (versión macOS) y ábrelo.
2. Conecta el iPhone por USB y confía en el ordenador.
3. Arrastra el `.ipa`, escribe tu Apple ID y pulsa **Start**.

### Pasos finales en el iPhone (siempre)
1. **Modo desarrollador** (iOS 16 o superior): Ajustes → Privacidad y seguridad → **Modo de desarrollador** → activar y reiniciar.
2. **Confiar en tu perfil:** Ajustes → General → **VPN y gestión de dispositivos** → tu Apple ID → **Confiar**.
3. Abre **Gangazo**.

### Cada 7 días: volver a firmar
Repite el paso de Sideloadly con el mismo `.ipa` y el mismo Apple ID, sin desinstalar la app. Si el `.ipa` cambió, te lo indicará la propia release. Conviene poner un aviso en el calendario.

### Otras formas de firmar
- **[AltStore](https://altstore.io)** (Windows y Mac): instala AltServer en el ordenador y la app AltStore en el iPhone; puede volver a firmar sola cada semana si el ordenador está en la misma Wi-Fi.
- **Xcode (solo Mac):** con Xcode y un Apple ID gratuito puedes firmar el `.ipa` o compilar el proyecto tú mismo (`npx expo prebuild --platform ios` y abrir `ios/*.xcworkspace`).
- **Linux:** [xtool](https://github.com/xtool-org/xtool) o Sideloader hacen lo mismo desde Linux.

Si tienes cuenta de pago de Apple Developer, puedes firmar con ella y la firma dura un año.

## Ver la versión web
**https://app-comparador-juegos.vercel.app**

Funciona en cualquier navegador y no hace falta instalar nada. En el móvil puedes **añadirla a la pantalla de inicio** (iPhone: Safari → Compartir → «Añadir a pantalla de inicio»; Android: menú de Chrome → «Instalar app») y se comporta como una app.

¿Te gusta o echas algo en falta? Abre un *Issue* aquí o deja un comentario desde Ajustes → «Ayúdanos a mejorar». Si te ha servido, una ⭐ al repositorio ayuda mucho.

## Privacidad
- Los favoritos, avisos y ajustes se guardan en tu dispositivo. La cuenta es opcional.
- La web cuenta visitas de forma anónima y agregada, sin cookies. La app móvil envía una señal diaria anónima (identificador aleatorio, sistema y versión) solo para saber cuántas personas la usan.
- Los enlaces de «Buscar en Instant Gaming» son de afiliado. Instant Gaming es reventa de claves: revisa sus condiciones antes de comprar.
- Los precios son orientativos; vale el de la tienda. Proyecto independiente, sin afiliación con las tiendas.

## Desarrollo
```bash
npm install
npm start             # Expo (web: pulsa w)
npm run typecheck
npm test              # vitest
npm run build:web:e2e && npm run test:e2e   # Playwright (npx playwright install chromium)
```

- `app/`: pantallas (Expo Router). `src/stores/`: un adaptador por tienda. `src/features/`: lógica y hooks. `src/components/`: interfaz.
- `supabase/`: migraciones y la función `store-proxy`.
- `scripts/` y `.github/workflows/`: ingestas de precios, juegos gratis y novedades, monitor de tiendas, y compilación del APK (`Android APK`) y del IPA (`iOS sin firmar`), que publican en la release `app-latest`.
- `data/`: juegos seguidos y listas manuales.

Arquitectura, decisiones y operación en [`CLAUDE.md`](CLAUDE.md).
