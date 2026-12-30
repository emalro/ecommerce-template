import { loadEnv, defineConfig } from '@medusajs/framework/utils'

loadEnv(process.env.NODE_ENV || 'development', process.cwd())

const {
  MERCADOPAGO_ACCESS_TOKEN,
  MERCADOPAGO_WEBHOOK_SECRET,
  MEDUSA_BACKEND_URL = "http://localhost:9000",
  STOREFRONT_URL = "http://localhost:8000",
  SMTP_URL,
  EMAIL_FROM,
} = process.env

// El panel usa el canal "feed"; "email" sale por SMTP, o solo al log si no está configurado.
const notification = {
  resolve: "@medusajs/medusa/notification",
  options: {
    providers: [
      {
        resolve: "@medusajs/medusa/notification-local",
        id: "local",
        options: { channels: SMTP_URL ? ["feed"] : ["feed", "email"] },
      },
      ...(SMTP_URL
        ? [
            {
              resolve: "./src/modules/smtp",
              id: "smtp",
              options: { channels: ["email"], url: SMTP_URL, from: EMAIL_FROM },
            },
          ]
        : []),
    ],
  },
}

// Se registra solo el proveedor: el modulo "conexion" del paquete pasa las llaves por un servidor de terceros.
const mercadoPago = {
  resolve: "@ia-erp/medusa-payment-mercadopago/providers/mercadopago",
  id: "ar",
  options: {
    country: "AR",
    access_token: MERCADOPAGO_ACCESS_TOKEN,
    webhook_secret: MERCADOPAGO_WEBHOOK_SECRET,
    return_url: `${STOREFRONT_URL}/api/mercadopago-return`,
    // Mercado Pago solo puede avisar a una URL publica https.
    notification_url: MEDUSA_BACKEND_URL.startsWith("https://")
      ? `${MEDUSA_BACKEND_URL}/hooks/payment/mercadopago_ar`
      : undefined,
    // Sin esto el paquete manda su propio ID de integrador en cada cobro.
    integrator_id: process.env.MERCADOPAGO_INTEGRATOR_ID,
  },
}

// Efectivo está siempre registrado; se ofrece solo si la región lo tiene y el pedido se retira.
const payment = {
  resolve: "@medusajs/medusa/payment",
  options: {
    providers: [
      { resolve: "./src/modules/cash-payment", id: "local" },
      ...(MERCADOPAGO_ACCESS_TOKEN ? [mercadoPago] : []),
    ],
  },
}

// Sin usuario de la API no se registra: la tienda sigue con las tarifas fijas.
const correo = {
  resolve: "@medusajs/medusa/fulfillment",
  options: {
    providers: [
      { resolve: "@medusajs/medusa/fulfillment-manual", id: "manual" },
      { resolve: "./src/modules/correo-argentino", id: "correo" },
    ],
  },
}

// Fotos subidas desde el panel: en un hosting el disco se borra en cada deploy, por eso S3 o R2.
const file = {
  resolve: "@medusajs/medusa/file",
  options: {
    providers: [
      process.env.S3_BUCKET
        ? {
            resolve: "@medusajs/medusa/file-s3",
            id: "s3",
            options: {
              bucket: process.env.S3_BUCKET,
              endpoint: process.env.S3_ENDPOINT,
              region: process.env.S3_REGION || "auto",
              access_key_id: process.env.S3_ACCESS_KEY_ID,
              secret_access_key: process.env.S3_SECRET_ACCESS_KEY,
              file_url: process.env.S3_FILE_URL,
              additional_client_config: { forcePathStyle: true },
            },
          }
        : {
            resolve: "@medusajs/medusa/file-local",
            id: "local",
            options: { backend_url: `${MEDUSA_BACKEND_URL}/static` },
          },
    ],
  },
}

// En producción los eventos, los workflows y los bloqueos van a Redis para no perderse al reiniciar.
const redisUrl = process.env.NODE_ENV === "production" ? process.env.REDIS_URL : undefined
const redis = redisUrl
  ? [
      { resolve: "@medusajs/medusa/event-bus-redis", options: { redisUrl } },
      { resolve: "@medusajs/medusa/workflow-engine-redis", options: { redis: { redisUrl } } },
      {
        resolve: "@medusajs/medusa/locking",
        options: {
          providers: [
            {
              resolve: "@medusajs/medusa/locking-redis",
              id: "redis",
              is_default: true,
              options: { redisUrl },
            },
          ],
        },
      },
    ]
  : []

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    redisUrl,
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET,
      cookieSecret: process.env.COOKIE_SECRET,
    }
  },
  modules: [
    { resolve: "./src/modules/withdrawal" },
    { resolve: "./src/modules/store-campaign" },
    { resolve: "./src/modules/price-change" },
    { resolve: "./src/modules/delivery-proof" },
    { resolve: "./src/modules/order-review" },
    { resolve: "./src/modules/chargeback" },
    notification,
    file,
    ...redis,
    payment,
    ...(process.env.MICORREO_USER ? [correo] : []),
  ],
})
