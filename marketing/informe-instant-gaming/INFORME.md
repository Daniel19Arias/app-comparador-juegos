# Informe de uso de Gangazo para Instant Gaming

Documento vivo. Cada semana se añade una fila a las tablas de «Evolución» (snapshots con fecha). Cuando toque escribir a Instant Gaming, se resume lo que haya y se adjunta como PDF.

**Contexto:** solicitud de feed/API de productos como afiliado `gamer-aa3b8d` (ticket nº 13900423). Respuesta de Instant Gaming (15-dic-2026): de momento no hay feed; volver a escribir más adelante y, mientras tanto, usar el programa de afiliación. Próximo contacto previsto: **10 de febrero de 2027**.

## 1. Qué es Gangazo
Comparador gratuito de precios de videojuegos (Steam, Epic, GOG, Xbox, PlayStation y Nintendo eShop, Europa), con historial de precios, mínimo histórico, avisos de bajada y juegos gratis de la semana. Sin anuncios. Proyecto personal de una sola persona.
- Web: https://app-comparador-juegos.vercel.app
- App Android e iPhone (instalación manual) y código: https://github.com/Daniel19Arias/app-comparador-juegos
- Instant Gaming aparece hoy solo como **enlace de afiliado de búsqueda** en la ficha de cada juego, rotulado como «reventa de claves». No se usan datos ni precios de Instant Gaming (decisión: no se hace scraping).

## 2. Lo que está construido (1-ene-2027)
| Concepto | Dato |
|---|---|
| Juegos en la base de datos | 1.819 |
| Ofertas guardadas | 3.513 |
| Puntos de precio (historial) | 5.460 |
| Tiendas integradas | 6 (8 filas en la tabla de tiendas) |
| Juegos seguidos a diario | ~680 (más los pedidos por usuarios) |
| Plataformas | Web, Android, iPhone |

## 3. Evolución del uso (snapshots)

### Web (Vercel Web Analytics, sin cookies)
| Fecha | Visitantes del día | Páginas vistas | Notas |
|---|---|---|---|
| 15-dic | 1 | 4 | Probablemente el propio autor |
| 16-dic | 1 | 1 | Autor |
| 17-dic | 9 | 11 | Primeras visitas de terceros (Facebook, Instagram; ES 8, US 3, IE 1 en el periodo) |
| 18-dic | 1 (parcial) | 1 | |
| 25-dic (del 18 al 25) | 60 sumando los días: 6, 8, 10, 7, 13, 9, 4 y 3 (25-dic parcial) | 455 | Una persona que vuelve otro día cuenta otra vez. Incluye al autor y las comprobaciones de la propia web (no se pueden separar). Orígenes: directo 50, Instagram 7, Facebook 5, YouTube 1, Google 0. Países: ES 46, US 9, UY 2, CL 1, CO 1, PE 1. El día 18 completo sustituye al parcial de la fila anterior |
| 1-ene (del 26-dic al 1-ene) | 31 sumando los días: 6, 3, 5, 4, 5, 6 y 2 (1-ene parcial) | 101 | El 25-dic completo (10 visitantes, 594 páginas) sustituye al parcial: ese pico parece un robot y no cuenta como interés. Incluye al autor y las comprobaciones propias. Orígenes: directo 27, Facebook 2, Instagram 2, Google 2. Países: ES 18, US 12, AR 1 |

### App móvil (señal diaria anónima, un identificador por dispositivo)
| Fecha | iPhone | Android | Versión |
|---|---|---|---|
| 15-dic | 1 | 1 | 0.6.0 |
| 16-dic | 1 | 1 | 0.6.0 |
| 17-dic | 1 | 1 | 0.6.0 |
| 18-dic | 1 | 0 | 0.6.0 |
| 25-dic (del 18 al 25) | 1 cada día del 18 al 23; 0 el 24 y el 25 (parcial) | 0 | 0.6.0 |
| 1-ene (del 26-dic al 1-ene) | 1 el 26, 27, 28 y 30-dic; 0 el 29, 31 y 1-ene (parcial) | 0 | 0.6.0 |

Identificadores distintos acumulados: 3, los mismos que el 18-dic: ningún dispositivo nuevo (previsiblemente los dos móviles del autor, uno reinstalado). El 1-ene siguen siendo 3.

### Descargas e interés en GitHub
| Fecha | APK (Android) | IPA (iPhone) | Visitas al repo (14 días) | Estrellas |
|---|---|---|---|---|
| 18-dic | 3 | 7 | 73 vistas, 4 visitantes únicos | 0 |
| 25-dic | 3 (desde el 22-dic) | 18 (desde el 22-dic) | 85 vistas, 10 visitantes únicos (referentes: Instagram 2, Facebook 1) | 0 |
| 1-ene | 7 (desde el 22-dic) | 55 (desde el 22-dic) | 57 vistas, 7 visitantes únicos (referentes: github.com 1, la web 1, Instagram 1, Facebook 1) | 0 |

Las descargas no distinguen entre el autor y terceros. **El contador vuelve a cero cada vez que se publica un archivo nuevo** (el último, el 22-dic), así que las filas no se pueden restar entre sí ni son un total acumulado. Entre el 25-dic y el 1-ene no se publicó ningún archivo: +37 IPA y +4 APK. No se sabe quién ni qué los descarga, y no aparece ningún dispositivo nuevo que los acompañe.

### Cuentas y participación
| Fecha | Cuentas | Comentarios | Suscripciones push | Seguimientos pedidos |
|---|---|---|---|---|
| 18-dic | 1 (la del autor) | 2 (pruebas) | 1 | 6 |
| 25-dic | 2 (una nueva el 22-dic, de origen sin confirmar) | 2 | 1 | 6 |
| 1-ene | 2 (ninguna nueva) | 2 | 1 | 6 |

Clics de salida a tiendas registrados en la web (acumulado hasta el 25-dic, incluye pruebas del autor): Steam 6, Epic 4, Instant Gaming 3, PlayStation 2, Xbox 2, GOG 1, Amazon 1.

Acumulado hasta el 1-ene (incluye pruebas del autor): GitHub 16, Steam 9, Epic 5, Instant Gaming 3, PlayStation 2, Xbox 2, GOG 1, Amazon 1; botón de descarga Android de la web 1.

## 4. Lectura honesta
- **A 18-dic-2026 aún no hay usuarios ajenos confirmados.** Hay visitas puntuales de terceros a la web, pero ninguna instalación de la app que se pueda atribuir a otra persona.
- **A 25-dic-2026** llegan visitas desde Instagram, Facebook y YouTube y desde varios países, compatibles con personas ajenas. Sigue sin haber instalaciones de la app atribuibles a terceros: ningún dispositivo nuevo. Hay una segunda cuenta, pero no consta de quién es.
- **A 1-ene-2027** sigue sin haber usuarios ajenos confirmados: ni dispositivos ni cuentas nuevas. La web recibe menos visitas, con alguna desde Google, Facebook e Instagram. Suben las descargas del IPA sin que conste ningún uso.
- El proyecto tiene pocos días de vida pública: el plan de difusión (vídeos cortos y comunidades de ofertas) empieza ahora.
- El 17-dic es la primera señal externa (9 visitantes, con origen en redes sociales).

## 5. Acciones de difusión (para atribuir resultados)
| Fecha | Acción | Resultado |
|---|---|---|
| 15-dic | Correo a Instant Gaming con métricas iniciales | Respuesta: sin feed por ahora; seguir con afiliación |
| 17-dic | Primeros enlaces compartidos en redes | 9 visitantes ese día |
| 17 al 20-dic | Primeros 8 vídeos cortos en redes | Mediana de 1.388 vistas en Instagram; en TikTok, de 1 a 184. Unas 13 visitas a la web desde redes del 18 al 25-dic |
| 24-dic | Web verificable en Google Search Console (etiqueta publicada) | Aún sin visitas desde Google |
| 25 al 31-dic | Indexación pedida en Google Search Console (hasta agotar el cupo diario) | 2 visitas desde Google del 26-dic al 1-ene |
| _(pendiente)_ | Posts en Reddit, Chollometro y Discord | |

## 6. Qué se pedirá a Instant Gaming
- Un feed oficial de catálogo (títulos, precio, URL de afiliado) para ofrecerlo como una tienda más de «reventa de claves», con etiquetado claro y sin scraping.
- Alternativa mínima: widget o enlace profundo por producto con precio en tiempo real.
- Clics y conversiones desde el programa de afiliados (datos del panel de Instant Gaming, que solo ve el autor): **pendiente de anotar aquí**.

## 7. Cómo se actualiza este informe
Cada viernes se añade una fila nueva a cada tabla de la sección 3 con datos de:
1. `app_pings`, cuentas, comentarios, push y seguimientos (Supabase).
2. Visitas y orígenes de la web (Vercel Analytics).
3. Descargas, visitas y estrellas (GitHub). Las visitas al repo solo se conservan 14 días en GitHub: por eso se copian aquí cada semana.
4. Clics de afiliado (panel de Instant Gaming): los anota el autor.
