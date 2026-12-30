import { AdminOrder, DetailWidgetProps } from "@medusajs/framework/types"
import { Button, Heading, Text, toast, usePrompt } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { Link } from "react-router-dom"

type State = {
  review: { approved_at: string | null; approved_by: string | null; disputed_at: string | null; disputed_by: string | null } | null
  reasons: { title: string }[]
}

const day = (value: string) => new Date(value).toLocaleDateString("es-AR")

// Estado de la revisión y marca manual de pago desconocido (hasta que Mercado Pago avise solo).
const Review = ({ data }: DetailWidgetProps<AdminOrder>) => {
  const [state, setState] = useState<State>()
  const prompt = usePrompt()
  const url = `/admin/order-reviews/${data.id}`

  const load = () =>
    fetch(url, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then(setState)
      .catch(() => toast.error("No se pudo leer la revisión del pedido"))

  useEffect(() => {
    load()
  }, [data.id, data.fulfillment_status, data.status])

  if (!state) {
    return null
  }

  const { review, reasons } = state
  const disputed = !!review?.disputed_at

  const toggle = async () => {
    const confirmed = await prompt({
      title: disputed ? "Quitar la marca de pago desconocido" : "Marcar pago como desconocido",
      description: disputed
        ? "Este pedido deja de contar como contracargo."
        : "Usalo cuando el comprador desconoció el pago. Los próximos pedidos con su DNI, email o dirección van a pedir revisión.",
      confirmText: "Confirmar",
      cancelText: "Cancelar",
      variant: "confirmation",
    })
    if (!confirmed) return
    const res = await fetch(url, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: disputed ? "undispute" : "dispute" }),
    }).catch(() => null)
    if (!res?.ok) toast.error("No se pudo guardar")
    await load()
  }

  return (
    <div className="flex flex-col gap-y-2 px-6 py-4">
      <Heading level="h2">Riesgo</Heading>
      {!!reasons.length && (
        <Text size="small" className="text-ui-fg-error">
          Espera revisión: {reasons.map((r) => r.title).join(". ")}.{" "}
          <Link className="underline" to="/riesgo">Revisar pedido</Link>
        </Text>
      )}
      {review?.approved_at && <Text size="small">Despacho aprobado por {review.approved_by} el {day(review.approved_at)}.</Text>}
      {disputed && <Text size="small">Pago desconocido, marcado por {review!.disputed_by} el {day(review!.disputed_at!)}.</Text>}
      {!reasons.length && !review?.approved_at && !disputed && <Text size="small">Sin señales.</Text>}
      <Button size="small" variant="secondary" onClick={toggle}>
        {disputed ? "Quitar marca" : "Marcar como desconocido"}
      </Button>
    </div>
  )
}

export default Review
