import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Photo } from "@medusajs/icons"
import { Badge, Button, Checkbox, Container, Heading, Input, Label, Text, toast, usePrompt } from "@medusajs/ui"
import { FormEvent, ReactNode, useEffect, useState } from "react"
import { CampaignState, campaignState, timeLeft } from "../../../lib/campaigns"
import ImageField, { Pending, uploadPhoto } from "./image-field"

type Campaign = {
  id?: string
  title: string
  text?: string | null
  button_text?: string | null
  image?: string | null
  image_mobile?: string | null
  category_id?: string | null
  product_count?: number | null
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
    button_text: c.button_text || null,
    image: c.image || null,
    image_mobile: c.image_mobile || null,
    category_id: c.category_id || null,
    link: c.price_list_id || c.category_id ? null : c.link || null,
    starts_at: c.starts_at || null,
    ends_at: c.ends_at || null,
    paused: !!c.paused,
    show_countdown: c.show_countdown ?? true,
    price_list_id: c.price_list_id || null,
  })

const CampaignsPage = () => {
  const [campaigns, setCampaigns] = useState<Campaign[]>()
  const [lists, setLists] = useState<{ id: string; title: string }[]>([])
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([])
  const [editing, setEditing] = useState<Campaign>()
  const [busy, setBusy] = useState(false)
  const [photos, setPhotos] = useState<{ desktop?: Pending; mobile?: Pending }>({})
  const [failed, setFailed] = useState("")
  const prompt = usePrompt()

  const load = () =>
    Promise.all([
      request("/admin/store-campaigns"),
      request("/admin/price-lists?limit=100&fields=id,title"),
      request("/admin/product-categories?limit=200&fields=id,name"),
    ])
      .then(([a, b, c]) => {
        setCategories(c.product_categories)
        setCampaigns(a.campaigns)
        setLists(b.price_lists)
      })
      .catch(() => setFailed("No se pudieron cargar las campañas."))

  useEffect(() => {
    load()
  }, [])

  // Cada vez que se abre o se cierra el formulario se descartan las fotos sin guardar.
  const open = (campaign?: Campaign) => {
    Object.values(photos).forEach((p) => p && URL.revokeObjectURL(p.url))
    setPhotos({})
    setEditing(campaign)
  }

  const setPhoto = (size: "desktop" | "mobile", photo?: Pending) =>
    setPhotos((all) => {
      const old = all[size]
      if (old && old.url !== photo?.url) URL.revokeObjectURL(old.url)
      return { ...all, [size]: photo }
    })

  const run = async (task: () => Promise<unknown>, done: string) => {
    setBusy(true)
    try {
      await task()
      toast.success(done)
      open(undefined)
      await load()
    } catch (error) {
      toast.error((error as Error).message)
    }
    setBusy(false)
  }

  const save = (c: Campaign, done: string) =>
    run(async () => {
      const next = { ...c }
      // Solo hay fotos pendientes con el formulario abierto. Cada una se anota al subirla: si algo falla, no se repite.
      for (const [size, key] of [["desktop", "image"], ["mobile", "image_mobile"]] as const) {
        const photo = photos[size]
        if (!photo) continue
        const url = await uploadPhoto(photo, size)
        next[key] = url
        set({ [key]: url })
        setPhoto(size)
      }
      await request(`/admin/store-campaigns${c.id ? `/${c.id}` : ""}`, { method: "POST", body: body(next) })
    }, done)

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

  const set = (patch: Partial<Campaign>) => setEditing((c) => c && { ...c, ...patch })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    save({ ...editing!, paused: false }, "Campaña guardada. La tienda la muestra en un minuto.")
  }

  const field = (label: string, key: "title" | "text" | "link" | "button_text", hint?: string) => (
    <div className="flex flex-col gap-1">
      <Label htmlFor={key}>{label}</Label>
      <Input
        id={key}
        value={editing?.[key] ?? ""}
        onChange={(e) => set({ [key]: e.target.value })}
        required={key === "title"}
        maxLength={key === "title" ? 100 : key === "button_text" ? 30 : 200}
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
    const scheduled = !!editing.starts_at && Date.parse(editing.starts_at) > Date.now()
    const published = !!editing.id && !editing.paused
    const content = {
      title: editing.title,
      text: editing.text,
      button: editing.button_text,
      countdown: (editing.show_countdown ?? true) && editing.ends_at ? `Termina el ${day(editing.ends_at)}` : undefined,
    }
    const section = (title: string, children: ReactNode) => (
      <div className="flex flex-col gap-4 px-6 py-4">
        <Heading level="h2">{title}</Heading>
        {children}
      </div>
    )
    const select = (label: string, key: "price_list_id" | "category_id", none: string, options: [string, string][], hint: string) => (
      <div className="flex flex-col gap-1">
        <Label htmlFor={key}>{label}</Label>
        <select
          id={key}
          className="bg-ui-bg-field border-ui-border-base h-8 rounded-md border px-2 txt-small"
          value={editing[key] ?? ""}
          onChange={(e) => set({ [key]: e.target.value || null })}
        >
          <option value="">{none}</option>
          {options.map(([value, name]) => (
            <option key={value} value={value}>{name}</option>
          ))}
        </select>
        <Text size="small" className="text-ui-fg-subtle">{hint}</Text>
      </div>
    )

    return (
      <Container className="p-0 divide-y">
        <Heading className="px-6 py-4">{editing.id ? editing.title || "Editar campaña" : "Nueva campaña"}</Heading>
        <form onSubmit={submit} className="divide-y">
          {section("Cuándo", <>
            <div className="grid gap-4 md:grid-cols-2">
              {date("Empieza", "starts_at", "Vacío: ya mismo.")}
              {date("Termina", "ends_at", "Vacío: queda hasta que la pauses.")}
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="show_countdown"
                checked={editing.show_countdown ?? true}
                onCheckedChange={(v) => set({ show_countdown: v === true })}
              />
              <Label htmlFor="show_countdown">Mostrar el tiempo que falta</Label>
            </div>
          </>)}
          {section("Portada", <>
            <div className="grid gap-4 md:grid-cols-2">
              {field("Título", "title")}
              {field("Texto", "text")}
              {field("Texto del botón", "button_text", "Vacío: el de Ajustes, Apariencia y ventas.")}
            </div>
            <ImageField
              size="desktop"
              label="Escritorio"
              content={content}
              photo={photos.desktop}
              value={editing.image}
              empty="Sin foto se usa un fondo de color. También podés arrastrar una foto al cuadro."
              onPhoto={(photo) => setPhoto("desktop", photo)}
              onRemove={() => set({ image: null })}
            />
            <ImageField
              size="mobile"
              label="Celular (foto propia opcional)"
              content={content}
              photo={photos.mobile}
              value={editing.image_mobile}
              fallback={{ photo: photos.desktop, value: editing.image }}
              empty="Sin foto propia, usa la de escritorio recortada a los costados."
              onPhoto={(photo) => setPhoto("mobile", photo)}
              onRemove={() => set({ image_mobile: null })}
            />
          </>)}
          {section("Productos y precios", <div className="grid gap-4 md:grid-cols-2">
            {select("Lista de precios", "price_list_id", "Sin descuento", lists.map((l) => [l.id, l.title]),
              "Toma las fechas de la campaña. Se arma en Listas de Precios.")}
            {select("Categoría destacada", "category_id", editing.price_list_id ? "Todas las de la lista" : "Ninguna",
              categories.map((c) => [c.id, c.name]),
              "La página de la campaña muestra solo esta categoría.")}
            {!editing.price_list_id && !editing.category_id &&
              field("Enlace del botón", "link", "Ej: /offers o /categories/buzos. Vacío: todos los productos.")}
          </div>)}
          <div className="flex flex-wrap justify-end gap-2 px-6 py-4">
            <Button type="button" variant="transparent" onClick={() => open(undefined)}>Cancelar</Button>
            <Button
              type="button"
              variant="secondary"
              disabled={busy || !editing.title.trim()}
              onClick={() => save({ ...editing, paused: true }, "Guardada sin publicar. No se ve en la tienda.")}
            >
              {published ? "Guardar y pausar" : "Guardar borrador"}
            </Button>
            <Button type="submit" isLoading={busy}>
              {published ? "Guardar cambios" : scheduled ? "Programar campaña" : "Publicar campaña"}
            </Button>
          </div>
        </form>
      </Container>
    )
  }

  return (
    <Container className="p-0 divide-y">
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
        <div>
          <Heading>Campañas</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            Las activas rotan en la portada. Entran y salen solas según las fechas.
          </Text>
        </div>
        <Button onClick={() => open({ title: "", show_countdown: true })}>Crear campaña</Button>
      </div>
      {failed && <Text className="px-6 py-4">{failed}</Text>}
      {campaigns?.length === 0 && (
        <Text className="px-6 py-4">
          No hay campañas. El carrusel muestra solo la portada de Configuraciones, Apariencia y ventas.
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
            <Text size="small" className="text-ui-fg-subtle">
              {[
                timeLeft(c),
                c.product_count == null ? "Sin descuento" : `${c.product_count} ${c.product_count === 1 ? "producto" : "productos"}`,
              ].filter(Boolean).join(", ")}
            </Text>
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
            <Button size="small" variant="secondary" onClick={() => open(c)}>Editar</Button>
            <Button
              size="small"
              variant="secondary"
              onClick={() =>
                open({ ...c, id: undefined, starts_at: null, ends_at: null, price_list_id: null, paused: false })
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

export const config = defineRouteConfig({ label: "Campañas de portada", icon: Photo, rank: 3 })

export default CampaignsPage
