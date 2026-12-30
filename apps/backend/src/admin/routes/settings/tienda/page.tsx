import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Button, Checkbox, Container, Heading, Input, Label, Tabs, Text, Textarea, toast } from "@medusajs/ui"
import { FormEvent, useEffect, useState } from "react"
import { Field, SECTIONS, TABS, validateStore } from "../../../../lib/store-form"
import ImageField, { Pending, uploadPhoto } from "../../tienda/campanas/image-field"

const FIELDS = SECTIONS.flatMap((section) => section.fields)
const PHOTOS = { hero_image: "desktop", hero_image_mobile: "mobile" } as const
type PhotoKey = keyof typeof PHOTOS

const StoreSettingsPage = () => {
  const [regionId, setRegionId] = useState<string>()
  const [values, setValues] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [failed, setFailed] = useState("")
  const [saving, setSaving] = useState(false)
  const [tab, setTab] = useState<string>(TABS[0])
  const [photos, setPhotos] = useState<Partial<Record<PhotoKey, Pending>>>({})
  const [storefront, setStorefront] = useState("")

  useEffect(() => {
    fetch("/admin/storefront", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then(({ url }) => setStorefront(String(url).replace(/\/$/, "")))
      .catch(() => {}) // sin la dirección solo falta el botón "Ver tienda"
    fetch("/admin/regions?fields=id,metadata,*countries&limit=100", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then(({ regions }) => {
        const region = regions.find((r: any) => r.countries?.some((c: any) => c.iso_2 === "ar"))
        if (!region) {
          setFailed("No hay una región con Argentina. Creala en Ajustes > Regiones.")
          return
        }
        setValues(
          Object.fromEntries(FIELDS.map((f) => [f.key, String(region.metadata?.[f.key] ?? "")]))
        )
        setRegionId(region.id)
      })
      .catch(() => setFailed("No se pudieron cargar los ajustes."))
  }, [])

  const set = (key: string, value: string) => setValues((v) => ({ ...v, [key]: value }))

  const setPhoto = (key: PhotoKey, photo?: Pending) =>
    setPhotos((all) => {
      const old = all[key]
      if (old && old.url !== photo?.url) URL.revokeObjectURL(old.url)
      return { ...all, [key]: photo }
    })

  // Sin recorte: un logo cortado no sirve.
  const uploadLogo = async (file?: File) => {
    if (!file) return
    if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 2 * 1024 * 1024) {
      toast.error("Usá un PNG, JPG o WebP de hasta 2 MB")
      return
    }
    const form = new FormData()
    form.append("files", file)
    const res = await fetch("/admin/uploads", { method: "POST", credentials: "include", body: form }).catch(() => null)
    if (!res?.ok) {
      toast.error("No se pudo subir el logo")
      return
    }
    set("store_logo", (await res.json()).files[0].url)
    toast.success("Logo subido. Falta guardar los cambios.")
  }

  // Las rutas como /portada.jpg están en la tienda, no en el panel.
  const shown = (url?: string) => (url?.startsWith("/") ? storefront + url : url)

  const save = async (event: FormEvent) => {
    event.preventDefault()
    const found = validateStore(values)
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      setTab(SECTIONS.find((s) => s.fields.some((f) => f.key === first))!.tab)
      // El campo recién se puede enfocar cuando su pestaña está a la vista.
      setTimeout(() => document.getElementById(first)?.focus())
      return
    }
    setSaving(true)
    const next = { ...values }
    try {
      for (const key of Object.keys(PHOTOS) as PhotoKey[]) {
        const photo = photos[key]
        if (!photo) continue
        next[key] = await uploadPhoto(photo, PHOTOS[key])
        set(key, next[key])
        setPhoto(key)
      }
    } catch (error) {
      setSaving(false)
      toast.error((error as Error).message)
      return
    }
    // Un campo vacío borra la clave; el resto de la metadata no se toca.
    const metadata = Object.fromEntries(
      FIELDS.map((f) => [f.key, (next[f.key] ?? "").trim()])
    )
    const res = await fetch(`/admin/regions/${regionId}`, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ metadata }),
    }).catch(() => null)
    setSaving(false)
    if (res?.ok) toast.success("Guardado. La tienda lo muestra en un minuto.")
    else toast.error("No se pudo guardar")
  }

  const input = ({ key, label, kind, hint, defaultOn }: Field) => {
    if (kind === "image") {
      const photoKey = key as PhotoKey
      return (
        <div key={key} id={key} className="md:col-span-2">
          <ImageField
            size={PHOTOS[photoKey]}
            background={values.accent_color || "#7a1f4d"}
            label={label}
            content={{
              title: values.hero_title || values.store_name,
              text: values.hero_subtitle,
              button: values.hero_button,
            }}
            photo={photos[photoKey]}
            value={shown(values[key])}
            fallback={
              photoKey === "hero_image_mobile"
                ? { photo: photos.hero_image, value: shown(values.hero_image) }
                : undefined
            }
            empty={
              photoKey === "hero_image"
                ? "Sin foto se usa un fondo de color."
                : "Sin foto propia, usa la de escritorio recortada a los costados."
            }
            onPhoto={(photo) => setPhoto(photoKey, photo)}
            onRemove={() => set(key, "")}
          />
          {errors[key] && <Text size="small" className="text-ui-fg-error">{errors[key]}</Text>}
        </div>
      )
    }
    if (kind === "logo") {
      return (
        <div key={key} className="flex flex-col gap-2 md:col-span-2">
          <Label htmlFor={key} size="small">{label}</Label>
          {values[key] && <img src={values[key]} alt="Logo actual" className="max-h-16 max-w-64 self-start" />}
          <input id={key} type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => uploadLogo(e.target.files?.[0])} />
          {values[key] && (
            <Button type="button" size="small" variant="secondary" className="self-start" onClick={() => set(key, "")}>
              Quitar logo
            </Button>
          )}
          <Text size="small" className={errors[key] ? "text-ui-fg-error" : "text-ui-fg-subtle"}>{errors[key] || hint}</Text>
        </div>
      )
    }
    if (kind === "boolean") {
      return (
        <div key={key} className="flex items-center gap-2">
          <Checkbox
            id={key}
            checked={defaultOn ? values[key] !== "false" : values[key] === "true"}
            onCheckedChange={(on) => set(key, on === true ? "true" : "false")}
          />
          <Label htmlFor={key}>{label}</Label>
        </div>
      )
    }
    const note = errors[key] || hint
    if (kind === "textarea") {
      return (
        <div key={key} className="flex flex-col gap-1 md:col-span-2">
          <Label htmlFor={key} size="small">
            {label}
          </Label>
          <Textarea
            id={key}
            rows={5}
            value={values[key] ?? ""}
            aria-describedby={`${key}-note`}
            onChange={(e) => set(key, e.target.value)}
          />
          <Text id={`${key}-note`} size="small" className="text-ui-fg-subtle">
            {hint}
          </Text>
        </div>
      )
    }
    return (
      <div key={key} className="flex flex-col gap-1">
        <Label htmlFor={key} size="small">
          {label}
        </Label>
        <div className="flex items-center gap-2">
          <Input
            id={key}
            className="flex-1"
            inputMode={kind === "number" || kind === "cbu" ? "numeric" : undefined}
            value={values[key] ?? ""}
            aria-invalid={!!errors[key]}
            aria-describedby={note ? `${key}-note` : undefined}
            onChange={(e) => set(key, e.target.value)}
          />
          {kind === "color" && (
            <input
              type="color"
              aria-label="Elegir color"
              className="h-8 w-10 cursor-pointer"
              value={/^#[0-9a-f]{6}$/i.test(values[key] ?? "") ? values[key] : "#7a1f4d"}
              onChange={(e) => set(key, e.target.value)}
            />
          )}
        </div>
        {note && (
          <Text id={`${key}-note`} size="small" className={errors[key] ? "text-ui-fg-error" : "text-ui-fg-subtle"}>
            {note}
          </Text>
        )}
      </div>
    )
  }

  if (failed || !regionId) {
    return (
      <Container>
        <Text>{failed || "Cargando..."}</Text>
      </Container>
    )
  }

  return (
    <Container className="p-0">
      <form onSubmit={save} noValidate>
        <Heading level="h1" className="px-6 py-4">Apariencia y ventas</Heading>
        <Tabs value={tab} onValueChange={setTab}>
          <Tabs.List className="flex-wrap border-ui-border-base border-y px-6 py-2">
            {TABS.map((name) => (
              <Tabs.Trigger key={name} value={name} type="button">
                {name}
              </Tabs.Trigger>
            ))}
          </Tabs.List>
          {TABS.map((name) => (
            <Tabs.Content key={name} value={name} className="divide-y">
              {SECTIONS.filter((section) => section.tab === name).map((section) => (
                <section key={section.title} className="flex flex-col gap-4 px-6 py-5">
                  <div>
                    <Heading level="h2">{section.title}</Heading>
                    {section.hint && (
                      <Text size="small" className="text-ui-fg-subtle">
                        {section.hint}
                      </Text>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">{section.fields.map(input)}</div>
                </section>
              ))}
            </Tabs.Content>
          ))}
        </Tabs>
        <div className="bg-ui-bg-base border-ui-border-base sticky bottom-0 flex flex-wrap justify-end gap-3 rounded-b-lg border-t px-6 py-3">
          {storefront && (
            <Button size="small" variant="secondary" asChild>
              <a href={storefront} target="_blank" rel="noreferrer">Ver tienda</a>
            </Button>
          )}
          <Button size="small" type="submit" isLoading={saving}>
            Guardar cambios
          </Button>
        </div>
      </form>
    </Container>
  )
}

export const config = defineRouteConfig({ label: "Apariencia y ventas" })

export default StoreSettingsPage
