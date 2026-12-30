export type Receipt = {
  store: { name: string; logo?: string; legalName?: string; cuit?: string; email?: string }
  operation?: string
  order: string
  buyer: string
  method: string
  products: string[]
}

const esc = (value: string) =>
  value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

const line = (label: string, width = "45%") => `<div class="line" style="flex-basis:${width}">${label}</div>`
const data = (label: string, value: string) => `<div class="data"><small>${label}</small>${value}</div>`

/** Recibo de entrega para imprimir y firmar. Entra en una hoja A4. */
export function receiptHtml({ store, operation, order, buyer, method, products }: Receipt) {
  const fiscal = [store.legalName, store.cuit && `CUIT ${store.cuit}`, store.email]
    .filter((v): v is string => !!v)
    .map(esc)
    .join("<br>")
  const brand = store.logo && /^https?:\/\//.test(store.logo)
    ? `<img src="${esc(store.logo)}" alt="${esc(store.name)}">`
    : `<strong>${esc(store.name)}</strong>`

  return `<!doctype html><html lang="es-AR"><meta charset="utf-8"><title>Recibo de entrega, pedido ${esc(order)}</title>
<style>
@page{size:A4;margin:16mm}
body{font:14px system-ui,sans-serif;color:#18181b;max-width:700px;margin:24px auto;padding:0 16px}
header{display:flex;justify-content:space-between;align-items:center;gap:16px}
header img{max-height:64px;max-width:260px}header strong{font-size:28px}
header div{text-align:right;font-size:12px;color:#52525b}
h1{font-size:22px}h2{font-size:16px;margin:28px 0 0}
.grid{display:flex;flex-wrap:wrap;gap:14px}.data{flex:1 1 45%;font-weight:600}
small{display:block;font-weight:400;color:#52525b}
.line{flex-grow:1;border-bottom:1px solid #71717a;min-height:40px;display:flex;align-items:flex-end;padding-bottom:4px;color:#52525b}
button{margin:24px 0;padding:8px 16px;font:inherit}
@media print{body{margin:0 auto}button{display:none}}
</style>
<header>${brand}<div>${fiscal}</div></header>
<h1>Recibo de entrega de producto</h1>
<div class="grid">${operation ? data("Operación de Mercado Pago", esc(operation)) : ""}${data("Pedido", esc(order))}${data("Comprador", esc(buyer))}${data("Entrega", esc(method))}
<div class="data" style="flex-basis:100%"><small>Productos</small>${products.map(esc).join("<br>")}</div></div>
<h2>Datos de quien recibe</h2><small>Completar en mayúscula.</small>
<div class="grid">${line("Nombre completo", "100%")}${line("DNI")}${line("Teléfono")}${line("Dirección de entrega, si corresponde", "100%")}${line("Lugar y fecha", "100%")}</div>
<div class="grid" style="margin-top:48px">${line("Firma")}${line("Aclaración")}</div>
<p><strong>Antes de entregar, compará los datos y la firma con el DNI original.</strong></p>
<button onclick="print()">Imprimir</button></html>`
}
