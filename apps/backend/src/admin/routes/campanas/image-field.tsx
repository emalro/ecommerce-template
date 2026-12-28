import { Button, Label, Text, toast } from "@medusajs/ui"
import { PointerEvent, useEffect, useRef, useState } from "react"
import { cropRect, MAX_UPLOAD_MB, SIZES } from "../../../lib/crop"

type Source = { el: HTMLImageElement; url: string }

type Props = {
  id: string
  label: string
  size: keyof typeof SIZES
  value?: string | null
  empty: string
  onChange: (url: string | null) => void
  onBusy: (busy: boolean) => void
}

const TYPES = ["image/jpeg", "image/png", "image/webp"]

const ImageField = ({ id, label, size, value, empty, onChange, onBusy }: Props) => {
  const out = SIZES[size]
  const [source, setSource] = useState<Source>()
  const [view, setView] = useState({ zoom: 1, x: 0.5, y: 0.5 })
  const [uploading, setUploading] = useState(false)
  const drag = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => () => void (source && URL.revokeObjectURL(source.url)), [source])

  const pick = (input: HTMLInputElement) => {
    const file = input.files?.[0]
    input.value = ""
    if (!file) return
    if (!TYPES.includes(file.type)) return toast.error("Usá una foto JPG, PNG o WebP")
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
      return toast.error(`La foto pesa más de ${MAX_UPLOAD_MB} MB`)
    }
    const url = URL.createObjectURL(file)
    const el = new Image()
    el.onload = () => {
      setView({ zoom: 1, x: 0.5, y: 0.5 })
      setSource({ el, url })
    }
    el.onerror = () => {
      URL.revokeObjectURL(url)
      toast.error("No se pudo leer la foto")
    }
    el.src = url
  }

  const rect = source && cropRect(source.el, out, view.zoom, view.x, view.y)

  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current || !source || !rect) return
    const scale = rect.width / event.currentTarget.clientWidth
    const dx = (event.clientX - drag.current.x) * scale
    const dy = (event.clientY - drag.current.y) * scale
    drag.current = { x: event.clientX, y: event.clientY }
    const shift = (from: number, delta: number, free: number) =>
      free > 0 ? Math.min(1, Math.max(0, from - delta / free)) : from
    setView((v) => ({
      ...v,
      x: shift(v.x, dx, source.el.width - rect.width),
      y: shift(v.y, dy, source.el.height - rect.height),
    }))
  }

  // shortcut: la foto se sube al aceptar el recorte; si después no se guarda la campaña, queda el archivo sin usar.
  const upload = async () => {
    const canvas = document.createElement("canvas")
    canvas.width = out.width
    canvas.height = out.height
    const context = canvas.getContext("2d")!
    context.fillStyle = "#ffffff" // JPG no tiene transparencia
    context.fillRect(0, 0, out.width, out.height)
    context.drawImage(source!.el, rect!.x, rect!.y, rect!.width, rect!.height, 0, 0, out.width, out.height)
    setUploading(true)
    onBusy(true)
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85))
    const form = new FormData()
    if (blob) form.append("files", blob, `portada-${size}.jpg`)
    const res = await fetch("/admin/uploads", { method: "POST", credentials: "include", body: form }).catch(() => null)
    if (res?.ok) {
      const { files } = await res.json()
      onChange(files[0].url)
      setSource(undefined)
    } else toast.error("No se pudo subir la foto")
    setUploading(false)
    onBusy(false)
  }

  const slider = (name: string, key: "zoom" | "x" | "y", max: number) => (
    <label className="flex items-center gap-2 txt-small">
      <span className="w-20">{name}</span>
      <input
        type="range"
        className="flex-1"
        min={key === "zoom" ? 1 : 0}
        max={max}
        step={0.01}
        value={view[key]}
        onChange={(e) => setView((v) => ({ ...v, [key]: Number(e.target.value) }))}
      />
    </label>
  )

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Text size="small" className="text-ui-fg-subtle">
        {out.width} × {out.height} px. JPG, PNG o WebP de hasta {MAX_UPLOAD_MB} MB.
      </Text>
      {source && rect ? (
        <>
          <div
            className="relative w-full cursor-move touch-none select-none overflow-hidden rounded-md"
            style={{ aspectRatio: `${out.width} / ${out.height}`, maxWidth: size === "mobile" ? 390 : undefined }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              drag.current = { x: e.clientX, y: e.clientY }
            }}
            onPointerMove={move}
            onPointerUp={() => (drag.current = null)}
          >
            <img
              src={source.url}
              alt="Recorte de la foto"
              draggable={false}
              className="absolute max-w-none"
              style={{
                width: `${(source.el.width / rect.width) * 100}%`,
                left: `${(-rect.x / rect.width) * 100}%`,
                top: `${(-rect.y / rect.height) * 100}%`,
              }}
            />
          </div>
          <Text size="small" className="text-ui-fg-subtle">
            Arrastrá la foto para elegir la parte que se ve. Dejá lo importante en el centro: según la pantalla
            se recortan los bordes, el texto va a la izquierda
            {size === "desktop" ? " y las tarjetas de la portada tapan la parte de abajo." : "."}
          </Text>
          {slider("Zoom", "zoom", 3)}
          {slider("Horizontal", "x", 1)}
          {slider("Vertical", "y", 1)}
          {rect.width < out.width && (
            <Text size="small" className="text-ui-fg-error">
              El recorte tiene {Math.round(rect.width)} px de ancho: se va a ver borroso. Bajá el zoom o usá una
              foto más grande.
            </Text>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="small" isLoading={uploading} onClick={upload}>Usar este recorte</Button>
            <Button type="button" size="small" variant="secondary" onClick={() => setSource(undefined)}>Descartar</Button>
          </div>
        </>
      ) : (
        <>
          {value ? (
            <img
              src={value}
              alt=""
              className="w-full rounded-md object-cover"
              style={{ aspectRatio: `${out.width} / ${out.height}`, maxWidth: size === "mobile" ? 260 : undefined }}
            />
          ) : (
            <Text size="small" className="text-ui-fg-subtle">{empty}</Text>
          )}
        </>
      )}
      <div className="flex flex-wrap gap-2">
        <input id={id} type="file" accept={TYPES.join(",")} className="txt-small" onChange={(e) => pick(e.target)} />
        {value && !source && (
          <Button type="button" variant="secondary" size="small" onClick={() => onChange(null)}>Quitar foto</Button>
        )}
      </div>
    </div>
  )
}

export default ImageField
