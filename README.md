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
pnpm exec medusa db:migrate                                # crea tablas y carga la demo
pnpm exec medusa user -e admin@example.com -p <contraseña> # usuario del panel
pnpm dev                                                   # API y panel: localhost:9000/app
```

Copiar la publishable key (panel, Settings > Publishable API keys) a `apps/storefront/.env.local` y, en otra terminal:

```bash
pnpm storefront:dev                                        # tienda: localhost:8000
python3 scripts/smoke.py                                   # compra de prueba
```

## Para un proyecto nuevo

- Nombre: `apps/storefront/src/lib/brand.ts`
- Datos iniciales (región, envíos, productos): `apps/backend/src/migration-scripts/initial-data-seed.ts`
- Imágenes de demo: `apps/backend/static/`
- Secretos: cambiar `JWT_SECRET` y `COOKIE_SECRET` antes de publicar

## Estado

- [x] Medusa, región Argentina y tienda demo
- [ ] Mercado Pago (hoy el pago es el de prueba de Medusa)
- [ ] Factura electrónica ARCA
- [ ] Envíos con correos argentinos
- [ ] Stripe
- [ ] Textos de la tienda en español
