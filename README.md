# NexMarket — demo React + Vite + Tailwind

Marketplace demostrativo basado en el HTML original y en el catálogo público de DummyJSON. No procesa pagos, pedidos ni autenticación real.

## Requisitos

- Node.js 18 o superior
- npm
- Conexión a internet para cargar los productos de DummyJSON y Google Fonts

## Ejecutar

```bash
npm install
npm run dev
```

Vite mostrará la dirección local para abrir en el navegador. Para generar la versión de producción:

```bash
npm run build
npm run preview
```

## Qué se implementó

- React, Vite y Tailwind CSS.
- Página de inicio independiente: hero de ancho completo, accesos por categoría y cinco ofertas principales por categoría.
- Página de catálogo separada: filtros, resultados y ordenamiento. Se abre desde la navegación superior, los accesos de categoría y los botones “Ver todo”.
- Estilo visual renovado con hero de alto impacto, paleta azul/verde, tarjetas redondeadas, sombras suaves y ajustes responsive.
- Secciones por categoría principal, con los cinco productos de mayor descuento de cada grupo y acceso a todo el grupo.
- Filtros combinables por grupo, subcategoría, búsqueda, precio mínimo/máximo y orden.
- Tarjetas y ficha de producto sin mensajes de envío gratis.
- Umbral ilustrativo de envío gratis únicamente dentro del carrito.
- Favoritos vinculados a una cuenta demo local; se solicita iniciar sesión o registrarse al pulsar el corazón sin sesión.
- Carrito, cantidades, eliminación y checkout simulado.
- Avisos visibles de que no se realizan compras ni pagos reales.

## Nota sobre DummyJSON

DummyJSON admite `limit=0` para devolver todos los productos. La aplicación usa ese endpoint para calcular correctamente los cinco mayores descuentos de cada grupo, en vez de ordenarlos solo entre los primeros 20 o 30 resultados. La API proporciona productos de muestra y no persiste cambios de catálogo.

DummyJSON tampoco ofrece una categoría de electrodomésticos/línea blanca como tal. Por eso el grupo se denomina **Hogar y cocina** y reúne `kitchen-accessories`, `furniture` y `home-decoration`. Si se desea mostrar refrigeradores, lavadoras u otros electrodomésticos, habría que usar otra fuente de datos o añadir productos ficticios propios.

## Datos locales

Las cuentas de prueba, sesión, favoritos y carrito se almacenan en `localStorage` del navegador. No usar contraseñas reales. Para un sitio de producción habría que implementar un backend y autenticación segura.
