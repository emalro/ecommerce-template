import { getBaseURL } from "@lib/util/env"
import { Metadata } from "next"
import { getStoreConfig } from "@lib/data/store"
import { accentColors } from "@lib/util/accent"
import Tracking from "@modules/layout/components/tracking"
import "@fontsource-variable/figtree"
import "styles/globals.css"

export const metadata: Metadata = {
  metadataBase: new URL(getBaseURL()),
}

export default async function RootLayout(props: { children: React.ReactNode }) {
  const { accentColor, gaId, pixelId } = await getStoreConfig()

  return (
    <html
      lang="es-AR"
      suppressHydrationWarning
      style={accentColors(accentColor) as React.CSSProperties}
    >
      <head>
        <link rel="ucp" href="/.well-known/ucp" />
        {/* Antes de pintar: la preferencia guardada o, si no hay, la del dispositivo. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("theme");if(t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches)document.documentElement.classList.add("dark")}catch(e){}`,
          }}
        />
      </head>
      <body>
        <main className="relative">{props.children}</main>
        <Tracking gaId={gaId} pixelId={pixelId} />
      </body>
    </html>
  )
}
