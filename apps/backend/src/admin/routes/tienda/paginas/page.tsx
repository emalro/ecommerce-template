import { defineRouteConfig } from "@medusajs/admin-sdk"
import { DocumentText } from "@medusajs/icons"
import { Button, Checkbox, Container, Heading, Label, StatusBadge, Text, Textarea, toast, usePrompt } from "@medusajs/ui"
import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { parsePageText } from "../../../../lib/page-text"

const MAX_MB = 5
const TYPES = ["image/jpeg", "image/png", "image/webp"]

type Page = { slug: string; key: string; title: string; optional?: boolean; automatic?: boolean }

const PAGES: Page[] = [
  { slug: "quienes-somos", key: "page_about", title: "Quiénes somos", optional: true },
  { slug: "preguntas-frecuentes", key: "page_faq", title: "Preguntas frecuentes", optional: true },
  { slug: "shipping", key: "page_shipping", title: "Información de envíos", automatic: true },
  { slug: "returns", key: "page_returns", title: "Política de devoluciones", automatic: true },
  { slug: "terms", key: "page_terms", title: "Términos y condiciones" },
  { slug: "privacy", key: "page_privacy", title: "Política de privacidad" },
  { slug: "contact", key: "page_contact", title: "Contacto", automatic: true },
]

// Los mismos textos que muestra la tienda mientras no haya uno propio.
const SAMPLES: Record<string, (name: string) => string> = {
  page_terms: (name) =>
    `Al hacer un pedido en ${name} aceptás estos términos. Los precios, la disponibilidad y las opciones de envío se muestran en cada producto y al finalizar la compra, y pueden cambiar sin previo aviso.\n\nLos pedidos se confirman por email una vez recibido el pago. Las devoluciones y reintegros siguen nuestra política de devoluciones.`,
  page_privacy: (name) =>
    `${name} recopila los datos que cargás al comprar, como nombre, email y dirección de envío, para procesar y entregar tu pedido.\n\nLos datos de pago los procesa el proveedor de pagos y la tienda no los guarda. Usamos cookies para mantener tu carrito y tu sesión.`,
}

type Metadata = Record<string, unknown>
const value = (m: Metadata, key: string) => String(m[key] ?? "").trim()

/** Lo que la tienda completa sola en las páginas automáticas. */
const automaticText = (page: Page, m: Metadata) => {
  if (page.key === "page_returns") {
    const days = value(m, "return_window_days")
    return days
      ? `Plazo para devolver: ${days} días. Envío de devolución ${value(m, "free_returns") === "true" ? "gratis" : "a cargo del comprador"}.`
      : "Plazo y costo de devolución, según Ajustes."
  }
  if (page.key === "page_shipping") return "Costo de envío y plazos de preparación y entrega, según Ajustes."
  return [value(m, "contact_email"), value(m, "contact_whatsapp")].filter(Boolean).join(", ") || "Email y WhatsApp, según Ajustes."
}

const Preview = ({ text }: { text: string }) => (
  <div className="flex flex-col gap-3">
    {parsePageText(text).map((block, i) =>
      block.type === "title" ? (
        <Heading key={i} level="h3">{block.text}</Heading>
      ) : block.type === "list" ? (
        <ul key={i} className="txt-small list-disc pl-5">
          {block.items.map((item, j) => <li key={j}>{item}</li>)}
        </ul>
      ) : block.type === "image" ? (
        <img key={i} src={block.src} alt={block.alt} className="h-auto w-full rounded-md" />
      ) : (
        <Text key={i} size="small" className="break-words">{block.text}</Text>
      )
    )}
  </div>
)

type EditorProps = {
  page: Page
  metadata: Metadata
  onBack: () => void
  onSave: (changes: Record<string, string>) => Promise<boolean>
}

const Editor = ({ page, metadata, onBack, onSave }: EditorProps) => {
  const sample = SAMPLES[page.key]?.(value(metadata, "store_name") || "Mi tienda") ?? ""
  const saved = value(metadata, page.key) || sample
  const savedVisible = value(metadata, `${page.key}_visible`) === "true"
  const [text, setText] = useState(saved)
  const [visible, setVisible] = useState(savedVisible)
  const [busy, setBusy] = useState(false)
  const area = useRef<HTMLTextAreaElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const prompt = usePrompt()
  const dirty = text !== saved || visible !== savedVisible

  // shortcut: avisa al cerrar o recargar; el menú lateral no pregunta. Usar un bloqueo del router si molesta.
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  const confirm = (title: string, description: string, confirmText: string) =>
    prompt({ title, description, confirmText, cancelText: "Cancelar" })

  const back = async () => {
    if (!dirty || (await confirm("Salir sin guardar", "Se pierden los cambios de esta página.", "Salir"))) onBack()
  }

  const restore = async () => {
    const ok = await confirm("Volver al texto original", "Reemplaza tu texto. Se aplica al guardar.", "Reemplazar")
    if (ok) setText(sample)
  }

  const upload = async (photo?: File) => {
    if (!photo) return
    if (!TYPES.includes(photo.type)) return toast.error("Usá una imagen JPG, PNG o WebP")
    if (photo.size > MAX_MB * 1024 * 1024) return toast.error(`La imagen pesa más de ${MAX_MB} MB`)
    setBusy(true)
    try {
      const form = new FormData()
      form.append("files", photo, `pagina.${photo.type.split("/")[1]}`)
      const res = await fetch("/admin/uploads", { method: "POST", credentials: "include", body: form })
      if (!res.ok) throw new Error()
      const url = (await res.json()).files[0].url
      const at = area.current?.selectionStart ?? text.length
      setText((t) => `${t.slice(0, at).trimEnd()}\n\n![Descripción de la imagen](${url})\n\n${t.slice(at).trimStart()}`.trim())
    } catch {
      toast.error("No se pudo subir la imagen. Probá de nuevo.")
    } finally {
      setBusy(false)
    }
  }

  const save = async () => {
    if (visible && !text.trim()) return toast.error("Escribí el texto antes de mostrar la página")
    setBusy(true)
    await onSave({
      // El texto de ejemplo sin tocar no cuenta como propio.
      [page.key]: text.trim() === sample ? "" : text.trim(),
      ...(page.optional && { [`${page.key}_visible`]: visible ? "true" : "" }),
    })
    setBusy(false)
  }

  return (
    <div className="flex flex-col gap-3">
      <Container className="flex flex-wrap items-center gap-2 px-6 py-4">
        <div className="flex-[1_1_220px]">
          <Button variant="transparent" size="small" onClick={back}>Volver a Páginas</Button>
          <Heading level="h1">{page.title}</Heading>
        </div>
        <Button variant="secondary" disabled={busy} onClick={restore}>Volver al texto original</Button>
        <Button disabled={!dirty} isLoading={busy} onClick={save}>Guardar</Button>
      </Container>
      <div className="flex flex-wrap items-stretch gap-3">
        <Container className="flex min-w-0 flex-[1_1_300px] flex-col gap-2 px-6 py-4">
          {page.optional && (
            <div className="flex items-center gap-2">
              <Checkbox id="visible" checked={visible} onCheckedChange={(v) => setVisible(v === true)} />
              <Label htmlFor="visible">Mostrar en la tienda</Label>
            </div>
          )}
          <Label htmlFor="text" weight="plus">Tu texto</Label>
          <Text size="small" className="text-ui-fg-subtle">
            Empezá una línea con ## para un subtítulo o con - para una lista. Una línea en blanco separa párrafos. En
            las imágenes, el texto entre corchetes es la descripción para quien no puede verlas.
          </Text>
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={file}
              type="file"
              accept={TYPES.join(",")}
              className="hidden"
              onChange={(e) => {
                upload(e.target.files?.[0])
                e.target.value = ""
              }}
            />
            <Button variant="secondary" size="small" disabled={busy} onClick={() => file.current?.click()}>
              Agregar imagen
            </Button>
            <Text size="small" className="flex-[1_1_180px] text-ui-fg-subtle">
              Se inserta donde está el cursor. JPG, PNG o WebP, hasta {MAX_MB} MB. Ideal: 1200 px de ancho.
            </Text>
          </div>
          <Textarea id="text" ref={area} rows={16} maxLength={20000} value={text} onChange={(e) => setText(e.target.value)} />
        </Container>
        <Container className="flex min-w-0 flex-[1_1_300px] flex-col gap-3 px-6 py-4">
          <Text size="small" className="text-ui-fg-subtle">Vista previa, cambia mientras escribís</Text>
          <Heading level="h2">{page.title}</Heading>
          {page.automatic && (
            <div className="rounded-md border border-dashed px-3 py-2">
              <Text size="small" className="text-ui-fg-subtle">Se completa solo, desde la configuración</Text>
              <Text size="small">{automaticText(page, metadata)}</Text>
            </div>
          )}
          <Preview text={text} />
        </Container>
      </div>
    </div>
  )
}

const badge = (page: Page, m: Metadata) => {
  if (page.optional && value(m, `${page.key}_visible`) !== "true") return { text: "Oculta", color: "grey" as const }
  if (page.automatic) return { text: "Automática", color: "blue" as const }
  if (SAMPLES[page.key] && !value(m, page.key)) return { text: "Texto de ejemplo", color: "orange" as const }
  return { text: "Editada", color: "green" as const }
}

const PagesPage = () => {
  const [region, setRegion] = useState<{ id: string; metadata: Metadata }>()
  const [failed, setFailed] = useState("")
  const [params, setParams] = useSearchParams()
  const page = PAGES.find((p) => p.slug === params.get("pagina"))

  useEffect(() => {
    fetch("/admin/regions?fields=id,metadata,*countries&limit=100", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then(({ regions }) => {
        const found = regions.find((r: any) => r.countries?.some((c: any) => c.iso_2 === "ar"))
        if (found) setRegion({ id: found.id, metadata: found.metadata ?? {} })
        else setFailed("No hay una región con Argentina. Creala en Ajustes > Regiones.")
      })
      .catch(() => setFailed("No se pudieron cargar las páginas. Recargá."))
  }, [])

  // Un campo vacío borra la clave; el resto de la metadata no se toca.
  const save = async (changes: Record<string, string>) => {
    const res = await fetch(`/admin/regions/${region!.id}`, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ metadata: changes }),
    }).catch(() => null)
    if (!res?.ok) {
      toast.error("No se pudo guardar")
      return false
    }
    setRegion({ id: region!.id, metadata: { ...region!.metadata, ...changes } })
    toast.success("Guardado. La tienda lo muestra en un minuto.")
    return true
  }

  if (page && region) {
    return <Editor key={page.slug} page={page} metadata={region.metadata} onBack={() => setParams({})} onSave={save} />
  }

  return (
    <Container className="divide-y p-0">
      <div className="px-6 py-4">
        <Heading level="h1">Páginas</Heading>
        <Text size="small" className="text-ui-fg-subtle">Los textos que aparecen en el pie de la tienda.</Text>
      </div>
      <Text size="small" className="px-6 py-3 text-ui-fg-subtle">
        {failed || "Automática: parte del texto sale de la configuración de la tienda. Oculta: no aparece en el pie ni se puede visitar."}
      </Text>
      {region && (
        <ul className="divide-y">
          {PAGES.map((p) => (
            <li key={p.slug} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-6 py-3">
              <div className="min-w-0 flex-[1_1_200px]">
                <Text size="small" weight="plus">{p.title}</Text>
                <Text size="small" className="text-ui-fg-subtle">/{p.slug}</Text>
              </div>
              <StatusBadge color={badge(p, region.metadata).color}>{badge(p, region.metadata).text}</StatusBadge>
              <Button variant="secondary" size="small" aria-label={`Editar ${p.title}`} onClick={() => setParams({ pagina: p.slug })}>
                Editar
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Páginas",
  icon: DocumentText,
  rank: 4,
})

export default PagesPage
