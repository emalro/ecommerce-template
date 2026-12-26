import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { AdminOrder, DetailWidgetProps } from "@medusajs/framework/types"
import { Button, Container, Heading, Input, Label, Text, toast } from "@medusajs/ui"
import { useState } from "react"

// Comprobantes emitidos fuera del sistema (web de ARCA o contador). Siempre con número:
// no existe la opción de dejar una venta sin factura.
const FORMAT = /^[ABC] \d{4,5}-\d{8}$/

const ExternalInvoiceWidget = ({ data }: DetailWidgetProps<AdminOrder>) => {
  const [saved, setSaved] = useState(String(data.metadata?.external_invoice ?? ""))
  const [value, setValue] = useState(saved)
  const [saving, setSaving] = useState(false)
  const invoice = value.trim().toUpperCase()

  const save = async () => {
    setSaving(true)
    const res = await fetch(`/admin/orders/${data.id}`, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ metadata: { external_invoice: invoice } }),
    }).catch(() => null)
    setSaving(false)
    if (!res?.ok) {
      toast.error("No se pudo guardar el comprobante")
      return
    }
    setSaved(invoice)
    setValue(invoice)
    toast.success("Comprobante guardado")
  }

  return (
    <Container className="flex flex-col gap-y-3 px-6 py-4">
      <Heading level="h2">Facturación</Heading>
      <Text size="small">
        {saved ? `Facturada aparte: ${saved}` : "Sin comprobante registrado"}
      </Text>
      <Label htmlFor="external-invoice" size="small">
        Comprobante emitido por fuera (ej: C 0001-00000123)
      </Label>
      <Input id="external-invoice" value={value} onChange={(e) => setValue(e.target.value)} />
      <Button
        size="small"
        variant="secondary"
        onClick={save}
        isLoading={saving}
        disabled={!FORMAT.test(invoice) || invoice === saved}
      >
        Marcar como facturada aparte
      </Button>
    </Container>
  )
}

export const config = defineWidgetConfig({ zone: "order.details.side.after" })

export default ExternalInvoiceWidget
