import { getBaseURL } from "@lib/util/env"
import { Metadata } from "next"
import { getStoreConfig } from "@lib/data/store"
import { accentColors } from "@lib/util/accent"
import "@fontsource-variable/archivo/wdth.css"
import "styles/globals.css"

export const metadata: Metadata = {
  metadataBase: new URL(getBaseURL()),
}

export default async function RootLayout(props: { children: React.ReactNode }) {
  const { accentColor } = await getStoreConfig()

  return (
    <html
      lang="es-AR"
      data-mode="light"
      style={accentColors(accentColor) as React.CSSProperties}
    >
      <head>
        <link rel="ucp" href="/.well-known/ucp" />
      </head>
      <body>
        <main className="relative">{props.children}</main>
      </body>
    </html>
  )
}
