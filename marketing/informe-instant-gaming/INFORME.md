# Informe de uso de Gangazo para Instant Gaming

Documento vivo. Cada semana se añade una fila a las tablas de «Evolución» (snapshots con fecha). Cuando toque escribir a Instant Gaming, se resume lo que haya y se adjunta como PDF.

**Contexto:** solicitud de feed/API de productos como afiliado `gamer-aa3b8d` (ticket nº 13900423). Respuesta de Instant Gaming (15-dic-2026): de momento no hay feed; volver a escribir más adelante y, mientras tanto, usar el programa de afiliación. Próximo contacto previsto: **10 de febrero de 2027**.

## 1. Qué es Gangazo
Comparador gratuito de precios de videojuegos (Steam, Epic, GOG, Xbox, PlayStation y Nintendo eShop, Europa), con historial de precios, mínimo histórico, avisos de bajada y juegos gratis de la semana. Sin anuncios. Proyecto personal de una sola persona.
- Web: https://app-comparador-juegos.vercel.app
- App Android e iPhone (instalación manual) y código: https://github.com/Daniel19Arias/app-comparador-juegos
- Instant Gaming aparece hoy solo como **enlace de afiliado de búsqueda** en la ficha de cada juego, rotulado como «reventa de claves». No se usan datos ni precios de Instant Gaming (decisión: no se hace scraping).

## 2. Lo que está construido (18-dic-2026)
| Concepto | Dato |
|---|---|
| Juegos en la base de datos | 1.692 |
| Ofertas guardadas | 3.289 |
| Puntos de precio (historial) | 3.689 |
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

### App móvil (señal diaria anónima, un identificador por dispositivo)
| Fecha | iPhone | Android | Versión |
|---|---|---|---|
| 15-dic | 1 | 1 | 0.6.0 |
| 16-dic | 1 | 1 | 0.6.0 |
| 17-dic | 1 | 1 | 0.6.0 |
| 18-dic | 1 | 0 | 0.6.0 |

Identificadores distintos acumulados: 3 (previsiblemente los dos móviles del autor, uno reinstalado).

### Descargas e interés en GitHub
| Fecha | APK (Android) | IPA (iPhone) | Visitas al repo (14 días) | Estrellas |
|---|---|---|---|---|
| 18-dic | 3 | 7 | 73 vistas, 4 visitantes únicos | 0 |

Las descargas de GitHub son acumuladas desde el 15-dic y no distinguen entre el autor y terceros.

### Cuentas y participación
| Fecha | Cuentas | Comentarios | Suscripciones push | Seguimientos pedidos |
|---|---|---|---|---|
| 18-dic | 1 (la del autor) | 2 (pruebas) | 1 | 6 |

## 4. Lectura honesta
- **A 18-dic-2026 aún no hay usuarios ajenos confirmados.** Hay visitas puntuales de terceros a la web, pero ninguna instalación de la app que se pueda atribuir a otra persona.
- El proyecto tiene pocos días de vida pública: el plan de difusión (vídeos cortos y comunidades de ofertas) empieza ahora.
- El 17-dic es la primera señal externa (9 visitantes, con origen en redes sociales).

## 5. Acciones de difusión (para atribuir resultados)
| Fecha | Acción | Resultado |
|---|---|---|
| 15-dic | Correo a Instant Gaming con métricas iniciales | Respuesta: sin feed por ahora; seguir con afiliación |
| 17-dic | Primeros enlaces compartidos en redes | 9 visitantes ese día |
| _(pendiente)_ | Primeros vídeos en TikTok, Reels y Shorts | |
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
