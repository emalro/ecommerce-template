import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Share } from "@medusajs/icons"
import { Button, Container, Heading, Input, Label, Text, toast } from "@medusajs/ui"
import { FormEvent, useEffect, useState } from "react"
import { isGaId, isPixelId, isUsername, SOCIAL, socialLinks } from "../../../../lib/store-menu"
import { useRegionMetadata } from "../../../lib/region-metadata"

type Field = { key: string; label: string; hint?: string; placeholder: string; valid: (v: string) => boolean; error: string }

const SOCIAL_FIELDS: Field[] = SOCIAL.map(({ key, label }) => ({
  key,
  label,
  hint: "Solo el usuario, sin @",
  placeholder: "tutienda",
  valid: isUsername,
  error: "Solo el usuario: letras, números, puntos o guiones",
}))

const CODE_FIELDS: Field[] = [
  { key: "ga_id", label: "Google Analytics", hint: "ID de medición", placeholder: "G-XXXXXXXXXX", valid: isGaId, error: "Tiene la forma G-XXXXXXXXXX" },
  { key: "meta_pixel_id", label: "Píxel de Meta", hint: "Solo números", placeholder: "123456789012345", valid: isPixelId, error: "Son solo números" },
]

const FIELDS = [...SOCIAL_FIELDS, ...CODE_FIELDS]

const SocialPage = () => {
  const { region, failed, save } = useRegionMetadata()
  const [values, setValues] = useState<Record<string, string>>()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (region) setValues(Object.fromEntries(FIELDS.map((f) => [f.key, String(region.metadata[f.key] ?? "")])))
  }, [region])

  if (!values) {
    return (
      <Container>
        <Text>{failed || "Cargando..."}</Text>
      </Container>
    )
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const clean = Object.fromEntries(FIELDS.map((f) => [f.key, values[f.key].trim()]))
    const found = Object.fromEntries(FIELDS.filter((f) => clean[f.key] && !f.valid(clean[f.key])).map((f) => [f.key, f.error]))
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) return document.getElementById(first)?.focus()
    setSaving(true)
    const ok = await save(clean)
    setSaving(false)
    if (ok) toast.success("Guardado. La tienda lo muestra en un minuto.")
    else toast.error("No se pudo guardar")
  }

  const input = ({ key, label, hint, placeholder }: Field) => (
    <div key={key} className="flex flex-col gap-1">
      <Label htmlFor={key} size="small" weight="plus">{label}</Label>
      <Input
        id={key}
        placeholder={placeholder}
        value={values[key]}
        aria-invalid={!!errors[key]}
        aria-describedby={`${key}-note`}
        onChange={(e) => setValues({ ...values, [key]: e.target.value })}
      />
      <Text id={`${key}-note`} size="small" className={errors[key] ? "text-ui-fg-error" : "text-ui-fg-subtle"}>
        {errors[key] ?? hint}
      </Text>
    </div>
  )

  const card = (title: string, hint: string) => (
    <div className="px-6 py-4">
      <Heading level="h2">{title}</Heading>
      <Text size="small" className="text-ui-fg-subtle">{hint}</Text>
    </div>
  )

  const links = socialLinks(values)

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <Container className="flex flex-wrap items-center justify-between gap-3 p-6">
        <div>
          <Heading>Redes y medición</Heading>
          <Text size="small" className="text-ui-fg-subtle">Tus redes en el pie de la tienda y los códigos para medir visitas.</Text>
        </div>
        <Button size="small" type="submit" isLoading={saving}>Guardar cambios</Button>
      </Container>

      <Container className="divide-y p-0">
        {card("Redes sociales", "Las que dejes vacías no se muestran. El WhatsApp se sigue cargando en Apariencia y ventas.")}
        <div className="grid grid-cols-1 gap-4 px-6 py-4 md:grid-cols-2">{SOCIAL_FIELDS.map(input)}</div>
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-subtle">Así se ve en el pie</Text>
          <div className="bg-ui-bg-subtle mt-1 flex flex-wrap gap-4 rounded-md border px-4 py-3">
            {links.length ? (
              links.map((l) => <Text key={l.label} size="small" className="underline">{l.label}</Text>)
            ) : (
              <Text size="small">Sin redes cargadas.</Text>
            )}
          </div>
        </div>
      </Container>

      <Container className="divide-y p-0">
        {card("Medición de visitas", "Son códigos públicos, no contraseñas. Vacío significa que no se mide nada.")}
        <div className="grid grid-cols-1 gap-4 px-6 py-4 md:grid-cols-2">{CODE_FIELDS.map(input)}</div>
      </Container>

      <Container className="divide-y p-0">
        {card("Aviso de cookies", "Aparece solo si cargás algún código. Hasta que el comprador acepta, no se mide nada.")}
        <div className="px-6 py-4">
          <Text size="small">
            {values.ga_id.trim() || values.meta_pixel_id.trim()
              ? "La tienda muestra: “Usamos cookies para medir las visitas” con los botones Rechazar y Aceptar. Mencionalo en tu Política de privacidad."
              : "Hoy no se muestra."}
          </Text>
        </div>
      </Container>
    </form>
  )
}

export const config = defineRouteConfig({ label: "Redes y medición", icon: Share, rank: 6 })

export default SocialPage
