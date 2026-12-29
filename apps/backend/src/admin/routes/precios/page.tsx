import { defineRouteConfig } from "@medusajs/admin-sdk"
import { CurrencyDollar } from "@medusajs/icons"
import { Button, Container, Heading, Input, Label, Select, Text, toast, usePrompt } from "@medusajs/ui"
import { useEffect, useState } from "react"
import type { PriceItem } from "../../../lib/bulk-price"
import { csv } from "../../../lib/statistics"

type Change = {
  id: string
  created_at: string
  percent: number
  category_name: string | null
  brand_name: string | null
  user_email: string
  items: PriceItem[]
  undone_at: string | null
}

type Data = {
  categories: { id: string; name: string }[]
  brands: { id: string; title: string }[]
  changes: Change[]
  variation: { category: string; percent: number }[]
}

type Preview = { items: PriceItem[]; token: string }

const ALL = "all"

const money = (value: number) => `$ ${value.toLocaleString("es-AR")}`
const range = (values: number[]) => {
  const [min, max] = [Math.min(...values), Math.max(...values)]
  return min === max ? money(min) : `${money(min)} a ${money(max)}`
}
const variants = (items: PriceItem[]) => new Set(items.map((i) => i.variant_id)).size
const signed = (n: number) => `${n > 0 ? "+" : ""}${n.toLocaleString("es-AR")}%`

const scope = (c: Change) =>
  [c.category_name && `categoría ${c.category_name}`, c.brand_name && `marca ${c.brand_name}`]
    .filter(Boolean)
    .join(", ") || "toda la tienda"
const title = (c: Change) => `${c.percent > 0 ? "Subir" : "Bajar"} ${Math.abs(c.percent).toLocaleString("es-AR")}% · ${scope(c)}`

const request = async (path: string, body?: object) => {
  const res = await fetch(path, {
    method: body ? "POST" : "GET",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: body && JSON.stringify(body),
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.message ?? "No se pudo completar")
  return data
}

const download = (changes: Change[]) => {
  const rows = changes.flatMap((c) =>
    c.items.map((i) => [
      new Date(c.created_at).toLocaleString("es-AR"),
      c.user_email,
      title(c),
      c.undone_at ? "Sí" : "No",
      i.product,
      i.variant,
      i.before,
      i.after,
    ])
  )
  const content = csv("Fecha;Usuario;Cambio;Deshecho;Producto;Variante;Antes;Después", rows)
  const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }))
  const link = document.createElement("a")
  link.href = url
  link.download = "cambios-de-precios.csv"
  link.click()
  URL.revokeObjectURL(url)
}

/** Una línea por producto: antes y después (rango si sus variantes difieren). */
const Lines = ({ items, verb }: { items: PriceItem[]; verb: string }) => {
  const products = new Map<string, PriceItem[]>()
  for (const item of items) products.set(item.product_id, [...(products.get(item.product_id) ?? []), item])

  return (
    <div className="max-h-96 divide-y overflow-y-auto">
      {[...products.values()].map((list) => (
        <div key={list[0].product_id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-6 py-3">
          <div>
            <Text size="small" weight="plus">{list[0].product}</Text>
            <Text size="small" className="text-ui-fg-subtle">
              {[list[0].brand, `${variants(list)} variantes`].filter(Boolean).join(" · ")}
            </Text>
          </div>
          <Text size="small">
            <span className="text-ui-fg-subtle">{range(list.map((i) => i.before))}</span> {verb}{" "}
            <strong>{range(list.map((i) => i.after))}</strong>
          </Text>
        </div>
      ))}
    </div>
  )
}

const Field = ({ id, label, value, onChange, options }: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  options: [string, string][]
}) => (
  <div className="flex min-w-[200px] flex-1 flex-col gap-1">
    <Label htmlFor={id} size="small" weight="plus">{label}</Label>
    <Select value={value} onValueChange={onChange}>
      <Select.Trigger id={id}>
        <Select.Value />
      </Select.Trigger>
      <Select.Content>
        {options.map(([v, text]) => (
          <Select.Item key={v} value={v}>{text}</Select.Item>
        ))}
      </Select.Content>
    </Select>
  </div>
)

const PricesPage = () => {
  const [data, setData] = useState<Data>()
  const [failed, setFailed] = useState(false)
  const [category, setCategory] = useState(ALL)
  const [brand, setBrand] = useState(ALL)
  const [direction, setDirection] = useState("up")
  const [percent, setPercent] = useState("")
  const [round, setRound] = useState("round")
  const [preview, setPreview] = useState<Preview>()
  const [busy, setBusy] = useState(false)
  const prompt = usePrompt()

  const load = () =>
    request("/admin/bulk-prices")
      .then(setData)
      .catch(() => setFailed(true))

  useEffect(() => {
    load()
  }, [])

  const value = Number(percent.replace(",", "."))
  const body = () => ({
    category_id: category === ALL ? null : category,
    collection_id: brand === ALL ? null : brand,
    percent: direction === "up" ? value : -value,
    round: round === "round",
  })

  // Si cambia un dato, la vista previa deja de valer.
  const edit = (set: (v: string) => void) => (v: string) => {
    set(v)
    setPreview(undefined)
  }

  const run = async (task: () => Promise<void>) => {
    setBusy(true)
    try {
      await task()
    } catch (error) {
      toast.error((error as Error).message)
      setPreview(undefined)
    }
    setBusy(false)
  }

  const check = () => run(async () => setPreview(await request("/admin/bulk-prices", body())))

  const apply = async () => {
    const count = variants(preview!.items)
    const confirmed = await prompt({
      title: `Cambiar el precio de ${count} variantes`,
      description: "Se ve en la tienda enseguida. Podés deshacerlo desde el historial.",
      confirmText: "Aplicar",
      cancelText: "Cancelar",
      variant: "confirmation",
    })
    if (!confirmed) return
    await run(async () => {
      await request("/admin/bulk-prices", { ...body(), token: preview!.token })
      toast.success("Precios actualizados")
      setPreview(undefined)
      setPercent("")
      await load()
    })
  }

  const undo = async (change: Change) => {
    const confirmed = await prompt({
      title: "Deshacer el último cambio",
      description: `${title(change)}. Vuelven los precios anteriores, salvo los editados después.`,
      confirmText: "Deshacer",
      cancelText: "Cancelar",
      variant: "confirmation",
    })
    if (!confirmed) return
    await run(async () => {
      const result = await request(`/admin/bulk-prices/${change.id}/undo`, {})
      toast.success(
        `Volvieron ${result.restored} precios` +
          (result.skipped ? `. ${result.skipped} se editaron después y no se tocaron` : "")
      )
      setPreview(undefined)
      await load()
    })
  }

  const max = Math.max(...(data?.variation.map((v) => Math.abs(v.percent)) ?? []), 1)

  return (
    <div className="flex flex-col gap-3">
      <Container className="flex flex-col gap-4 p-6">
        <div>
          <Heading>Actualizar precios</Heading>
          <Text size="small" className="text-ui-fg-subtle">Subí o bajá varios precios juntos.</Text>
        </div>
        {failed && <Text size="small" role="alert">No se pudo cargar. Recargá la página.</Text>}
        <div className="flex flex-wrap gap-3">
          <Field id="category" label="Categoría" value={category} onChange={edit(setCategory)}
            options={[[ALL, "Todas las categorías"], ...(data?.categories.map((c): [string, string] => [c.id, c.name]) ?? [])]} />
          <Field id="brand" label="Marca" value={brand} onChange={edit(setBrand)}
            options={[[ALL, "Todas las marcas"], ...(data?.brands.map((c): [string, string] => [c.id, c.title]) ?? [])]} />
        </div>
        <Text size="small" className="text-ui-fg-subtle">
          Podés combinarlos. Si dejás los dos en "Todas", cambia toda la tienda.
        </Text>
        <div className="flex flex-wrap gap-3">
          <Field id="direction" label="Qué hacer" value={direction} onChange={edit(setDirection)}
            options={[["up", "Subir"], ["down", "Bajar"]]} />
          <div className="flex min-w-[200px] flex-1 flex-col gap-1">
            <Label htmlFor="percent" size="small" weight="plus">Porcentaje</Label>
            <Input id="percent" inputMode="decimal" placeholder="10" value={percent}
              onChange={(e) => edit(setPercent)(e.target.value)} />
          </div>
          <Field id="round" label="Redondear" value={round} onChange={edit(setRound)}
            options={[["round", "Al múltiplo de $ 100 más cercano"], ["exact", "Sin redondear"]]} />
        </div>
        <div>
          <Button size="small" variant="secondary" onClick={check} disabled={busy || !(value > 0)}>
            Ver cómo quedan
          </Button>
        </div>
      </Container>

      {preview && (
        <Container className="divide-y p-0">
          <div className="px-6 py-4" role="status">
            <Heading level="h2">Así quedan</Heading>
            <Text size="small" className="text-ui-fg-subtle">
              {preview.items.length
                ? `${new Set(preview.items.map((i) => i.product_id)).size} productos, ${variants(preview.items)} variantes. Todavía no cambió nada.`
                : "Con esos filtros no cambia ningún precio."}
            </Text>
          </div>
          <Lines items={preview.items} verb="pasa a" />
          <div className="flex flex-col gap-3 px-6 py-4">
            <Text size="small" className="text-ui-fg-subtle">
              Cambia el precio normal. Las ofertas y campañas en curso conservan su precio.
            </Text>
            <div className="flex flex-wrap gap-2">
              <Button size="small" onClick={apply} disabled={busy || !preview.items.length}>
                Aplicar a {variants(preview.items)} variantes
              </Button>
              <Button size="small" variant="secondary" onClick={() => setPreview(undefined)}>
                Cancelar
              </Button>
            </div>
          </div>
        </Container>
      )}

      {!!data?.variation.length && (
        <Container className="divide-y p-0">
          <div className="px-6 py-4">
            <Heading level="h2">Cuánto cambiaron tus precios</Heading>
            <Text size="small" className="text-ui-fg-subtle">
              Promedio de los últimos 90 días de los precios cambiados desde esta pantalla.
            </Text>
          </div>
          {data.variation.map((v) => (
            <div key={v.category} className="flex items-center gap-3 px-6 py-2">
              <Text size="small" className="w-28 shrink-0 truncate">{v.category}</Text>
              <div className="bg-ui-bg-component h-2 flex-1 overflow-hidden rounded-full" aria-hidden>
                <div
                  className={`h-full ${v.percent < 0 ? "bg-ui-tag-orange-icon" : "bg-ui-tag-blue-icon"}`}
                  style={{ width: `${(Math.abs(v.percent) / max) * 100}%` }}
                />
              </div>
              <Text size="small" weight="plus" className="w-16 shrink-0 text-right">{signed(v.percent)}</Text>
            </div>
          ))}
        </Container>
      )}

      {data && (
        <Container className="divide-y p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
            <div>
              <Heading level="h2">Historial de cambios</Heading>
              <Text size="small" className="text-ui-fg-subtle">
                Quedan los cambios hechos desde esta pantalla, no los editados producto por producto.
              </Text>
            </div>
            {!!data.changes.length && (
              <Button size="small" variant="secondary" onClick={() => download(data.changes)}>
                Descargar CSV
              </Button>
            )}
          </div>
          {!data.changes.length && <Text size="small" className="px-6 py-4">Todavía no hay cambios.</Text>}
          {data.changes.map((change, i) => (
            <details key={change.id}>
              <summary className="cursor-pointer px-6 py-3">
                <span className="txt-compact-small-plus">{title(change)}{change.undone_at ? " (deshecho)" : ""}</span>
                <Text size="small" className="text-ui-fg-subtle">
                  {new Date(change.created_at).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })} · {change.user_email} · {variants(change.items)} variantes
                </Text>
              </summary>
              <Lines items={change.items} verb="pasó a" />
              {i === 0 && !change.undone_at && (
                <div className="flex flex-wrap items-center gap-3 px-6 py-3">
                  <Button size="small" variant="secondary" disabled={busy} onClick={() => undo(change)}>
                    Deshacer este cambio
                  </Button>
                  <Text size="small" className="text-ui-fg-subtle">
                    Solo el último. Los precios editados a mano después no se tocan.
                  </Text>
                </div>
              )}
            </details>
          ))}
        </Container>
      )}
    </div>
  )
}

export const config = defineRouteConfig({ label: "Actualizar precios", icon: CurrencyDollar, nested: "/products", rank: 2 })

export default PricesPage
