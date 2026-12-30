# Publicar la demo (Railway + Cloudflare R2)

Las claves se cargan en las variables de cada servicio. No van en el repo ni en un chat.

## 1. Cloudflare R2 (fotos subidas desde el panel)

1. Crear un bucket en R2.
2. Activar el acceso público: con un dominio propio, o con la dirección `r2.dev` (alcanza para una demo; Cloudflare le limita los pedidos y no la recomienda para producción).
3. Crear un token de API de R2 con permiso de lectura y escritura **solo sobre ese bucket**. Guardar el Access Key ID, el Secret y el Account ID.

## 2. Railway: servicios

En un proyecto nuevo:

1. Agregar **PostgreSQL** y **Redis**.
2. Agregar el repo de GitHub dos veces, como servicios `backend` y `storefront`. Si Railway propone servicios automáticamente, revisar que usen los comandos de abajo. El directorio raíz queda en `/`.
3. En cada uno, Settings > Networking > generar el dominio. Hace falta antes del primer deploy.

## 3. Backend

| Ajuste | Valor |
|---|---|
| Build Command | `pnpm --filter @dtc/backend build` |
| Pre-deploy Command | `pnpm --filter @dtc/backend predeploy` |
| Start Command | `pnpm --filter @dtc/backend start:prod` |
| Healthcheck Path | `/health` |

Variables:

```
NODE_ENV=production
RAILPACK_NODE_VERSION=22
DATABASE_URL=${{Postgres.DATABASE_URL}}
REDIS_URL=${{Redis.REDIS_URL}}
JWT_SECRET=          # openssl rand -hex 32
COOKIE_SECRET=       # openssl rand -hex 32, distinto del anterior
MEDUSA_BACKEND_URL=https://<dominio del backend>
STOREFRONT_URL=https://<dominio de la tienda>
ADMIN_CORS=https://<dominio del backend>
STORE_CORS=https://<dominio de la tienda>
AUTH_CORS=https://<dominio del backend>,https://<dominio de la tienda>
S3_BUCKET=
S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=
S3_FILE_URL=https://<dirección pública del bucket>
SEED_DEMO=true
```

`MEDUSA_BACKEND_URL` y `SEED_DEMO` tienen que estar **antes del primer deploy**: la demo se carga una sola vez y las direcciones de sus fotos quedan guardadas en la base.

## 4. Usuario del panel y catálogo completo

Con la [CLI de Railway](https://docs.railway.com/cli), entrar al servicio (`railway ssh`) y correr:

```bash
cd /app/apps/backend
pnpm exec medusa user -e <tu email> -p <contraseña larga>
pnpm exec medusa exec ./src/scripts/demo-catalog.ts
pnpm exec medusa exec ./src/scripts/demo-showcase.ts
pnpm exec medusa exec ./src/scripts/setup-pickup.ts
```

Las ofertas temporales de demostración vencen a los 3 días. Volver a correr `demo-showcase.ts` las renueva.

## 5. Tienda

En el panel (`https://<dominio del backend>/app`), copiar la clave de Settings > Publishable API keys.

| Ajuste | Valor |
|---|---|
| Build Command | `pnpm --filter @dtc/storefront build` |
| Start Command | `pnpm --filter @dtc/storefront start` |

```
RAILPACK_NODE_VERSION=22
NEXT_PUBLIC_MEDUSA_BACKEND_URL=https://<dominio del backend>
NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=
NEXT_PUBLIC_BASE_URL=https://<dominio de la tienda>
NEXT_PUBLIC_DEFAULT_REGION=ar
```

Las variables `NEXT_PUBLIC_*` se fijan al compilar: después de cambiarlas hay que volver a desplegar. El primer intento de la tienda falla mientras no tenga la clave.

## 6. Revisar

- La tienda muestra productos con fotos.
- En el panel, la ubicación tiene dirección: es la que ve quien elige retirar en el local.
- Una compra con transferencia llega hasta el final y aparece en el panel.
- Una foto subida en una campaña se ve en la tienda y aparece en el bucket.

## Antes de compartir la dirección

- La demo no lleva credenciales reales de Mercado Pago ni de Correo.
- Cualquiera puede crear cuentas y pedidos: avisar que no carguen datos reales.
- No compartir el usuario del panel; para mostrarlo, crear uno aparte y borrarlo después.
- Railway y R2 pueden cobrar según el uso: revisar los planes y poner un límite de gasto.

## Si algo falla

- Fotos de demostración rotas: `MEDUSA_BACKEND_URL` no estaba cargada en el primer deploy.
- No se puede entrar al panel: revisar que `ADMIN_CORS` y `AUTH_CORS` tengan el dominio exacto, con `https://` y sin barra al final.
- El backend no conecta con Redis por la red privada: probar agregando `?family=0` al final de `REDIS_URL`.
