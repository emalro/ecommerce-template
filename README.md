# ecommerce-template

Base para tiendas online argentinas sobre [Medusa v2](https://docs.medusajs.com) y Next.js. Desarrollado por [emalro](https://emalro.com.ar).

La tienda de demostración es **Nimbo** (inventada): pesos argentinos, IVA 21% incluido y productos con talle y color.

## Levantar en local

Requiere Node 22.23.4 o superior, pnpm 10, PostgreSQL 15 o superior y Redis.

```bash
pnpm install
cp apps/backend/.env.template apps/backend/.env            # completar DATABASE_URL y secretos
cp apps/storefront/.env.template apps/storefront/.env.local
createdb nimbo
cd apps/backend
SEED_DEMO=true pnpm exec medusa db:migrate                 # crea tablas y carga la demo
pnpm exec medusa user -e admin@example.com -p <contraseña> # usuario del panel
pnpm dev                                                   # API y panel: localhost:9000/app
```

Copiar la publishable key (panel, Settings > Publishable API keys) a `apps/storefront/.env.local` y, en otra terminal:

```bash
pnpm storefront:dev                                        # tienda: localhost:8000
python3 scripts/smoke.py                                   # compra de prueba
```

## Publicar

Pasos para Railway y Cloudflare R2 en [docs/deploy.md](docs/deploy.md).

## Mercado Pago

Usa [`@ia-erp/medusa-payment-mercadopago`](https://www.npmjs.com/package/@ia-erp/medusa-payment-mercadopago), version fija, **solo el proveedor de pago**. No agregarlo a `plugins`: su conexion por OAuth pasa las llaves por un servidor del autor.

1. Crear una aplicacion en el [panel de desarrolladores](https://www.mercadopago.com.ar/developers/panel/app).
2. Completar `MERCADOPAGO_ACCESS_TOKEN` (empezar con credenciales de prueba) y `MERCADOPAGO_WEBHOOK_SECRET` en `apps/backend/.env`.
3. Si la base ya existia, habilitar Mercado Pago en el panel: Settings > Regions > Argentina.
4. Para recibir webhooks, `MEDUSA_BACKEND_URL` tiene que ser https publica.

En produccion, correr `db:migrate` sin `SEED_DEMO`: deja la region Argentina e IVA, sin productos, envios ni medios de pago. Se decide en la primera migracion de cada base.

## Transferencia bancaria

Usa el pago manual de Medusa (`pp_system_default`). En el panel, habilitarlo como medio de pago en Settings > Regions > Argentina y cargar alias, CBU y titular en Ajustes > Apariencia y ventas. El pedido queda autorizado y sin cobrar; cuando entra la plata, se confirma con **Capture payment** en el pedido.

Prueba sin tocar la API real: ver las instrucciones en `scripts/mp_test.py`.

## Retiro en el local y comprobantes de entrega

1. Crear la forma de retiro, una sola vez: `cd apps/backend && npx medusa exec ./src/scripts/setup-pickup.ts`
2. Cargar la dirección del local en el panel, en la ubicación (Ajustes > Ubicaciones).
3. Cargar logo, razón social y CUIT en Ajustes > Apariencia y ventas.

En cada pedido preparado, el bloque **Entrega** imprime el recibo y guarda los archivos. No se puede marcar como entregado sin ellos: recibo firmado para retiro o entrega propia; guía y captura de la entrega para envíos por correo o con número de seguimiento. Los archivos quedan en la base de datos, solo visibles con sesión del panel, y no se borran (Mercado Pago pide conservarlos al menos un año).

## Revisión de riesgo

Marca los pedidos sin preparar con alguna señal: contracargo anterior (DNI, email o dirección), un DNI con otro nombre o varios emails, varios pedidos seguidos, un titular de tarjeta distinto del comprador (Mercado Pago) o una primera compra muy por encima del promedio (desde 5 ventas previas). No se pueden preparar ni cargar en MiCorreo hasta aprobarlos en **Pedidos > Para revisar**, donde también se ajustan las reglas. No reemplaza al antifraude del medio de pago. Al actualizar, correr `npx medusa db:migrate`.

## Contracargos

En **Pedidos > Contracargos** se carga cada caso a mano (número, motivo, monto y fecha límite). El panel junta la evidencia guardada, la ordena según el motivo, marca lo que falta y genera un informe para imprimir o guardar como PDF; los comprobantes en PDF se adjuntan aparte en Mercado Pago. Los casos abiertos aparecen en Pendientes. Todavía no recibe ni envía nada a Mercado Pago. Al actualizar, correr `npx medusa db:migrate`.

## Efectivo al retirar

Se ofrece solo cuando el comprador elige retirar en el local; con envío quedan transferencia y Mercado Pago. Se activa junto con el retiro: `npx medusa exec ./src/scripts/setup-pickup.ts` (se puede repetir). El pedido se prepara sin estar cobrado, el cobro se confirma desde Pendientes o el pedido y no se puede marcar entregado sin confirmarlo.

## Datos que se piden al comprar

DNI, teléfono y aceptación de términos son obligatorios; cada uno se apaga en Ajustes > Apariencia y ventas > Ventas. La hora de la aceptación queda en los metadatos del pedido (`terms_accepted_at`). Si la tienda tiene su propia política de privacidad, tiene que explicar para qué pide el DNI y el teléfono.

## Ventas facturadas por fuera

Si la factura se emite desde la web de ARCA o la hace un contador, se anota en el pedido (panel, caja **Facturacion**) con letra, punto de venta y numero. El numero no se valida contra ARCA.

## Estadísticas

Panel, **Estadísticas**: ventas cobradas de hoy, 7, 30 o 90 días comparadas con el período anterior, medios de pago, envíos, productos que más facturan y descarga para Excel de los pedidos del período y de todos los clientes. Cada venta cuenta el día en que se hizo el pedido (hora de Argentina). No mide visitas.

## Pendientes del día

Panel, **Pendientes**: cobros por confirmar, pedidos por preparar y despachar, envíos por cargar en MiCorreo, arrepentimientos sin resolver y variantes con 3 unidades o menos.

Al entrar al panel, arriba de Pedidos hay un resumen. Desde **Pendientes** se confirma una transferencia o se marca un pedido como preparado, y se ve qué falta configurar (puesta en marcha).

## Carga masiva de productos

Panel, **Carga masiva**: bajar la plantilla, completar una fila por talle y color, elegir las fotos, revisar y cargar. Acepta el CSV tal como lo guarda Excel. Los productos que ya existen (mismo nombre) no se modifican.

## Actualizar precios en bloque

Productos > Actualizar precios sube o baja un porcentaje por categoría y marca, con vista previa. Cambia el precio normal en pesos; las listas de precios (ofertas y campañas) quedan igual. Cada cambio queda en un historial con usuario, antes y después, descargable en CSV, y el último se puede deshacer. Las ediciones hechas producto por producto no se registran.

Al actualizar el proyecto, correr `npx medusa db:migrate` en `apps/backend`.

## Menú, redes y medición

En **Tienda online**, "Menú de la tienda" ordena y oculta los enlaces del encabezado y del pie, y permite agregar propios (una ruta de la tienda o https). Términos y privacidad siempre se ven. "Redes y medición" carga las redes del pie, Google Analytics y el Píxel de Meta. Los dos códigos solo se cargan si el comprador acepta el aviso de cookies, y nunca en direcciones con códigos secretos (recuperar contraseña, verificar cuenta, reclamar pedidos). Si los usás, contalo en la Política de privacidad.

## Filtros y direcciones

Todos los listados (tienda, categorías, marcas, ofertas, campañas y búsqueda) tienen los mismos filtros, que salen de los productos de esa página. El estado queda en la dirección y se puede compartir o usar en un banner:

`/store?categoria=buzos&color=negro,bordo&talle=m&desde=10000&hasta=40000&oferta=1&envio=gratis&orden=menor-precio`

Los nombres de las opciones del producto son los de los filtros (`talle`, `color`, `numero`). El círculo de cada color sale de `apps/storefront/src/lib/util/color-swatch.ts`; un color que no esté ahí se muestra con su nombre. Se filtra en la tienda, pensado para hasta 1000 productos por página.

## Portada, ofertas y modo oscuro

- La portada de los ajustes (`hero_*`) es la última imagen del carrusel; sin campañas activas, la única.
- Las ofertas salen de las listas de precios de tipo oferta (panel, **Listas de precios**). La "Oferta del día" es la de mayor descuento.
- La foto de cada categoría es la de su primer producto.
- El modo oscuro sigue al dispositivo y se puede cambiar desde el encabezado.
- En **Apariencia y ventas > Ventas**: envío gratis desde un monto (crea la promoción automática `ENVIO-GRATIS`, que descuenta el envío al comprar), cuotas sin interés (solo informativas: activarlas también en Mercado Pago) y guía de talles.
- El cálculo de envío del producto usa MiCorreo; sin conectar, muestra el costo informado en Apariencia y ventas.
- Campañas y ofertas de ejemplo en una base ya creada: `cd apps/backend && npx medusa exec ./src/scripts/demo-showcase.ts`
- Catálogo de demostración ampliado (36 productos inventados, marcas como colecciones) en una base ya creada: `cd apps/backend && npx medusa exec ./src/scripts/demo-catalog.ts`. Se puede repetir.

## Qué se configura y dónde

Panel, **Ajustes > Apariencia y ventas** (se ve en la tienda en un minuto). Se guarda en la metadata de la región Argentina, con estas claves:

| Clave | Qué es |
|---|---|
| `store_name` | Nombre en el encabezado, pie y títulos |
| `hero_title`, `hero_subtitle`, `hero_button` | Textos de la portada |
| `hero_image`, `hero_image_mobile` | Fotos de la portada: se suben y encuadran desde el panel |
| `accent_color` | Color de botones, en formato `#7a1f4d` |
| `contact_email`, `contact_whatsapp` | Contacto en el pie y en /contact |
| `transfer_alias`, `transfer_cbu`, `transfer_holder` | Datos para transferir |
| `shipping_rate`, `return_window_days`, etc. | Lo que dicen las páginas de envíos y devoluciones |

Claves, direcciones y base de datos van en variables de entorno (`.env.template` de cada app).

## Banners y promos

En el panel, **Tienda online > Banners y promos**. Las del carrusel de portada: cada una tiene título, texto, texto del botón, fechas y, opcionalmente, fotos, una lista de precios y una categoría destacada. Entran y salen solas según las fechas. Si usan una lista de precios, esta toma las fechas de la campaña y el botón lleva a una página con sus productos. La portada de los ajustes va siempre al final del carrusel.

Las de "Entre los productos" son tarjetas del tamaño de un producto que aparecen al azar (una cada 8) en Todos los productos, categorías, marcas y Ofertas. Pueden ser un aviso (foto o color, texto y enlace, o solo la imagen) o un producto marcado como Destacado.

Fotos: JPG, PNG o WebP de hasta 10 MB; el panel permite elegir el recorte y las guarda en 1920 × 500 (escritorio) y 780 × 560 (celular, opcional).

Los productos de una campaña con fecha de fin también aparecen en "Ofertas temporales".

## Botón de arrepentimiento

Obligatorio (Disposición 954/2025). En la portada lleva a `/arrepentimiento` la primera tarjeta (tiene que quedar primera para verse en el celular) y en el resto de las páginas una franja superior; el comprador recibe un código en el momento y la solicitud queda en el panel, en **Arrepentimientos**. El comprador recibe el código por email y la tienda un aviso en `contact_email`. El reintegro se hace desde el pedido.

## Emails

Salen al confirmar un pedido y al usar el botón de arrepentimiento. En `apps/backend/.env`: `SMTP_URL` (la da cualquier proveedor de correo) y `EMAIL_FROM` (una dirección que ese proveedor te deje usar). Sin `SMTP_URL` no se envía nada: solo queda en el log.

## Guía de uso

**Ayuda > Guía de uso** explica en el panel cada tarea diaria, con un botón a la pantalla. Al cambiar un flujo, actualizá `apps/backend/src/admin/routes/ayuda/guia/page.tsx`.

## Puesta en marcha

El panel tiene una pantalla **Ayuda > Puesta en marcha** con lo que falta para vender: datos de la tienda, productos propios, cobros, envíos y correos. Los datos de la demo no cuentan como propios. De las variables del servidor solo muestra si están cargadas, nunca su valor.

## Para un proyecto nuevo

- Nombre y textos: desde el panel (ver arriba)
- Datos iniciales (región, envíos, productos): `apps/backend/src/migration-scripts/initial-data-seed.ts`
- Imágenes de demo: `apps/backend/static/`
- Secretos: cambiar `JWT_SECRET` y `COOKIE_SECRET` antes de publicar

## Carritos abandonados

Panel, **Carritos abandonados**: compradores que dejaron su email y no terminaron la compra (entre 1 y 30 días). Cada uno se puede recordar una sola vez por email, a mano. El enlace del correo arma un carrito nuevo con los mismos productos (usa `STOREFRONT_URL`); sin `SMTP_URL` el correo solo se anota en el log.

## Páginas

Panel, **Páginas**: textos de Quiénes somos, Preguntas frecuentes (ocultas hasta activarlas), envíos, devoluciones, términos, privacidad y contacto. Admite `## subtítulo`, `- lista`, párrafos e imágenes. Los textos de ejemplo de términos y privacidad hay que reemplazarlos antes de publicar.

## Portada

Panel, **Tienda online > Portada**: qué secciones se ven en el inicio y en qué orden (ofertas temporales, ofertas, categorías y productos por categoría). El carrusel y los accesos rápidos quedan fijos.

## Estado

- [x] Medusa, región Argentina y tienda demo
- [x] Mercado Pago (Checkout Pro); falta probarlo con credenciales reales
- [ ] Factura electrónica ARCA
- [ ] Envíos con correos argentinos
- [ ] Stripe
- [ ] Textos de la tienda en español

## Envíos con Correo Argentino

Usa la API MiCorreo: cotiza en el checkout (a domicilio o a sucursal) y carga los pedidos en tu cuenta desde la página **Envíos** del panel. El rótulo se saca desde MiCorreo y el número de seguimiento se carga a mano en el pedido.

1. Completar las variables `MICORREO_*` en `apps/backend/.env` (ver `.env.template`).
2. Crear las formas de envío, una sola vez: `cd apps/backend && npx medusa exec ./src/scripts/setup-correo.ts`
3. Cargar peso (gramos) y medidas (cm) en cada variante de producto.

Sin credenciales se puede probar con `node scripts/micorreo-fake.cjs` y `MICORREO_URL=http://localhost:4010`.
