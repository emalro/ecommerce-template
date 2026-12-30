export const escapeHtml = (value: unknown) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) => `&#${c.charCodeAt(0)};`
  )

const money = (amount: number, currency: string) =>
  new Intl.NumberFormat("es-AR", { style: "currency", currency }).format(amount)

export type OrderEmail = {
  storeName: string
  displayId: number | string
  currency: string
  total: number
  items: { title: string; variant?: string | null; quantity: number }[]
  /** Se paga en efectivo al retirar. */
  cash?: boolean
  /** Solo para pedidos por transferencia. */
  transfer?: { alias?: string; cbu?: string; holder?: string }
  contactEmail?: string
}

export function orderEmail(order: OrderEmail) {
  const items = order.items
    .map(
      (i) =>
        `<li>${i.quantity} x ${escapeHtml(i.title)}${i.variant ? ` (${escapeHtml(i.variant)})` : ""}</li>`
    )
    .join("")
  const rows = [
    ["Alias", order.transfer?.alias],
    ["CBU/CVU", order.transfer?.cbu],
    ["Titular", order.transfer?.holder],
  ]
    .filter(([, value]) => value)
    .map(([label, value]) => `<p>${label}: <strong>${escapeHtml(value)}</strong></p>`)
    .join("")
  const proof = order.contactEmail
    ? `<p>Después mandá el comprobante a <a href="mailto:${escapeHtml(order.contactEmail)}">${escapeHtml(order.contactEmail)}</a>.</p>`
    : ""
  const transfer = order.transfer
    ? `<p>Para completar la compra, transferí el total e indicá el pedido #${escapeHtml(order.displayId)}.</p>${rows}${proof}`
    : ""

  return {
    subject: `${order.storeName}: recibimos tu pedido #${order.displayId}`,
    html: `<p>¡Gracias por tu compra!</p><p>Pedido #${escapeHtml(order.displayId)}</p><ul>${items}</ul><p>Total: <strong>${money(order.total, order.currency)}</strong></p>${transfer}${order.cash ? "<p>Pagás en efectivo cuando retirás el pedido.</p>" : ""}`,
  }
}

// Al comprador no se le repite nada de lo que escribió: el formulario es público
// y podría usarse para mandar texto ajeno a cualquier dirección.
export const withdrawalReceipt = (storeName: string, code: string) => ({
  subject: `${storeName}: solicitud de arrepentimiento ${code}`,
  html: `<p>Recibimos tu solicitud de arrepentimiento.</p><p>Tu código es <strong>${escapeHtml(code)}</strong>.</p>`,
})

export const withdrawalNotice = (request: {
  code: string
  name: string
  email: string
  order_number: string
  message?: string | null
}) => ({
  subject: `Arrepentimiento ${request.code}: respondé dentro de las 24 horas`,
  html: [
    ["Código", request.code],
    ["Pedido", request.order_number],
    ["Nombre", request.name],
    ["Email", request.email],
    ["Comentario", request.message],
  ]
    .map(([label, value]) => `<p>${label}: ${escapeHtml(value)}</p>`)
    .join(""),
})

export const transferEmail = (storeName: string, displayId: number | string, link: string) => ({
  subject: `${storeName}: vincular el pedido #${displayId} a tu cuenta`,
  html: `<p>Alguien pidió vincular el pedido #${escapeHtml(displayId)} a una cuenta con este email.</p><p><a href="${escapeHtml(link)}">Revisar la solicitud</a></p><p>Aceptala solo si fuiste vos. Si no, ignorá este correo.</p>`,
})

export const shippedEmail = (
  storeName: string,
  displayId: number | string,
  labels: { tracking_number?: string | null; tracking_url?: string | null }[]
) => {
  const tracking = labels
    .filter((l) => l.tracking_number)
    .map((l) => {
      const number = escapeHtml(l.tracking_number)
      // el panel guarda "#" cuando no hay URL; solo se enlaza http(s)
      return /^https?:\/\//.test(l.tracking_url ?? "")
        ? `<p>Seguimiento: <a href="${escapeHtml(l.tracking_url)}">${number}</a></p>`
        : `<p>Seguimiento: <strong>${number}</strong></p>`
    })
    .join("")

  return {
    subject: `${storeName}: tu pedido #${displayId} está en camino`,
    html: `<p>Despachamos tu pedido #${escapeHtml(displayId)}.</p>${tracking}`,
  }
}

export const passwordResetEmail = (storeName: string, link: string) => ({
  subject: `${storeName}: cambiar tu contraseña`,
  html: `<p>Pediste cambiar tu contraseña.</p><p><a href="${escapeHtml(link)}">Elegir una contraseña nueva</a></p><p>El enlace vence en poco tiempo. Si no fuiste vos, ignorá este correo.</p>`,
})

export function abandonedCartEmail(cart: {
  storeName: string
  currency: string
  total: number
  link: string
  contactEmail?: string
  items: { title: string; variant?: string | null; quantity: number; total: number }[]
}) {
  const items = cart.items
    .map(
      (i) =>
        `<li>${i.quantity} x ${escapeHtml(i.title)}${i.variant ? ` (${escapeHtml(i.variant)})` : ""}: ${money(i.total, cart.currency)}</li>`
    )
    .join("")
  const optOut = cart.contactEmail
    ? `<p>Si no querés recibir estos recordatorios, escribinos a <a href="mailto:${escapeHtml(cart.contactEmail)}">${escapeHtml(cart.contactEmail)}</a>.</p>`
    : ""

  return {
    subject: `${cart.storeName}: te quedaron productos en el carrito`,
    html: `<p>Dejaste esto en tu carrito. Si todavía lo querés, podés terminar la compra cuando quieras.</p><ul>${items}</ul><p>Total sin envío: <strong>${money(cart.total, cart.currency)}</strong></p><p><a href="${escapeHtml(cart.link)}">Volver a mi carrito</a></p><p>Precios y stock pueden cambiar hasta que confirmes la compra.</p>${optOut}`,
  }
}
