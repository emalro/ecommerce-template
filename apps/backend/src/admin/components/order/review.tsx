import { AdminOrder, DetailWidgetProps } from "@medusajs/framework/types"
import { Button, Heading, Text, toast, usePrompt } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { Link } from "react-router-dom"

type State = {
  review: { approved_at: string | null; approved_by: string | null; disputed_at: string | null; disputed_by: string | null } | null
  reasons: { title: string }[]
}

const day = (value: string) => new Date(value).toLocaleDateString("es-AR")

// Estado de la revisión del pedido y acceso a cargar un contracargo.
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

  // Marcas cargadas antes de que existiera Contracargos.
  const unmark = async () => {
    const confirmed = await prompt({
      title: "Quitar la marca de pago desconocido",
      description: "Este pedido deja de contar como contracargo.",
      confirmText: "Quitar marca",
      cancelText: "Cancelar",
      variant: "confirmation",
    })
    if (!confirmed) return
    const res = await fetch(url, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "undispute" }),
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
      {disputed && (
        <Button size="small" variant="secondary" onClick={unmark}>
          Quitar marca
        </Button>
      )}
      <Button size="small" variant="secondary" asChild>
        <Link to={`/contracargos?order=${data.display_id}`}>Cargar contracargo</Link>
      </Button>
    </div>
  )
}

export default Review
