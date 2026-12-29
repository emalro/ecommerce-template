import { defineRouteConfig } from "@medusajs/admin-sdk"
import { ArrowUpTray } from "@medusajs/icons"
import { Button, Container, Heading, Input, Label, Table, Text, toast, usePrompt } from "@medusajs/ui"
import { useState } from "react"

type Preview = {
  errors: { row: number; message: string }[]
  products: { title: string; category: string; variants: { price: number; stock: number }[] }[]
  skipped: string[]
  newCategories: string[]
  created?: number
}

const TEMPLATE = [
  "nombre;categoria;marca;descripcion;talle;color;precio;stock;peso;foto",
  "Remera lisa;Remeras;Mi marca;Algodón peinado;S;Azul;12.500;5;200;remera-azul.jpg|remera-azul-espalda.jpg",
  "Remera lisa;;;;M;Azul;12.500;3;200;",
  "Remera lisa;;;;M;Negro;12.500;4;200;remera-negra.jpg",
].join("\r\n")

const money = (value: number) => value.toLocaleString("es-AR", { style: "currency", currency: "ARS" })

// Excel suele guardar el CSV en Windows-1252: si UTF-8 falla, se lee así.
const read = async (file: File) => {
  const bytes = await file.arrayBuffer()
  const text = new TextDecoder().decode(bytes)
  return text.includes("\uFFFD") ? new TextDecoder("windows-1252").decode(bytes) : text
}

const post = async (csv: string, photos: Record<string, string>, confirm: boolean): Promise<Preview> => {
  const res = await fetch("/admin/bulk-import", {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ csv, photos, confirm }),
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.message ?? "No se pudo procesar el archivo")
  return data
}

const upload = async (file: File): Promise<string> => {
  const form = new FormData()
  form.append("files", file)
  const res = await fetch("/admin/uploads", { method: "POST", credentials: "include", body: form })
  if (!res.ok) throw new Error(`No se pudo subir la foto ${file.name}`)
  return (await res.json()).files[0].url
}

const BulkImportPage = () => {
  const [sheet, setSheet] = useState<File>()
  const [files, setFiles] = useState<File[]>([])
  const [preview, setPreview] = useState<Preview>()
  const [busy, setBusy] = useState("")
  const prompt = usePrompt()

  const names = () => Object.fromEntries(files.map((f) => [f.name, ""]))

  const run = async (label: string, task: () => Promise<void>) => {
    setBusy(label)
    try {
      await task()
    } catch (error) {
      toast.error((error as Error).message)
    }
    setBusy("")
  }

  const check = () =>
    run("Revisando...", async () => setPreview(await post(await read(sheet!), names(), false)))

  const load = async () => {
    const confirmed = await prompt({
      title: `Cargar ${preview!.products.length} productos`,
      description: "Se publican en la tienda apenas termina la carga.",
      confirmText: "Cargar productos",
      cancelText: "Cancelar",
      variant: "confirmation",
    })
    if (!confirmed) return
    await run("Cargando. No cierres esta página...", async () => {
      const csv = await read(sheet!)
      const used = csv.toLowerCase()
      const photos = names()
      // Solo se suben las fotos que la planilla nombra.
      for (const file of files.filter((f) => used.includes(f.name.toLowerCase()))) {
        photos[file.name] = await upload(file)
      }
      const result = await post(csv, photos, true)
      setPreview(result)
      if (result.created !== undefined) toast.success(`Se cargaron ${result.created} productos`)
    })
  }

  const template = () => {
    const link = document.createElement("a")
    // El BOM hace que Excel muestre bien los acentos.
    link.href = URL.createObjectURL(new Blob(["\uFEFF" + TEMPLATE], { type: "text/csv" }))
    link.download = "plantilla-productos.csv"
    link.click()
    URL.revokeObjectURL(link.href)
  }

  return (
    <Container className="p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <Heading level="h1">Carga masiva</Heading>
        <Button size="small" variant="secondary" onClick={template}>
          Descargar plantilla
        </Button>
      </div>
      <div className="border-ui-border-base flex flex-col gap-4 border-t px-6 py-4">
        <Text size="small">
          Una fila por cada talle y color; las filas con el mismo nombre forman un producto. En "foto" va el nombre del
          archivo, y varias fotos se separan con |. El peso va en gramos.
        </Text>
        <div className="flex flex-col gap-1">
          <Label htmlFor="sheet">Planilla (CSV)</Label>
          <Input
            id="sheet"
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => {
              setSheet(e.target.files?.[0])
              setPreview(undefined)
            }}
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="photos">Fotos (podés elegir varias)</Label>
          <Input
            id="photos"
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => {
              setFiles([...(e.target.files ?? [])])
              setPreview(undefined)
            }}
          />
        </div>
        <div className="flex items-center gap-3">
          <Button size="small" onClick={check} disabled={!sheet || !!busy}>
            Revisar
          </Button>
          {busy && <Text size="small">{busy}</Text>}
        </div>
      </div>

      {preview && preview.errors.length > 0 && (
        <div className="border-ui-border-base border-t px-6 py-4" role="alert">
          <Heading level="h2">Corregí estos errores ({preview.errors.length}) y volvé a revisar</Heading>
          <ul className="txt-small text-ui-fg-error mt-2">
            {preview.errors.slice(0, 30).map((e, i) => (
              <li key={i}>
                Fila {e.row}: {e.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {preview && preview.errors.length === 0 && (
        <div className="border-ui-border-base flex flex-col gap-3 border-t px-6 py-4">
          <Heading level="h2">
            {preview.created !== undefined
              ? `Cargados: ${preview.created}`
              : `Listos para cargar: ${preview.products.length}`}
          </Heading>
          {preview.skipped.length > 0 && (
            <Text size="small">Ya existen y no se tocan: {preview.skipped.join(", ")}.</Text>
          )}
          {preview.newCategories.length > 0 && (
            <Text size="small">Categorías nuevas: {preview.newCategories.join(", ")}.</Text>
          )}
          {preview.products.length > 0 && (
            <Table>
              <Table.Header>
                <Table.Row>
                  {["Producto", "Categoría", "Variantes", "Precio desde", "Stock total"].map((h) => (
                    <Table.HeaderCell key={h}>{h}</Table.HeaderCell>
                  ))}
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {preview.products.slice(0, 50).map((p) => (
                  <Table.Row key={p.title}>
                    <Table.Cell>{p.title}</Table.Cell>
                    <Table.Cell>{p.category}</Table.Cell>
                    <Table.Cell>{p.variants.length}</Table.Cell>
                    <Table.Cell>{money(Math.min(...p.variants.map((v) => v.price)))}</Table.Cell>
                    <Table.Cell>{p.variants.reduce((sum, v) => sum + v.stock, 0)}</Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table>
          )}
          {preview.created === undefined && preview.products.length > 0 && (
            <div>
              <Button size="small" onClick={load} disabled={!!busy}>
                Cargar productos
              </Button>
            </div>
          )}
        </div>
      )}
    </Container>
  )
}

export const config = defineRouteConfig({ label: "Carga masiva", icon: ArrowUpTray, nested: "/products", rank: 1 })

export default BulkImportPage
