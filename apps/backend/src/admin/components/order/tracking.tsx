import { AdminOrder, DetailWidgetProps } from "@medusajs/framework/types"
import { Button, Heading, Input, Label, Text, toast } from "@medusajs/ui"
import { useEffect, useState } from "react"

type Shipment = {
  id: string
  canceled_at: string | null
  labels?: { tracking_number: string }[]
  shipping_option?: { service_zone?: { fulfillment_set?: { type?: string } } }
}

// El panel solo pide el número al marcar como enviado, y se puede entregar sin ese paso:
// acá se carga o corrige en cualquier momento.
const TrackingWidget = ({ data }: DetailWidgetProps<AdminOrder>) => {
  const [shipments, setShipments] = useState<Shipment[]>([])
  const [values, setValues] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState("")

  useEffect(() => {
    fetch(`/admin/orders/${data.id}?fields=id,*fulfillments,*fulfillments.labels,fulfillments.shipping_option.service_zone.fulfillment_set.type`, {
      credentials: "include",
    })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then(({ order }) =>
        setShipments(
          (order.fulfillments ?? []).filter(
            // Lo que se retira en el local no tiene seguimiento.
            (f: Shipment) => !f.canceled_at && f.shipping_option?.service_zone?.fulfillment_set?.type !== "pickup"
          )
        )
      )
      .catch(() => toast.error("No se pudo leer el seguimiento"))
  }, [data.id, data.fulfillment_status])

  if (!shipments.length) {
    return null
  }

  const save = async (id: string, tracking_number: string) => {
    setSaving(id)
    const res = await fetch(`/admin/orders/${data.id}/tracking`, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ fulfillment_id: id, tracking_number }),
    }).catch(() => null)
    if (!res?.ok) {
      setSaving("")
      toast.error("No se pudo guardar el número")
      return
    }
    // recarga para que la sección de envíos de Medusa muestre el número nuevo
    window.location.reload()
  }

  return (
    <div className="flex flex-col gap-y-3 px-6 py-4">
      <Heading level="h2">Seguimiento</Heading>
      <Text size="small">Si el pedido ya salió, al guardar se avisa al comprador por email.</Text>
      {shipments.map((shipment, i) => {
        const saved = shipment.labels?.[0]?.tracking_number ?? ""
        const value = values[shipment.id] ?? saved
        return (
          <div key={shipment.id} className="flex flex-col gap-y-2">
            <Label htmlFor={`tracking-${shipment.id}`} size="small">
              Número de seguimiento{shipments.length > 1 ? ` (envío ${i + 1})` : ""}
            </Label>
            <Input
              id={`tracking-${shipment.id}`}
              value={value}
              onChange={(e) => setValues({ ...values, [shipment.id]: e.target.value })}
            />
            <Button
              size="small"
              variant="secondary"
              isLoading={saving === shipment.id}
              disabled={!value.trim() || value.trim() === saved}
              onClick={() => save(shipment.id, value.trim())}
            >
              Guardar número
            </Button>
          </div>
        )
      })}
    </div>
  )
}

export default TrackingWidget
