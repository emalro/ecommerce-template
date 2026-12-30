import { defineRouteConfig } from "@medusajs/admin-sdk"
import { ArrowDownMini, ArrowUpMini, ListBullet } from "@medusajs/icons"
import { Button, Checkbox, Container, Heading, IconButton, Input, Label, Select, Text, toast } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { LinkBuilder } from "../../../components/link-builder"
import { ALWAYS_SHOWN, isSafeLink, MenuItem, parseMenu, StoreMenu } from "../../../../lib/store-menu"
import { useRegionMetadata } from "../../../lib/region-metadata"

type Option = { label: string; href: string }
type Where = "top" | "footer"

const PAGES: Option[] = [
  ["Quiénes somos", "/quienes-somos"],
  ["Preguntas frecuentes", "/preguntas-frecuentes"],
  ["Información de envíos", "/shipping"],
  ["Contacto", "/contact"],
  ["Todos los productos", "/store"],
  ["Ofertas", "/offers"],
].map(([label, href]) => ({ label, href }))

const TYPES = { category: "Una categoría", brand: "Una marca", page: "Una página", custom: "Una dirección propia o con filtros" }
type Type = keyof typeof TYPES

const describe = (item: MenuItem, categories: string[]) =>
  item.id === "category-button"
    ? "Desplegable con todas"
    : item.id === "categories"
      ? `${categories.slice(0, 3).join(", ")} y las que siguen (hasta 8)`
      : item.id === "about" || item.id === "faq"
        ? "Se muestra solo si la página está publicada"
        : item.id.startsWith("c-")
          ? `Enlace propio a ${item.href}`
          : (item.href ?? "")

const Pick = ({ id, label, value, onChange, options }: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  options: [string, string][]
}) => (
  <div className="flex min-w-[200px] flex-1 flex-col gap-1">
    <Label htmlFor={id} size="small" weight="plus">{label}</Label>
    <Select value={value} onValueChange={onChange}>
      <Select.Trigger id={id}>
        <Select.Value placeholder="Elegí" />
      </Select.Trigger>
      <Select.Content>
        {options.map(([v, text]) => (
          <Select.Item key={v} value={v}>{text}</Select.Item>
        ))}
      </Select.Content>
    </Select>
  </div>
)

const MenuPage = () => {
  const { region, failed, save } = useRegionMetadata()
  const [menu, setMenu] = useState<StoreMenu>()
  const [saving, setSaving] = useState(false)
  const [categories, setCategories] = useState<(Option & { top: boolean })[]>([])
  const [brands, setBrands] = useState<Option[]>([])
  const [label, setLabel] = useState("")
  const [type, setType] = useState<Type>("category")
  const [target, setTarget] = useState("")
  const [where, setWhere] = useState<Where>("top")

  useEffect(() => {
    if (region) setMenu(parseMenu(String(region.metadata.menu ?? "")))
  }, [region])

  useEffect(() => {
    const get = (path: string) =>
      fetch(path, { credentials: "include" }).then((res) => (res.ok ? res.json() : Promise.reject()))
    get("/admin/product-categories?fields=name,handle,parent_category_id&is_active=true&is_internal=false&limit=200")
      .then((d) =>
        setCategories(d.product_categories.map((c: any) => ({ label: c.name, href: `/categories/${c.handle}`, top: !c.parent_category_id })))
      )
      .catch(() => {})
    get("/admin/collections?fields=title,handle&limit=200")
      .then((d) => setBrands(d.collections.map((c: any) => ({ label: c.title, href: `/collections/${c.handle}` }))))
      .catch(() => {})
  }, [])

  if (!menu) {
    return (
      <Container>
        <Text>{failed || "Cargando..."}</Text>
      </Container>
    )
  }

  const topNames = categories.filter((c) => c.top).map((c) => c.label)
  const options = { category: categories, brand: brands, page: PAGES, custom: [] }[type]

  const change = (at: Where, items: MenuItem[]) => setMenu({ ...menu, [at]: items })

  const move = (at: Where, index: number, by: number) => {
    const items = [...menu[at]]
    items.splice(index + by, 0, ...items.splice(index, 1))
    change(at, items)
  }

  const add = () => {
    const href = type === "custom" ? target.trim() : target
    const text = label.trim() || options.find((o) => o.href === href)?.label || ""
    if (!text) return toast.error("Escribí el texto del enlace")
    if (!href) return toast.error("Elegí a dónde lleva")
    if (!isSafeLink(href)) return toast.error("La dirección tiene que empezar con https:// o /")
    change(where, [...menu[where], { id: `c-${Date.now()}`, label: text, href, show: true }])
    setLabel("")
    setTarget("")
  }

  const submit = async () => {
    setSaving(true)
    const slim = (items: MenuItem[]) => items.map(({ id, label, href, show }) => ({ id, label, href, show }))
    const ok = await save({ menu: JSON.stringify({ ...menu, top: slim(menu.top), footer: slim(menu.footer) }) })
    setSaving(false)
    if (ok) toast.success("Guardado. La tienda lo muestra en un minuto.")
    else toast.error("No se pudo guardar")
  }

  // Same rule as the store: about and faq only show once their page is published.
  const published = (id: string) =>
    (id !== "about" && id !== "faq") ||
    (region?.metadata[`page_${id}_visible`] === "true" && !!region.metadata[`page_${id}`])

  const preview = (at: Where) =>
    menu[at]
      .filter((i) => i.show && published(i.id))
      .flatMap((i) => (i.id === "categories" ? topNames.slice(0, 8) : [i.id === "category-button" ? "Categorías ▾" : i.label]))

  const rows = (at: Where) =>
    menu[at].map((item, index) => (
      <div key={item.id} className="flex flex-wrap items-center gap-3 px-6 py-3">
        <div className="flex gap-1">
          <IconButton size="base" aria-label={`Subir ${item.label}`} disabled={index === 0} onClick={() => move(at, index, -1)}>
            <ArrowUpMini />
          </IconButton>
          <IconButton size="base" aria-label={`Bajar ${item.label}`} disabled={index === menu[at].length - 1} onClick={() => move(at, index, 1)}>
            <ArrowDownMini />
          </IconButton>
        </div>
        <div className="min-w-[180px] flex-1">
          <Text size="small" weight="plus">{item.label}</Text>
          <Text size="small" className="text-ui-fg-subtle break-all">{describe(item, topNames)}</Text>
        </div>
        {ALWAYS_SHOWN.includes(item.id) ? (
          <Text size="small" className="text-ui-fg-subtle">Siempre visible</Text>
        ) : (
          <div className="flex items-center gap-2">
            <Checkbox
              id={`${at}-${item.id}`}
              checked={item.show}
              onCheckedChange={(on) => change(at, menu[at].map((i) => (i.id === item.id ? { ...i, show: on === true } : i)))}
            />
            <Label htmlFor={`${at}-${item.id}`} size="small">Mostrar</Label>
          </div>
        )}
        {item.id.startsWith("c-") && (
          <Button size="small" variant="secondary" onClick={() => change(at, menu[at].filter((i) => i.id !== item.id))}>
            Quitar
          </Button>
        )}
      </div>
    ))

  const card = (title: string, hint: string) => (
    <div className="px-6 py-4">
      <Heading level="h2">{title}</Heading>
      <Text size="small" className="text-ui-fg-subtle">{hint}</Text>
    </div>
  )

  return (
    <div className="flex flex-col gap-3">
      <Container className="flex flex-wrap items-center justify-between gap-3 p-6">
        <div>
          <Heading>Menú de la tienda</Heading>
          <Text size="small" className="text-ui-fg-subtle">Qué enlaces se ven arriba y al pie, y en qué orden.</Text>
        </div>
        <Button size="small" onClick={submit} isLoading={saving}>Guardar cambios</Button>
      </Container>

      <Container className="divide-y p-0">
        {card("Así se ve", "Se actualiza mientras editás.")}
        {(["top", "footer"] as const).map((at) => (
          <div key={at} className="px-6 py-3">
            <Text size="small" className="text-ui-fg-subtle">{at === "top" ? "Arriba" : "Pie, columna “Atención al cliente”"}</Text>
            <div className="bg-ui-bg-subtle mt-1 flex flex-wrap gap-x-5 gap-y-2 rounded-md border px-4 py-3">
              {preview(at).map((text, i) => (
                <Text key={i} size="small">{text}</Text>
              ))}
            </div>
          </div>
        ))}
      </Container>

      <Container className="divide-y p-0">
        {card("Menú de arriba", "Segunda fila del encabezado.")}
        {rows("top")}
      </Container>

      <Container className="divide-y p-0">
        {card("Agregar un enlace", "Aparece al final; después lo podés mover.")}
        <form
          className="flex flex-wrap items-end gap-3 px-6 py-4"
          onSubmit={(e) => {
            e.preventDefault()
            add()
          }}
        >
          <div className="flex min-w-[200px] flex-1 flex-col gap-1">
            <Label htmlFor="label" size="small" weight="plus">Texto</Label>
            <Input id="label" maxLength={40} placeholder="Guía de regalos" value={label} onChange={(e) => setLabel(e.target.value)} />
          </div>
          <Pick id="type" label="Lleva a" value={type} options={Object.entries(TYPES)}
            onChange={(v) => {
              setType(v as Type)
              setTarget("")
            }} />
          {type === "custom" ? (
            <div className="flex min-w-[200px] flex-1 flex-col gap-1">
              <Label htmlFor="url" size="small" weight="plus">Dirección</Label>
              <Input id="url" placeholder="https://..." value={target} onChange={(e) => setTarget(e.target.value)} />
              <LinkBuilder onUse={setTarget} />
            </div>
          ) : (
            <Pick id="target" label="Cuál" value={target} onChange={setTarget} options={options.map((o) => [o.href, o.label])} />
          )}
          <Pick id="where" label="Dónde" value={where} onChange={(v) => setWhere(v as Where)}
            options={[["top", "Menú de arriba"], ["footer", "Pie de página"]]} />
          <Button size="small" variant="secondary" type="submit">Agregar enlace</Button>
        </form>
      </Container>

      <Container className="divide-y p-0">
        {card("Pie de página", "Columna “Atención al cliente”.")}
        {rows("footer")}
        <div className="flex flex-wrap gap-6 px-6 py-4">
          {([["showCategories", "Mostrar columna Categorías"], ["showBrands", "Mostrar columna Marcas"]] as const).map(([key, text]) => (
            <div key={key} className="flex items-center gap-2">
              <Checkbox id={key} checked={menu[key]} onCheckedChange={(on) => setMenu({ ...menu, [key]: on === true })} />
              <Label htmlFor={key} size="small">{text}</Label>
            </div>
          ))}
        </div>
      </Container>
    </div>
  )
}

export const config = defineRouteConfig({ label: "Menú de la tienda", icon: ListBullet, rank: 5 })

export default MenuPage
