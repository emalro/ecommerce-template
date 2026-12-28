import { Text } from "@medusajs/ui"

type Props = {
  covered?: boolean
  title: string
  text?: string | null
  image?: string | null
  imageMobile?: string | null
  countdown?: string
}

// Copia a escala del carrusel de la tienda: mismas proporciones, degradado y texto a la izquierda.
const Frame = ({ image, ratio, width, title, text, countdown, covered }: Props & { ratio: string; width?: number }) => (
  <div
    className="relative w-full overflow-hidden rounded-md text-white"
    style={{ aspectRatio: ratio, maxWidth: width, background: "#1f355c" }}
  >
    {image && (
      <>
        <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0" style={{ background: "linear-gradient(to right, rgba(0,0,0,.65), rgba(0,0,0,.15))" }} />
      </>
    )}
    <div className="absolute inset-0 flex flex-col items-start justify-center gap-1 px-4">
      <Text weight="plus" className="text-white">{title || "Título"}</Text>
      {text && <Text size="xsmall" className="text-white">{text}</Text>}
      {countdown && <span className="rounded px-2 txt-xsmall" style={{ background: "rgba(0,0,0,.4)" }}>{countdown}</span>}
      <span className="rounded px-2 py-0.5 txt-xsmall" style={{ background: "#fff", color: "#16181d" }}>Ver productos</span>
    </div>
    {covered && (
      <div
        className="absolute inset-x-0 bottom-0 flex h-1/4 items-center justify-center txt-xsmall"
        style={{ background: "rgba(255,255,255,.85)", color: "#16181d" }}
      >
        Acá van las tarjetas de la portada
      </div>
    )}
  </div>
)

const Preview = (props: Props) => (
  <div className="flex flex-wrap items-start gap-4">
    <div className="min-w-[260px] flex-1">
      <Text size="small" className="mb-1 text-ui-fg-subtle">Escritorio</Text>
      <Frame {...props} covered ratio="1440 / 380" />
    </div>
    <div className="w-full max-w-[240px]">
      <Text size="small" className="mb-1 text-ui-fg-subtle">Celular</Text>
      <Frame {...props} image={props.imageMobile || props.image} ratio="390 / 280" width={240} />
    </div>
  </div>
)

export default Preview
