import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

// El panel no lee las variables de entorno: la dirección de la tienda se la pide al backend.
export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  res.json({ url: process.env.STOREFRONT_URL || "http://localhost:8000" })
}
