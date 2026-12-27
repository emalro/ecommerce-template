import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Button, Checkbox, Container, Heading, Input, Label, Text, Textarea, toast } from "@medusajs/ui"
import { FormEvent, useEffect, useState } from "react"
import { Field, SECTIONS, validateStore } from "../../../../lib/store-form"

const FIELDS = SECTIONS.flatMap((section) => section.fields)

const StoreSettingsPage = () => {
  const [regionId, setRegionId] = useState<string>()
  const [values, setValues] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [failed, setFailed] = useState("")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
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

  const save = async (event: FormEvent) => {
    event.preventDefault()
    const found = validateStore(values)
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      document.getElementById(first)?.focus()
      return
    }
    setSaving(true)
    // Un campo vacío borra la clave; el resto de la metadata no se toca.
    const metadata = Object.fromEntries(
      FIELDS.map((f) => [f.key, (values[f.key] ?? "").trim()])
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

  const input = ({ key, label, kind, hint }: Field) => {
    if (kind === "boolean") {
      return (
        <div key={key} className="flex items-center gap-2">
          <Checkbox
            id={key}
            checked={values[key] === "true"}
            onCheckedChange={(on) => set(key, on === true ? "true" : "")}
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
        <div className="flex items-center justify-between gap-4 px-6 py-4">
          <Heading level="h1">Tienda online</Heading>
          <Button size="small" type="submit" isLoading={saving}>
            Guardar cambios
          </Button>
        </div>
        {SECTIONS.map((section) => (
          <section key={section.title} className="border-ui-border-base flex flex-col gap-4 border-t px-6 py-5">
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
      </form>
    </Container>
  )
}

export const config = defineRouteConfig({ label: "Tienda online" })

export default StoreSettingsPage
