import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Badge, Button, Checkbox, Container, Heading, Input, Label, Text, toast, usePrompt } from "@medusajs/ui"
import { FormEvent, useEffect, useState } from "react"
import { CampaignState, campaignState } from "../../../lib/campaigns"

type Campaign = {
  id?: string
  title: string
  text?: string | null
  image?: string | null
  link?: string | null
  starts_at?: string | null
  ends_at?: string | null
  paused?: boolean
  show_countdown?: boolean
  price_list_id?: string | null
}

const STATES: Record<CampaignState, [string, "green" | "blue" | "grey" | "orange"]> = {
  live: ["Activa", "green"],
  scheduled: ["Programada", "blue"],
  paused: ["Pausada", "orange"],
  ended: ["Finalizada", "grey"],
}

const request = async (path: string, init?: RequestInit) => {
  const res = await fetch(path, {
    credentials: "include",
    headers: { "content-type": "application/json" },
    ...init,
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.message ?? "No se pudo completar la acción")
  return data
}

const day = (date: string) =>
  new Date(date).toLocaleString("es-AR", { dateStyle: "medium", timeStyle: "short" })

const dates = ({ starts_at, ends_at }: Campaign) => {
  if (starts_at && ends_at) return `${day(starts_at)} al ${day(ends_at)}`
  if (starts_at) return `Desde ${day(starts_at)}`
  return ends_at ? `Hasta ${day(ends_at)}` : "Sin fecha de fin"
}

// El campo datetime-local trabaja en la hora de quien usa el panel.
const toInput = (date?: string | null) => {
  if (!date) return ""
  const d = new Date(date)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
const fromInput = (value: string) => (value ? new Date(value).toISOString() : null)

// El servidor no acepta campos de más (id, created_at...).
const body = (c: Campaign) =>
  JSON.stringify({
    title: c.title,
    text: c.text || null,
    image: c.image || null,
    link: c.price_list_id ? null : c.link || null,
    starts_at: c.starts_at || null,
    ends_at: c.ends_at || null,
    paused: !!c.paused,
    show_countdown: c.show_countdown ?? true,
    price_list_id: c.price_list_id || null,
  })

const CampaignsPage = () => {
  const [campaigns, setCampaigns] = useState<Campaign[]>()
  const [lists, setLists] = useState<{ id: string; title: string }[]>([])
  const [editing, setEditing] = useState<Campaign>()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState("")
  const prompt = usePrompt()

  const load = () =>
    Promise.all([
      request("/admin/store-campaigns"),
      request("/admin/price-lists?limit=100&fields=id,title"),
    ])
      .then(([a, b]) => {
        setCampaigns(a.campaigns)
        setLists(b.price_lists)
      })
      .catch(() => setFailed("No se pudieron cargar las campañas."))

  useEffect(() => {
    load()
  }, [])

  const run = async (task: () => Promise<unknown>, done: string) => {
    setBusy(true)
    try {
      await task()
      toast.success(done)
      setEditing(undefined)
      await load()
    } catch (error) {
      toast.error((error as Error).message)
    }
    setBusy(false)
  }

  const save = (c: Campaign, done: string) =>
    run(
      () => request(`/admin/store-campaigns${c.id ? `/${c.id}` : ""}`, { method: "POST", body: body(c) }),
      done
    )

  const remove = async (c: Campaign) => {
    const confirmed = await prompt({
      title: `Eliminar "${c.title}"`,
      description: c.price_list_id
        ? "La campaña se borra y su lista de precios queda en borrador, sin aplicar descuentos."
        : "La campaña se borra de la portada.",
      confirmText: "Eliminar campaña",
      cancelText: "Cancelar",
    })
    if (confirmed) {
      await run(() => request(`/admin/store-campaigns/${c.id}`, { method: "DELETE" }), "Campaña eliminada")
    }
  }

  const upload = async (file?: File) => {
    if (!file) return
    setBusy(true)
    const form = new FormData()
    form.append("files", file)
    const res = await fetch("/admin/uploads", { method: "POST", credentials: "include", body: form }).catch(() => null)
    if (res?.ok) {
      const { files } = await res.json()
      setEditing((c) => c && { ...c, image: files[0].url })
    } else toast.error("No se pudo subir la foto")
    setBusy(false)
  }

  const set = (patch: Partial<Campaign>) => setEditing((c) => c && { ...c, ...patch })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    save(editing!, "Campaña guardada. La tienda la muestra en un minuto.")
  }

  const field = (label: string, key: "title" | "text" | "link", hint?: string) => (
    <div className="flex flex-col gap-1">
      <Label htmlFor={key}>{label}</Label>
      <Input
        id={key}
        value={editing?.[key] ?? ""}
        onChange={(e) => set({ [key]: e.target.value })}
        required={key === "title"}
        maxLength={key === "title" ? 100 : 200}
      />
      {hint && <Text size="small" className="text-ui-fg-subtle">{hint}</Text>}
    </div>
  )

  const date = (label: string, key: "starts_at" | "ends_at", hint: string) => (
    <div className="flex flex-col gap-1">
      <Label htmlFor={key}>{label}</Label>
      <Input
        id={key}
        type="datetime-local"
        value={toInput(editing?.[key])}
        onChange={(e) => set({ [key]: fromInput(e.target.value) })}
      />
      <Text size="small" className="text-ui-fg-subtle">{hint}</Text>
    </div>
  )

  if (editing) {
    return (
      <Container className="p-0 divide-y">
        <Heading className="px-6 py-4">{editing.id ? editing.title || "Editar campaña" : "Nueva campaña"}</Heading>
        <form onSubmit={submit} className="divide-y">
          <div className="grid gap-4 px-6 py-4 md:grid-cols-2">
            {date("Empieza", "starts_at", "Vacío: ya mismo.")}
            {date("Termina", "ends_at", "Vacío: queda hasta que la pauses.")}
            <div className="flex items-center gap-2">
              <Checkbox
                id="show_countdown"
                checked={editing.show_countdown ?? true}
                onCheckedChange={(v) => set({ show_countdown: v === true })}
              />
              <Label htmlFor="show_countdown">Mostrar el tiempo que falta</Label>
            </div>
          </div>
          <div className="grid gap-4 px-6 py-4 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="image">Foto de portada</Label>
              {editing.image && <img src={editing.image} alt="" className="h-32 w-full rounded-md object-cover" />}
              <input id="image" type="file" accept="image/*" onChange={(e) => upload(e.target.files?.[0])} />
              {editing.image ? (
                <Button type="button" variant="secondary" size="small" className="self-start" onClick={() => set({ image: null })}>
                  Quitar foto
                </Button>
              ) : (
                <Text size="small" className="text-ui-fg-subtle">Sin foto se usa un fondo de color.</Text>
              )}
            </div>
            <div className="flex flex-col gap-4">
              {field("Título", "title")}
              {field("Texto", "text")}
            </div>
          </div>
          <div className="grid gap-4 px-6 py-4 md:grid-cols-2">
            <div className="flex flex-col gap-1">
              <Label htmlFor="price_list">Lista de precios</Label>
              <select
                id="price_list"
                className="bg-ui-bg-field border-ui-border-base h-8 rounded-md border px-2 txt-small"
                value={editing.price_list_id ?? ""}
                onChange={(e) => set({ price_list_id: e.target.value || null })}
              >
                <option value="">Sin descuento</option>
                {lists.map((l) => (
                  <option key={l.id} value={l.id}>{l.title}</option>
                ))}
              </select>
              <Text size="small" className="text-ui-fg-subtle">
                Toma las fechas de la campaña. Se arma en Listas de Precios.
              </Text>
            </div>
            {!editing.price_list_id &&
              field("Enlace del botón", "link", "Ej: /offers o /categories/buzos. Vacío: todos los productos.")}
          </div>
          <div className="flex flex-wrap justify-end gap-2 px-6 py-4">
            <Button type="button" variant="secondary" onClick={() => setEditing(undefined)}>Cancelar</Button>
            <Button type="submit" isLoading={busy}>Guardar campaña</Button>
          </div>
        </form>
      </Container>
    )
  }

  return (
    <Container className="p-0 divide-y">
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
        <div>
          <Heading>Campañas de portada</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            Las activas rotan en la portada. Entran y salen solas según las fechas.
          </Text>
        </div>
        <Button onClick={() => setEditing({ title: "", show_countdown: true })}>Crear campaña</Button>
      </div>
      {failed && <Text className="px-6 py-4">{failed}</Text>}
      {campaigns?.length === 0 && (
        <Text className="px-6 py-4">
          No hay campañas. La portada muestra la de Configuraciones, Tienda online.
        </Text>
      )}
      {campaigns?.map((c) => {
        const state = campaignState(c)
        const [label, color] = STATES[state]
        return (
          <div key={c.id} className="flex flex-wrap items-center gap-3 px-6 py-3">
            <div className="h-12 w-20 shrink-0 overflow-hidden rounded-md bg-ui-bg-component">
              {c.image && <img src={c.image} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="min-w-[200px] flex-1">
              <Text weight="plus">{c.title}</Text>
              <Text size="small" className="text-ui-fg-subtle">{dates(c)}</Text>
            </div>
            <Badge color={color}>{label}</Badge>
            {state !== "ended" && (
              <Button
                size="small"
                variant="secondary"
                disabled={busy}
                onClick={() => save({ ...c, paused: !c.paused }, c.paused ? "Campaña reanudada" : "Campaña pausada")}
              >
                {c.paused ? "Reanudar" : "Pausar"}
              </Button>
            )}
            <Button size="small" variant="secondary" onClick={() => setEditing(c)}>Editar</Button>
            <Button
              size="small"
              variant="secondary"
              onClick={() =>
                setEditing({ ...c, id: undefined, starts_at: null, ends_at: null, price_list_id: null, paused: false })
              }
            >
              Duplicar
            </Button>
            <Button size="small" variant="transparent" disabled={busy} onClick={() => remove(c)}>Eliminar</Button>
          </div>
        )
      })}
    </Container>
  )
}

export const config = defineRouteConfig({ label: "Campañas de portada" })

export default CampaignsPage
