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
  resolve: "@medusajs/medusa/payment",
  options: {
    providers: [
      {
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
      },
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

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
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
    notification,
    ...(MERCADOPAGO_ACCESS_TOKEN ? [mercadoPago] : []),
    ...(process.env.MICORREO_USER ? [correo] : []),
  ],
})
