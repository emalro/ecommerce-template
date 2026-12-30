import { REASONS, Reason } from "./chargeback"
import type { chargebackFile } from "./chargeback-file"

const esc = (value: string) => value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/** Informe para imprimir o guardar como PDF. Las imágenes van adentro; los PDF se adjuntan aparte. */
export function chargebackReport({ chargeback, order, store, sections, proofs }: Awaited<ReturnType<typeof chargebackFile>>) {
  const title = `Contracargo ${chargeback.case_number}, pedido #${order.display_id}`
  const body = sections
    .map((s) => `<h2>${esc(s.title)}</h2><ul>${s.lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>`)
    .join("")
  const images = proofs
    .filter((p) => p.mime_type === "image/jpeg" || p.mime_type === "image/png")
    .map((p) => `<figure><img src="data:${p.mime_type};base64,${esc(p.content)}" alt="${esc(p.filename)}"><figcaption>${esc(p.filename)}</figcaption></figure>`)
    .join("")
  const pdfs = proofs.filter((p) => p.mime_type === "application/pdf").map((p) => p.filename)

  return `<!doctype html><html lang="es-AR"><meta charset="utf-8"><title>${esc(title)}</title>
<style>
@page{size:A4;margin:16mm}
body{font:14px system-ui,sans-serif;color:#18181b;max-width:700px;margin:24px auto;padding:0 16px;overflow-wrap:anywhere}
h1{font-size:22px}h2{font-size:16px;margin:24px 0 4px;break-after:avoid}ul{margin:0;padding-left:20px}
figure{margin:24px 0;break-inside:avoid}img{max-width:100%;max-height:230mm}
button{margin:24px 0;padding:8px 16px;font:inherit}
@media print{body{margin:0 auto}button{display:none}}
</style>
<h1>${esc(title)}</h1><p>${esc(store)}. Motivo: ${esc(REASONS[chargeback.reason as Reason])}.</p>
${body}${images}
${pdfs.length ? `<p><strong>Adjuntar aparte: ${pdfs.map(esc).join(", ")}</strong></p>` : ""}
<button onclick="print()">Imprimir o guardar PDF</button></html>`
}
