import { Button, Checkbox, FocusModal, Heading, Label, Select, Text, toast } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { buildGroups, CatalogItem, Filters, matches, SORTS, toggle, toQuery } from "../../lib/catalog-filters"
import { swatch } from "../../lib/color-swatch"

const EMPTY: Filters = { selected: {}, offers: false, freeShipping: false, sort: "", page: 1 }
const ALL = "todas"

const get = (path: string) =>
  fetch(path, { credentials: "include" }).then((res) => (res.ok ? res.json() : Promise.reject()))

const Pick = ({ label, value, onChange, options }: {
  label: string
  value: string
  onChange: (v: string) => void
  options: [string, string][]
}) => (
  <div className="flex min-w-[180px] flex-1 flex-col gap-1">
    <Label size="small" weight="plus">{label}</Label>
    <Select value={value} onValueChange={onChange}>
      <Select.Trigger aria-label={label}>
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

/** Arma una dirección de la tienda con filtros y la devuelve al campo que la pidió. */
export const LinkBuilder = ({ onUse }: { onUse: (href: string) => void }) => {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<CatalogItem[]>()
  const [storefront, setStorefront] = useState("")
  const [failed, setFailed] = useState(false)
  const [filters, setFilters] = useState(EMPTY)

  useEffect(() => {
    if (!open) return
    setFailed(false)
    get("/admin/link-catalog").then((d) => setItems(d.items)).catch(() => setFailed(true))
    get("/admin/storefront").then((d) => setStorefront(d.url)).catch(() => {})
  }, [open])

  const groups = buildGroups(items ?? [])
  // Colores y talles: solo los que existen en la categoría y marca elegidas, como en la tienda.
  const { categoria, marca } = filters.selected
  const scope = items?.filter((i) =>
    matches(i, { ...EMPTY, selected: { ...(categoria && { categoria }), ...(marca && { marca }) } })
  )
  // Un filtro con una sola opción no filtra nada.
  const optionGroups = buildGroups(scope ?? []).filter(
    (g) => g.key !== "categoria" && g.key !== "marca" && g.options.length > 1
  )
  const query = toQuery(filters)
  const href = query ? `/store?${query}` : "/store"
  const found = (items ?? []).filter((i) => matches(i, filters)).length

  const single = (key: "categoria" | "marca", label: string) => {
    const options = groups.find((g) => g.key === key)?.options ?? []
    return (
      <Pick
        label={label}
        value={filters.selected[key]?.[0] ?? ALL}
        onChange={(v) => {
          // Al cambiar de categoría o marca se sueltan colores y talles, que pueden no existir ahí.
          const selected = Object.fromEntries(
            Object.entries(filters.selected).filter(([k]) => (k === "categoria" || k === "marca") && k !== key)
          )
          setFilters({ ...filters, selected: v === ALL ? selected : { ...selected, [key]: [v] } })
        }}
        options={[[ALL, "Todas"], ...options.map((o): [string, string] => [o.slug, o.label])]}
      />
    )
  }

  const copy = () =>
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(href))
      .then(() => toast.success("Enlace copiado"))
      .catch(() => toast.error("No se pudo copiar. Seleccioná el texto y copialo a mano."))

  return (
    <FocusModal open={open} onOpenChange={setOpen}>
      <FocusModal.Trigger asChild>
        <Button type="button" size="small" variant="secondary" className="self-start">Armar un enlace</Button>
      </FocusModal.Trigger>
      <FocusModal.Content>
        <FocusModal.Header />
        <FocusModal.Body className="overflow-y-auto">
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 p-6">
            <div>
              <FocusModal.Title asChild>
                <Heading>Armar un enlace</Heading>
              </FocusModal.Title>
              <FocusModal.Description asChild>
                <Text size="small" className="text-ui-fg-subtle">Elegí qué productos mostrar.</Text>
              </FocusModal.Description>
            </div>

            {!items ? (
              <Text>{failed ? "No se pudieron cargar los productos. Cerrá y volvé a abrir." : "Cargando..."}</Text>
            ) : (
              <>
                <div className="flex flex-wrap gap-3">
                  {single("categoria", "Categoría")}
                  {single("marca", "Marca")}
                  <Pick
                    label="Orden"
                    value={filters.sort || ALL}
                    onChange={(v) => setFilters({ ...filters, sort: v === ALL ? "" : v })}
                    options={SORTS.map((s) => [s.value || ALL, s.label])}
                  />
                </div>

                {optionGroups.map((g) => (
                  <fieldset key={g.key} className="flex flex-wrap gap-2">
                    <legend className="txt-compact-small-plus mb-2">{g.label}</legend>
                    {g.options.map((o) => {
                      const on = !!filters.selected[g.key]?.includes(o.slug)
                      const color = g.key === "color" ? swatch(o.label) : undefined
                      return (
                        <button
                          key={o.slug}
                          type="button"
                          aria-pressed={on}
                          onClick={() => setFilters(toggle(filters, g.key, o.slug))}
                          className={
                            color
                              ? "txt-compact-xsmall flex w-14 flex-col items-center gap-1"
                              : `txt-compact-small h-10 min-w-12 rounded-lg border px-3 ${on ? "border-ui-fg-base bg-ui-bg-component font-semibold" : "border-ui-border-base"}`
                          }
                        >
                          {color && (
                            <span
                              className={`h-8 w-8 rounded-full border border-ui-border-strong ${on ? "ring-ui-fg-base ring-2 ring-offset-2" : ""}`}
                              style={{ background: color }}
                            />
                          )}
                          {o.label}
                        </button>
                      )
                    })}
                  </fieldset>
                ))}

                <div className="flex items-center gap-2">
                  <Checkbox id="solo-ofertas" checked={filters.offers} onCheckedChange={(v) => setFilters({ ...filters, offers: v === true })} />
                  <Label htmlFor="solo-ofertas" size="small">Solo ofertas</Label>
                </div>

                <div className="flex flex-col gap-3 border-t border-ui-border-base pt-5">
                  <Heading level="h2">Tu enlace</Heading>
                  <Text size="small" className="bg-ui-bg-component break-all rounded-md px-3 py-2">{href}</Text>
                  <div className="flex flex-wrap items-center gap-2">
                    <Text size="small" aria-live="polite" className={`min-w-[180px] flex-1 ${found ? "text-ui-tag-green-text" : "text-ui-fg-error"}`}>
                      {found === 1 ? "1 producto coincide hoy" : `${found || "Ningún"} ${found ? "productos coinciden" : "producto coincide"} hoy`}
                    </Text>
                    {storefront && (
                      <Button type="button" size="small" variant="secondary" asChild>
                        <a href={storefront + href} target="_blank" rel="noreferrer">Ver en la tienda</a>
                      </Button>
                    )}
                    <Button type="button" size="small" variant="secondary" onClick={copy}>Copiar</Button>
                    <Button
                      type="button"
                      size="small"
                      onClick={() => {
                        onUse(href)
                        setOpen(false)
                      }}
                    >
                      Usar este enlace
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
        </FocusModal.Body>
      </FocusModal.Content>
    </FocusModal>
  )
}
