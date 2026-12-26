// Solo para pruebas: apunta el SDK de Mercado Pago al servidor falso de scripts/mp_test.py.
// shortcut: depende de una ruta interna del SDK; si cambia de version, revisar.
const { createRequire } = require("node:module")
const path = require("node:path")
const backend = createRequire(path.join(__dirname, "../apps/backend/package.json"))
const plugin = createRequire(backend.resolve("@ia-erp/medusa-payment-mercadopago/providers/mercadopago"))
const root = path.dirname(plugin.resolve("mercadopago"))
require(path.join(root, "utils/config")).AppConfig.BASE_URL = "http://localhost:4010"
