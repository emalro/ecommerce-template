import { defineRouteConfig } from "@medusajs/admin-sdk"
import { SquaresPlus } from "@medusajs/icons"
import { Button, Checkbox, Container, Heading, Label, Text, toast } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { HomeSection, parseHomeLayout } from "../../../lib/home-layout"

const INFO: Record<HomeSection["id"], [string, string]> = {
  temporary: ["Ofertas temporales", "Las ofertas con fecha de fin."],
  offers: ["Ofertas", "Hasta 5 productos con descuento."],
  categories: ["Categorías", "Un acceso a cada categoría."],
  rows: ["Productos por categoría", "Una fila para cada una de las primeras 3."],
}

const FIXED = [
  ["Campañas", "El carrusel de arriba. Se maneja en Campañas de portada. La portada de Ajustes va última."],
  ["Accesos rápidos", "Incluye el botón de arrepentimiento, que es obligatorio."],
]

const serialize = (layout: HomeSection[]) => layout.map((s) => (s.visible ? s.id : `-${s.id}`)).join(",")
const DEFAULT = serialize(parseHomeLayout(""))

const HomePage = () => {
  const [regionId, setRegionId] = useState("")
  const [layout, setLayout] = useState<HomeSection[]>()
  const [saved, setSaved] = useState("")
  const [failed, setFailed] = useState("")
  const [busy, setBusy] = useState(false)
  const dirty = !!layout && serialize(layout) !== saved

  useEffect(() => {
    fetch("/admin/regions?fields=id,metadata,*countries&limit=100", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then(({ regions }) => {
        const region = regions.find((r: any) => r.countries?.some((c: any) => c.iso_2 === "ar"))
        if (!region) return setFailed("No hay una región con Argentina. Creala en Ajustes > Regiones.")
        const parsed = parseHomeLayout(String(region.metadata?.home_layout ?? ""))
        setRegionId(region.id)
        setLayout(parsed)
        setSaved(serialize(parsed))
      })
      .catch(() => setFailed("No se pudo cargar la portada. Recargá."))
  }, [])

  // shortcut: avisa al cerrar o recargar; el menú lateral no pregunta.
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  const move = (index: number, step: number) => {
    const next = [...layout!]
    ;[next[index], next[index + step]] = [next[index + step], next[index]]
    setLayout(next)
  }

  const save = async () => {
    const value = serialize(layout!)
    setBusy(true)
    const res = await fetch(`/admin/regions/${regionId}`, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      // Vacío borra la clave: el orden original no se guarda.
      body: JSON.stringify({ metadata: { home_layout: value === DEFAULT ? "" : value } }),
    }).catch(() => null)
    setBusy(false)
    if (!res?.ok) return toast.error("No se pudo guardar")
    setSaved(value)
    toast.success("Guardado. La tienda lo muestra en un minuto.")
  }

  return (
    <div className="flex flex-col gap-3">
      <Container className="flex flex-wrap items-center gap-2 px-6 py-4">
        <div className="flex-[1_1_220px]">
          <Heading level="h1">Portada</Heading>
          <Text size="small" className="text-ui-fg-subtle">Qué se ve en el inicio de la tienda y en qué orden.</Text>
        </div>
        <Button variant="secondary" disabled={!layout} onClick={() => setLayout(parseHomeLayout(""))}>
          Volver al orden original
        </Button>
        <Button disabled={!dirty} isLoading={busy} onClick={save}>Guardar</Button>
      </Container>
      {failed && <Container>{failed}</Container>}
      {layout && (
        <div className="flex flex-wrap items-start gap-3">
          <Container className="min-w-0 flex-[2_1_340px] divide-y p-0">
            <Text size="small" className="px-6 py-3 text-ui-fg-subtle">
              Una sección sin contenido no se muestra, aunque esté marcada.
            </Text>
            {FIXED.map(([title, hint]) => (
              <div key={title} className="flex flex-wrap items-center gap-3 px-6 py-3">
                <div className="min-w-0 flex-[1_1_190px]">
                  <Text size="small" weight="plus">{title}</Text>
                  <Text size="small" className="text-ui-fg-subtle">{hint}</Text>
                </div>
                <Text size="small" className="text-ui-fg-subtle">Fija</Text>
              </div>
            ))}
            {layout.map(({ id, visible }, i) => (
              <div key={id} className="flex flex-wrap items-center gap-3 px-6 py-3">
                <div className="min-w-0 flex-[1_1_190px]">
                  <Text size="small" weight="plus">{INFO[id][0]}</Text>
                  <Text size="small" className="text-ui-fg-subtle">{INFO[id][1]}</Text>
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id={`show-${id}`}
                    checked={visible}
                    onCheckedChange={(v) => setLayout(layout.map((s) => (s.id === id ? { id, visible: v === true } : s)))}
                  />
                  <Label htmlFor={`show-${id}`}>Mostrar</Label>
                </div>
                <Button variant="secondary" aria-label={`Subir ${INFO[id][0]}`} disabled={i === 0} onClick={() => move(i, -1)}>
                  Subir
                </Button>
                <Button variant="secondary" aria-label={`Bajar ${INFO[id][0]}`} disabled={i === layout.length - 1} onClick={() => move(i, 1)}>
                  Bajar
                </Button>
              </div>
            ))}
          </Container>
          <Container className="flex min-w-0 flex-[1_1_240px] flex-col gap-2 px-6 py-4">
            <Text size="small" className="text-ui-fg-subtle">Así queda el orden</Text>
            {[...FIXED.map(([title]) => title), ...layout.filter((s) => s.visible).map((s) => INFO[s.id][0])].map((title) => (
              <div key={title} className="rounded-md border bg-ui-bg-subtle px-2 py-4 text-center txt-small">
                {title}
              </div>
            ))}
          </Container>
        </div>
      )}
    </div>
  )
}

export const config = defineRouteConfig({
  label: "Portada",
  icon: SquaresPlus,
  rank: 3,
})

export default HomePage
