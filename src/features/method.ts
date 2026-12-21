/** Texto de «Cómo comprobamos los precios» (`/metodo`). Solo afirmaciones que el código cumple: revisar si cambia el sistema. */
export const METHOD_SECTIONS: { title: string; body: string[] }[] = [
  {
    title: 'De dónde salen los precios',
    body: [
      'Cuando buscas un juego, Gangazo pregunta en ese momento a Steam, Epic Games, GOG, Xbox, PlayStation y Nintendo eShop (esta última solo con el país España) y te enseña lo que cada tienda responde: precio, precio normal y enlace. No inventamos ni estimamos precios.',
      'Si una tienda no responde, te avisamos de que falta en lugar de ocultarlo; las demás siguen funcionando.',
    ],
  },
  {
    title: 'Ofertas del inicio e historial',
    body: [
      'Una vez al día revisamos una lista de cientos de juegos populares y guardamos su precio solo cuando cambia. Con eso salen las «Mejores ofertas», el historial de la ficha y el aviso de mínimo histórico.',
      'Las ofertas del inicio son las vistas en los últimos días; si una tienda cambia sus precios entre revisiones, puede haber un desfase. El precio que cuenta es siempre el de la tienda al abrir el enlace.',
    ],
  },
  {
    title: 'Qué descartamos',
    body: [
      'Descartamos descuentos que parecen errores de la tienda o del formato de sus datos, y las filas sin precio o sin enlace válido. Preferimos enseñar menos ofertas antes que una falsa.',
    ],
  },
  {
    title: 'Nadie paga por aparecer',
    body: [
      'Ninguna tienda ni editor paga por salir mejor colocado: ordenamos por precio y descuento. Gangazo es una web independiente y no está afiliada ni patrocinada por ninguna tienda.',
      'La única excepción está declarada: en la ficha hay un enlace de búsqueda a Instant Gaming con un identificador de afiliado, por si te interesa mirar allí. No mostramos sus precios, y es una tienda de reventa de claves.',
    ],
  },
  {
    title: 'Límites que conviene conocer',
    body: [
      'Algunas tiendas no publican un servicio oficial para consultar sus precios; usamos las consultas públicas de sus propias webs, que pueden cambiar sin aviso. Vigilamos cada día que sigan funcionando.',
      'Los precios dependen del país y de la cuenta. «En otros países» enseña precios de referencia sin convertir la moneda, y muchas tiendas no permiten comprar con otra región.',
      'Si ves un precio que no cuadra, cuéntanoslo desde Ajustes («Ayúdanos a mejorar»): lo revisamos.',
    ],
  },
];
