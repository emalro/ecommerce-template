import { defineRouteConfig } from "@medusajs/admin-sdk"
import { CreditCard } from "@medusajs/icons"
import { Button, Container, Heading, Input, Label, StatusBadge, Text, toast, usePrompt } from "@medusajs/ui"
import { FormEvent, useEffect, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { daysLeft, Reason, REASONS, Result, RESULTS } from "../../../lib/chargeback"
import type { Section } from "../../../lib/chargeback"

type Case = {
  id: string
  case_number: string
  reason: Reason
  amount: number
  due_at: string
  result: Result
  display_id: number
}
type File = { chargeback: { id: string }; order: { id: string }; sections: Section[]; proofs: { id: string; filename: string }[]; bytes: number }

// Un campo vacío no se marca en rojo hasta que la persona lo toca.
const UNTOUCHED =
  "[&:invalid:not(:user-invalid)]:!shadow-borders-base [&:invalid:not(:user-invalid):focus-visible]:!shadow-borders-interactive-with-active"

const money = (n: number) => new Intl.NumberFormat("es-AR", { style: "currency", currency: "ars" }).format(n)
const day = (d: string) => new Date(d).toLocaleDateString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" })
const select = "bg-ui-bg-field shadow-borders-base txt-compact-small h-8 rounded-md px-2"

const deadline = (c: Case) => {
  const left = daysLeft(c.due_at)
  if (left < 0) return `Venció el ${day(c.due_at)}`
  return `Responder antes del ${day(c.due_at)} (${left === 0 ? "vence hoy" : left === 1 ? "queda 1 día" : `quedan ${left} días`})`
}

const post = (url: string, body: unknown) =>
  fetch(url, {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => null)

const fail = async (res: Response | null) =>
  toast.error((await res?.json().catch(() => null))?.message ?? "No se pudo guardar")

const ChargebacksPage = () => {
  const [params] = useSearchParams()
  const [cases, setCases] = useState<Case[]>()
  const [file, setFile] = useState<File>()
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ display_id: params.get("order") ?? "", case_number: "", reason: "not_received", amount: "", due_on: "" })
  const prompt = usePrompt()

  const load = () =>
    fetch("/admin/chargebacks", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => setCases(data.chargebacks))
      .catch(() => setFailed(true))

  useEffect(() => {
    load()
  }, [])

  const open = (id: string) =>
    fetch(`/admin/chargebacks/${id}`, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then(setFile)
      .catch(() => toast.error("No se pudo armar el expediente"))

  const create = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    const res = await post("/admin/chargebacks", { ...form, display_id: Number(form.display_id), amount: Number(form.amount) })
    if (res?.ok) {
      const { id } = await res.json()
      toast.success("Caso cargado")
      setForm({ display_id: "", case_number: "", reason: "not_received", amount: "", due_on: "" })
      await load()
      await open(id)
    } else await fail(res)
    setSaving(false)
  }

  const setResult = async (c: Case, result: Result) => {
    const confirmed = await prompt({
      title: `Caso ${c.case_number}: ${RESULTS[result]}`,
      description:
        result === "discarded"
          ? "Deja de contar como contracargo de este comprador."
          : "Se actualiza el estado del caso. Podés cambiarlo después.",
      confirmText: "Cambiar estado",
      cancelText: "Cancelar",
      variant: "confirmation",
    })
    if (!confirmed) return
    const res = await post(`/admin/chargebacks/${c.id}`, { result })
    if (res?.ok) await load()
    else await fail(res)
  }

  const current = cases?.find((c) => c.id === file?.chargeback.id)
  const field = (key: keyof typeof form, label: string, props: React.ComponentProps<typeof Input>) => (
    <div className="flex flex-col gap-1">
      <Label htmlFor={key} size="small" weight="plus">{label}</Label>
      <Input id={key} required value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={UNTOUCHED} {...props} />
    </div>
  )

  return (
    <div className="flex flex-col gap-3">
      <Container className="p-0">
        <div className="px-6 py-4">
          <Heading level="h1">Contracargos</Heading>
          <Text size="small" className="text-ui-fg-subtle">Junta la evidencia de cada venta reclamada para responder a tiempo.</Text>
        </div>
        {failed && <Text className="border-t px-6 py-4">No se pudieron cargar los casos.</Text>}
        {cases?.length === 0 && <Text className="border-t px-6 py-4">No hay casos. Cargá uno abajo cuando llegue el aviso.</Text>}
        {!!cases?.length && (
          <ul className="divide-y border-t">
            {cases.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-3">
                <div className="min-w-0 flex-1 basis-60 break-words">
                  <Text size="small" weight="plus">Pedido #{c.display_id}, {money(c.amount)}. Caso {c.case_number}</Text>
                  <Text size="small" className="text-ui-fg-subtle">
                    {REASONS[c.reason]}. {c.result === "open" ? deadline(c) : ""}
                  </Text>
                </div>
                <StatusBadge color={c.result === "won" ? "green" : c.result === "lost" ? "red" : c.result === "open" ? "orange" : "grey"}>
                  {RESULTS[c.result]}
                </StatusBadge>
                <Button size="small" variant="secondary" aria-pressed={current?.id === c.id} onClick={() => open(c.id)}>
                  Ver expediente
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Container>

      {file && current && (
        <Container className="divide-y p-0">
          <Heading level="h2" className="px-6 py-4">Expediente del pedido #{current.display_id}</Heading>
          {file.sections.map((s) => (
            <div key={s.key} className="break-words px-6 py-3">
              <div className="flex items-center justify-between gap-3">
                <Text size="small" weight="plus">{s.title}</Text>
                <StatusBadge color={s.ok ? "green" : "orange"}>{s.ok ? "Completo" : "Revisar"}</StatusBadge>
              </div>
              {s.lines.map((line, i) => <Text key={i} size="small" className="text-ui-fg-subtle">{line}</Text>)}
            </div>
          ))}
          {!!file.proofs.length && (
            <div className="px-6 py-3">
              <Text size="small" weight="plus">Archivos, {(file.bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB de 10 que admite Mercado Pago</Text>
              {file.proofs.map((p) => (
                <a key={p.id} className="txt-small text-ui-fg-interactive block break-all hover:underline" href={`/admin/orders/${file.order.id}/delivery-proofs/${p.id}`} target="_blank" rel="noreferrer">
                  {p.filename}
                </a>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2 px-6 py-4">
            <Button size="small" asChild>
              <a href={`/admin/chargebacks/${current.id}/report`} target="_blank" rel="noreferrer">Ver informe</a>
            </Button>
            <Button size="small" variant="secondary" asChild>
              <Link to={`/orders/${file.order.id}`}>Ver pedido</Link>
            </Button>
            <Label htmlFor="result" size="small">Estado</Label>
            <select id="result" className={select} value={current.result} onChange={(e) => setResult(current, e.target.value as Result)}>
              {Object.entries(RESULTS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
        </Container>
      )}

      <Container className="p-0">
        <form onSubmit={create} className="flex flex-col gap-3 px-6 py-4">
          <Heading level="h2">Cargar un caso</Heading>
          <Text size="small" className="text-ui-fg-subtle">Copiá los datos del aviso de Mercado Pago.</Text>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {field("display_id", "Número de pedido", { type: "number", min: 1 })}
            {field("case_number", "Número de caso", { maxLength: 60 })}
            <div className="flex flex-col gap-1">
              <Label htmlFor="reason" size="small" weight="plus">Motivo</Label>
              <select id="reason" className={select} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })}>
                {Object.entries(REASONS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            {field("amount", "Monto reclamado", { type: "number", min: 0.01, step: 0.01 })}
            {field("due_on", "Fecha límite para responder", { type: "date" })}
          </div>
          <div><Button size="small" type="submit" isLoading={saving}>Cargar caso</Button></div>
        </form>
      </Container>
    </div>
  )
}

export const config = defineRouteConfig({ label: "Contracargos", icon: CreditCard, nested: "/orders", rank: 4 })

export default ChargebacksPage
