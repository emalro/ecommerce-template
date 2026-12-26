import { loadEnv, defineConfig } from '@medusajs/framework/utils'

loadEnv(process.env.NODE_ENV || 'development', process.cwd())

const {
  MERCADOPAGO_ACCESS_TOKEN,
  MERCADOPAGO_WEBHOOK_SECRET,
  MEDUSA_BACKEND_URL = "http://localhost:9000",
  STOREFRONT_URL = "http://localhost:8000",
} = process.env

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
    ...(MERCADOPAGO_ACCESS_TOKEN ? [mercadoPago] : []),
  ],
})
