import { AdminOrder, DetailWidgetProps } from "@medusajs/framework/types"
import { Button, Heading, Label, Text, toast } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { Kind, KINDS, MAX_PROOF_MB, Method, METHODS } from "../../../lib/delivery-proof"

type State = {
  methods: Method[]
  required: Record<Method, Kind[]>
  proofs: { id: string; kind: Kind; filename: string }[]
}

const toBase64 = (file: File) =>
  new Promise<string>((done, fail) => {
    const reader = new FileReader()
    reader.onload = () => done(String(reader.result).split(",")[1] ?? "")
    reader.onerror = fail
    reader.readAsDataURL(file)
  })

const DeliveryProofs = ({ data }: DetailWidgetProps<AdminOrder>) => {
  const [state, setState] = useState<State>()
  const [saving, setSaving] = useState("")
  const url = `/admin/orders/${data.id}/delivery-proofs`

  const load = () =>
    fetch(url, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then(setState)
      .catch(() => toast.error("No se pudieron leer los comprobantes"))

  useEffect(() => {
    load()
  }, [data.id, data.fulfillment_status])

  if (!state?.methods.length) {
    return null
  }

  const upload = async (kind: Kind, file?: File) => {
    if (!file) return
    if (file.size > MAX_PROOF_MB * 1024 * 1024) {
      toast.error(`El archivo pesa más de ${MAX_PROOF_MB} MB`)
      return
    }
    setSaving(kind)
    const res = await fetch(url, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind, filename: file.name, content: await toBase64(file) }),
    }).catch(() => null)
    if (res?.ok) {
      toast.success("Archivo guardado")
      await load()
    } else {
      const error = await res?.json().catch(() => null)
      toast.error(error?.message ?? "No se pudo guardar el archivo")
    }
    setSaving("")
  }

  const kinds = [...new Set(state.methods.flatMap((m) => state.required[m]))]

  return (
    <div className="flex flex-col gap-y-3 px-6 py-4">
      <Heading level="h2">Entrega</Heading>
      <Text size="small">
        {state.methods.map((m) => METHODS[m]).join(", ")}. Estos archivos hacen falta para marcarlo entregado.
      </Text>
      {kinds.map((kind) => {
        const files = state.proofs.filter((p) => p.kind === kind)
        return (
          <div key={kind} className="flex flex-col gap-y-1">
            <Label htmlFor={`proof-${kind}`} size="small">
              {KINDS[kind]}: {files.length ? "cargado" : "falta"}
            </Label>
            {files.map((p) => (
              <a key={p.id} className="txt-small text-ui-fg-interactive break-all hover:underline" href={`${url}/${p.id}`} target="_blank" rel="noreferrer">
                {p.filename}
              </a>
            ))}
            <input
              id={`proof-${kind}`}
              type="file"
              accept="application/pdf,image/jpeg,image/png"
              className="txt-small"
              disabled={!!saving}
              onChange={(e) => {
                upload(kind, e.target.files?.[0])
                e.target.value = ""
              }}
            />
          </div>
        )
      })}
      <Button size="small" variant="secondary" asChild>
        <a href={`/admin/orders/${data.id}/receipt`} target="_blank" rel="noreferrer">
          Imprimir recibo
        </a>
      </Button>
    </div>
  )
}

export default DeliveryProofs
