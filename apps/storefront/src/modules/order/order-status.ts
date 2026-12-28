type Order = { status?: string; fulfillment_status?: string; payment_status?: string }

const green = "bg-[#0a6b39] text-[#ffffff]"
const blue = "bg-[#1d4ed8] text-[#ffffff]"
const violet = "bg-[#6d28d9] text-[#ffffff]"
const amber = "bg-[#fcd34d] text-[#111827]"
const red = "bg-[#b91c1c] text-[#ffffff]"
const gray = "bg-[#4b5563] text-[#ffffff]"

/** Un solo estado para el comprador, el más avanzado o el que requiere acción. */
export const orderStatus = ({ status, fulfillment_status = "", payment_status = "" }: Order) => {
  if (status === "canceled") return { label: "Cancelado", color: red }
  if (payment_status === "refunded") return { label: "Reintegrado", color: gray }
  if (fulfillment_status.endsWith("delivered")) {
    return { label: fulfillment_status === "delivered" ? "Entregado" : "Entregado en parte", color: green }
  }
  if (fulfillment_status.endsWith("shipped")) {
    return { label: fulfillment_status === "shipped" ? "Enviado" : "Enviado en parte", color: blue }
  }
  if (!["captured", "partially_refunded"].includes(payment_status)) {
    return { label: "Pago pendiente", color: amber }
  }
  return { label: fulfillment_status === "fulfilled" ? "Preparado" : "En preparación", color: violet }
}
