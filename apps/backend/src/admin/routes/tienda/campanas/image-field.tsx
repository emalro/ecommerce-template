import { Button, Text, toast } from "@medusajs/ui"
import { DragEvent, PointerEvent, useRef, useState } from "react"
import { cropRect, MAX_UPLOAD_MB, SIZES } from "../../../../lib/crop"

type Size = keyof typeof SIZES

/** Foto elegida y todavía sin subir: el recorte se aplica al guardar la campaña. */
export type Pending = { el: HTMLImageElement; url: string; zoom: number; x: number; y: number }

export type Content = {
  title: string
  text?: string | null
  button?: string | null
  countdown?: string
  imageOnly?: boolean
}

const TYPES = ["image/jpeg", "image/png", "image/webp"]

export const readPhoto = (file: File | undefined, done: (photo: Pending) => void) => {
  if (!file) return
  if (!TYPES.includes(file.type)) return toast.error("Usá una foto JPG, PNG o WebP")
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) return toast.error(`La foto pesa más de ${MAX_UPLOAD_MB} MB`)
  const url = URL.createObjectURL(file)
  const el = new Image()
  el.onload = () => done({ el, url, zoom: 1, x: 0.5, y: 0.5 })
  el.onerror = () => {
    URL.revokeObjectURL(url)
    toast.error("No se pudo leer la foto")
  }
  el.src = url
}

const rectOf = (photo: Pending, size: Size) => cropRect(photo.el, SIZES[size], photo.zoom, photo.x, photo.y)

/** Recorta, redimensiona y sube. Devuelve la dirección de la foto final. */
export const uploadPhoto = async (photo: Pending, size: Size): Promise<string> => {
  const out = SIZES[size]
  const rect = rectOf(photo, size)
  const canvas = document.createElement("canvas")
  canvas.width = out.width
  canvas.height = out.height
  const context = canvas.getContext("2d")!
  context.fillStyle = "#ffffff" // JPG no tiene transparencia
  context.fillRect(0, 0, out.width, out.height)
  context.drawImage(photo.el, rect.x, rect.y, rect.width, rect.height, 0, 0, out.width, out.height)
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85))
  if (!blob) throw new Error("No se pudo preparar la foto")
  const form = new FormData()
  form.append("files", blob, `campana-${size}.jpg`)
  const res = await fetch("/admin/uploads", { method: "POST", credentials: "include", body: form })
  if (!res.ok) throw new Error("No se pudo subir la foto")
  return (await res.json()).files[0].url
}

// Medidas del carrusel de la tienda, en % del ancho del cuadro, para que la vista previa quede a escala.
const LAYOUT = {
  desktop: { ratio: "1440 / 380", title: 3.3, text: 1.4, gap: 0.8, side: 5.5, height: "76%", max: undefined },
  mobile: { ratio: "390 / 280", title: 7.2, text: 4.1, gap: 3, side: 6, height: "79%", max: 390 },
  card: { ratio: "600 / 900", title: 8, text: 6, gap: 3, side: 7, height: "100%", max: 240 },
}

/** Foto sin subir ubicada como quedará: primero su recorte y, si es prestada, centrada en el cuadro. */
const Photo = ({ photo, crop, frame }: { photo: Pending; crop: Size; frame: Size }) => {
  const own = rectOf(photo, crop)
  const inner = cropRect(own, crop === frame ? SIZES[crop] : { width: 390, height: 280 })
  return (
    <img
      src={photo.url}
      alt=""
      draggable={false}
      className="absolute max-w-none"
      style={{
        width: `${(photo.el.width / inner.width) * 100}%`,
        left: `${(-(own.x + inner.x) / inner.width) * 100}%`,
        top: `${(-(own.y + inner.y) / inner.height) * 100}%`,
      }}
    />
  )
}

type Props = {
  size: Size
  label: string
  content: Content
  photo?: Pending
  value?: string | null
  /** La foto de escritorio, para mostrar cómo la usa el celular cuando no tiene una propia. */
  fallback?: { photo?: Pending; value?: string | null }
  empty: string
  /** Fondo cuando no hay foto, igual al que usa la tienda. */
  background?: string
  onPhoto: (photo?: Pending) => void
  onRemove: () => void
}

const ImageField = ({ size, label, content, photo, value, fallback, empty, background = "#1f355c", onPhoto, onRemove }: Props) => {
  const out = SIZES[size]
  const layout = LAYOUT[size]
  const drag = useRef<{ x: number; y: number } | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)

  const rect = photo && rectOf(photo, size)
  const free = photo && rect ? { x: photo.el.width - rect.width, y: photo.el.height - rect.height } : { x: 0, y: 0 }
  const borrowed = !photo && !value && (fallback?.photo || fallback?.value)
  const saved = value || (borrowed ? fallback?.value : null)
  const hasImage = !!(photo || value || borrowed)

  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current || !photo || !rect) return
    const scale = rect.width / event.currentTarget.clientWidth
    const dx = (event.clientX - drag.current.x) * scale
    const dy = (event.clientY - drag.current.y) * scale
    drag.current = { x: event.clientX, y: event.clientY }
    const shift = (from: number, delta: number, room: number) =>
      room > 0 ? Math.min(1, Math.max(0, from - delta / room)) : from
    onPhoto({ ...photo, x: shift(photo.x, dx, free.x), y: shift(photo.y, dy, free.y) })
  }

  const drop = (event: DragEvent) => {
    event.preventDefault()
    setOver(false)
    readPhoto(event.dataTransfer.files[0], onPhoto)
  }

  const slider = (name: string, key: "zoom" | "x" | "y", disabled = false) => (
    <label className="flex flex-1 basis-40 items-center gap-2 txt-small">
      <span>{name}</span>
      <input
        type="range"
        className="min-w-0 flex-1 disabled:opacity-40"
        min={key === "zoom" ? 1 : 0}
        max={key === "zoom" ? 3 : 1}
        step={0.01}
        value={photo![key]}
        disabled={disabled}
        onChange={(e) => onPhoto({ ...photo!, [key]: Number(e.target.value) })}
      />
    </label>
  )

  return (
    <div className="flex flex-col gap-2" style={{ maxWidth: layout.max }}>
      <div>
        <Text size="small" weight="plus">{label}</Text>
        <Text size="small" className="text-ui-fg-subtle">
          {out.width} × {out.height} px. JPG, PNG o WebP de hasta {MAX_UPLOAD_MB} MB.
        </Text>
      </div>
      <div
        className={`relative w-full select-none overflow-hidden rounded-md text-white ${
          photo ? "cursor-grab touch-none active:cursor-grabbing" : ""
        } ${over ? "outline outline-2 outline-offset-2 outline-ui-fg-interactive" : ""}`}
        style={{ aspectRatio: layout.ratio, background, containerType: "inline-size" }}
        onPointerDown={(e) => {
          if (!photo) return
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { x: e.clientX, y: e.clientY }
        }}
        onPointerMove={move}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
      >
        {photo ? (
          <Photo photo={photo} crop={size} frame={size} />
        ) : borrowed && fallback?.photo ? (
          <Photo photo={fallback.photo} crop="desktop" frame={size} />
        ) : (
          saved && <img src={saved} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" />
        )}
        {hasImage && !content.imageOnly && (
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                size === "card"
                  ? "linear-gradient(transparent 40%, rgba(0,0,0,.75))"
                  : "linear-gradient(to right, rgba(0,0,0,.65), rgba(0,0,0,.15))",
            }}
          />
        )}
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 flex flex-col items-start ${
            size === "card" ? "justify-end" : "justify-center"
          } ${content.imageOnly ? "hidden" : ""}`}
          style={{
            height: layout.height,
            padding: size === "card" ? `${layout.side}cqw` : `0 ${layout.side}cqw`,
            gap: `${layout.gap}cqw`,
          }}
        >
          <span className="font-semibold leading-tight" style={{ fontSize: `${layout.title}cqw`, maxWidth: "90%" }}>
            {content.title || "Título"}
          </span>
          {content.text && <span style={{ fontSize: `${layout.text}cqw` }}>{content.text}</span>}
          {content.countdown && (
            <span className="rounded px-2" style={{ fontSize: `${layout.text}cqw`, background: "rgba(0,0,0,.4)" }}>
              {content.countdown}
            </span>
          )}
          <span
            className="rounded px-2 py-1 font-semibold"
            style={{ fontSize: `${layout.text}cqw`, background: "#fff", color: "#16181d" }}
          >
            {content.button || "Ver productos"}
          </span>
        </div>
        {size === "desktop" && (
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 flex h-1/4 items-center justify-center txt-xsmall"
            style={{ background: "rgba(255,255,255,.75)", color: "#16181d" }}
          >
            Acá van las tarjetas de la portada
          </div>
        )}
      </div>
      {photo && rect ? (
        <>
          <Text size="small" className="text-ui-fg-subtle">
            Arrastrá la foto para encuadrarla. Se recorta al guardar la campaña.
          </Text>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {slider("Zoom", "zoom")}
            {slider("Horizontal", "x", free.x < 1)}
            {slider("Vertical", "y", free.y < 1)}
          </div>
          {rect.width < out.width && (
            <Text size="small" className="text-ui-fg-error">
              El recorte tiene {Math.round(rect.width)} px de ancho: se va a ver borroso. Bajá el zoom o usá una
              foto más grande.
            </Text>
          )}
        </>
      ) : (
        !value && <Text size="small" className="text-ui-fg-subtle">{empty}</Text>
      )}
      <div className="flex flex-wrap gap-2">
        <input
          ref={input}
          type="file"
          accept={TYPES.join(",")}
          className="hidden"
          onChange={(e) => {
            readPhoto(e.target.files?.[0], onPhoto)
            e.target.value = ""
          }}
        />
        <Button type="button" variant="secondary" size="small" onClick={() => input.current?.click()}>
          {photo || value ? "Cambiar foto" : "Elegir foto"}
        </Button>
        {photo && (
          <Button type="button" variant="transparent" size="small" onClick={() => onPhoto(undefined)}>
            Descartar cambios
          </Button>
        )}
        {value && !photo && (
          <Button type="button" variant="transparent" size="small" onClick={onRemove}>Quitar foto</Button>
        )}
      </div>
    </div>
  )
}

export default ImageField
