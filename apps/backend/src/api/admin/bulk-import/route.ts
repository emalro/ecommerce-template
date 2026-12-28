import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { importCatalog, previewCatalog } from "../../../lib/import-catalog"

export type BulkImportBody = { csv: string; photos: Record<string, string>; confirm: boolean }

// Evita cargar dos veces si se aprieta el botón mientras todavía está cargando.
let running = false

export async function POST(req: MedusaRequest<BulkImportBody>, res: MedusaResponse) {
  const { csv, photos, confirm } = req.validatedBody
  const preview = await previewCatalog(req.scope, csv, Object.keys(photos))
  if (!confirm || preview.errors.length) {
    res.json(preview)
    return
  }
  if (running) {
    throw new MedusaError(MedusaError.Types.CONFLICT, "Ya hay una carga en curso")
  }
  running = true
  try {
    res.json({ ...preview, created: await importCatalog(req.scope, preview.products, photos) })
  } finally {
    running = false
  }
}
