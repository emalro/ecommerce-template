"use client"

import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"

const KEY = "cookie-consent"
// Estas direcciones llevan un código secreto: no se le mandan a nadie.
const PRIVATE = /\/(reset-password|verify-account|claim|transfer)(\/|$)/

const script = (src: string) => {
  const el = document.createElement("script")
  el.async = true
  el.src = src
  document.head.appendChild(el)
}

let started = false

function start(gaId: string, pixelId: string) {
  if (started) return
  started = true
  const w = window as any
  if (gaId) {
    w.dataLayer = w.dataLayer || []
    w.gtag = function () {
      // gtag espera el objeto arguments, no un array.
      w.dataLayer.push(arguments)
    }
    w.gtag("js", new Date())
    w.gtag("config", gaId)
    script(`https://www.googletagmanager.com/gtag/js?id=${gaId}`)
  }
  if (pixelId) {
    const fbq: any = (w.fbq = function (...args: unknown[]) {
      fbq.callMethod ? fbq.callMethod(...args) : fbq.queue.push(args)
    })
    Object.assign(fbq, { queue: [], loaded: true, version: "2.0", push: fbq })
    w._fbq = fbq
    fbq("init", pixelId)
    fbq("track", "PageView")
    script("https://connect.facebook.net/en_US/fbevents.js")
  }
}

/** Analytics y Píxel: no se carga nada hasta que el comprador acepta. */
export default function Tracking({ gaId, pixelId }: { gaId: string; pixelId: string }) {
  const pathname = usePathname()
  const [asking, setAsking] = useState(false)

  useEffect(() => {
    if (!gaId && !pixelId) return
    let consent: string | null = null
    try {
      consent = localStorage.getItem(KEY)
    } catch {}
    setAsking(!consent)
    const secret = PRIVATE.test(pathname) || new URLSearchParams(location.search).has("token")
    if (consent === "yes" && !secret) start(gaId, pixelId)
  }, [gaId, pixelId, pathname])

  const answer = (consent: "yes" | "no") => {
    try {
      localStorage.setItem(KEY, consent)
    } catch {}
    setAsking(false)
    const secret = PRIVATE.test(pathname) || new URLSearchParams(location.search).has("token")
    if (consent === "yes" && !secret) start(gaId, pixelId)
  }

  if (!asking) return null

  const button = "min-h-10 rounded-md border border-ui-border-strong px-4 txt-small-plus hover:bg-ui-bg-base-hover"

  return (
    <section
      aria-label="Aviso de cookies"
      className="fixed inset-x-2 bottom-2 z-[60] flex flex-wrap items-center gap-3 rounded-lg border border-ui-border-base bg-card p-4 shadow-lg small:inset-x-auto small:right-4 small:bottom-4 small:max-w-md"
    >
      <p className="flex-1 basis-60 txt-small">
        Usamos cookies para medir las visitas.{" "}
        <LocalizedClientLink href="/privacy" className="underline">
          Privacidad
        </LocalizedClientLink>
      </p>
      <button type="button" className={button} onClick={() => answer("no")}>
        Rechazar
      </button>
      <button type="button" className={button} onClick={() => answer("yes")}>
        Aceptar
      </button>
    </section>
  )
}
