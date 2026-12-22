/** Texto de «Cómo comprobamos los precios» (`/metodo`). Solo afirmaciones que el código cumple: revisar si cambia el sistema. */
export const METHOD_SECTIONS: { title: string; body: string[] }[] = [
  {
    title: 'De dónde salen los precios',
    body: [
      'Cuando buscas un juego o abres su ficha, preguntamos en ese momento a Steam, Epic Games, GOG, Xbox, PlayStation y Nintendo eShop. Te enseñamos lo que responde cada una: el precio, el precio normal si lo da y el enlace.',
      'No inventamos ni estimamos precios. Si acabas de mirar un juego, reutilizamos esa respuesta durante unos minutos.',
      'Si una tienda no responde, te decimos cuál falta y seguimos con las demás.',
      'Nintendo eShop solo se consulta con el país España. Su descuento se enseña únicamente cuando la propia tienda lo confirma.',
    ],
  },
  {
    title: 'Cada cuánto los revisamos',
    body: [
      'También guardamos el precio en España de unos 680 juegos populares. Los revisamos por partes a lo largo de la semana y, los 40 más pedidos, cada día. De ahí salen las listas de ofertas y el historial de cada ficha.',
      'Una oferta guardada se enseña como mucho 72 horas después de la última vez que la vimos. En ese tiempo la tienda puede cambiarla: al comprar, manda su precio.',
      'Epic Games es la excepción: bloquea las comprobaciones automáticas, así que sus ofertas no se revisan a diario. En la ficha de cada juego sí consultamos su precio en el momento.',
      'El «mínimo registrado» es el precio más bajo desde que seguimos ese juego, no el de toda su historia. No cuenta los precios de Nintendo eShop.',
    ],
  },
  {
    title: 'Qué descartamos',
    body: [
      'En las listas de ofertas dejamos fuera lo que no tiene precio o enlace válido y las rebajas de menos del 20\u00A0%.',
      'En Nintendo eShop descartamos las rebajas de más del 80\u00A0%, porque parecen errores de su catálogo. Preferimos enseñar menos ofertas antes que una falsa.',
    ],
  },
  {
    title: 'El orden no se vende',
    body: [
      'No cobramos a las tiendas por salir antes: ordenamos por precio y descuento. En la búsqueda sale primero lo que más se parece a lo que escribes.',
      'Gangazo es independiente. La única excepción es el enlace de afiliado a Instant Gaming que hay en las fichas: si compras allí, puede darnos una comisión sin coste para ti. Es una tienda de reventa de claves y no mostramos sus precios.',
    ],
  },
  {
    title: 'Límites que conviene conocer',
    body: [
      'Algunas tiendas no tienen un servicio oficial para consultar sus precios. Usamos las consultas públicas de sus propias webs, que pueden cambiar sin aviso. Cada día comprobamos que siguen funcionando, salvo la de Epic Games.',
      'Los precios dependen del país y de tu cuenta en la tienda. «En otros países» enseña precios de referencia sin convertir la moneda, y muchas tiendas no dejan comprar en otra región.',
    ],
  },
];
