"use client"

import { ChevronLeft, ChevronRight } from "@medusajs/icons"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Countdown from "@modules/home/components/countdown"
import { useEffect, useState } from "react"

export type Banner = { title: string; text: string; image: string; imageMobile?: string; link: string; endsAt?: string; button?: string }

// Fondos de las campañas sin imagen.
const COLORS = ["bg-accent text-accent-text", "bg-[#1f355c] text-white", "bg-[#1d4a38] text-white"]

const Carousel = ({ banners, button }: { banners: Banner[]; button: string }) => {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const count = banners.length
  const go = (i: number) => setIndex((i + count) % count)

  useEffect(() => {
    if (paused || count < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return
    }
    const timer = setInterval(() => setIndex((i) => (i + 1) % count), 6000)
    return () => clearInterval(timer)
  }, [paused, count])

  const arrow = "absolute top-[35%] hidden xsmall:flex h-11 w-11 items-center justify-center rounded-circle bg-card text-ui-fg-base shadow-elevation-card-rest"

  return (
    <section
      aria-label="Campañas"
      aria-roledescription="carrusel"
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {banners.map((banner, i) => {
        const external = /^https?:/.test(banner.link)
        const cta = "self-start rounded-base bg-[#ffffff] px-5 py-3 font-semibold text-[#16181d]"
        return (
          <div
            key={i}
            hidden={i !== index}
            className={`relative h-[280px] small:h-[380px] ${i === count - 1 ? COLORS[0] : COLORS[i % COLORS.length]}`}
          >
            {(banner.image || banner.imageMobile) && (
              <>
                <picture>
                  {banner.imageMobile && <source media="(max-width: 639px)" srcSet={banner.imageMobile} />}
                  {/* eslint-disable-next-line @next/next/no-img-element -- puede venir de cualquier dominio */}
                  <img src={banner.image || banner.imageMobile} alt="" className="absolute inset-0 h-full w-full object-cover" />
                </picture>
                <div className="absolute inset-0 bg-gradient-to-r from-[rgba(0,0,0,0.65)] to-[rgba(0,0,0,0.15)]" />
              </>
            )}
            <div
              className={`content-container relative flex h-[220px] small:h-[290px] flex-col justify-center gap-3 xsmall:px-20 ${
                banner.image || banner.imageMobile ? "text-white" : ""
              }`}
            >
              <h2 className="max-w-[560px] text-[28px] leading-tight small:text-5xl">{banner.title}</h2>
              {banner.text && <p className="text-base small:text-xl">{banner.text}</p>}
              {banner.endsAt && (
                <p className="self-start rounded-base bg-[rgba(0,0,0,0.4)] px-3 py-1 font-semibold text-white">
                  <Countdown endsAt={banner.endsAt} />
                </p>
              )}
              {external ? (
                <a href={banner.link} className={cta}>{banner.button || button}</a>
              ) : (
                <LocalizedClientLink href={banner.link} className={cta}>{banner.button || button}</LocalizedClientLink>
              )}
            </div>
          </div>
        )
      })}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-12 small:h-28 bg-gradient-to-b from-transparent to-[var(--page)]" />
      {count > 1 && (
        <>
          <button type="button" onClick={() => go(index - 1)} aria-label="Campaña anterior" className={`${arrow} left-4`}>
            <ChevronLeft />
          </button>
          <button type="button" onClick={() => go(index + 1)} aria-label="Campaña siguiente" className={`${arrow} right-4`}>
            <ChevronRight />
          </button>
          <div className="absolute inset-x-0 bottom-8 small:bottom-24 flex justify-center">
            {banners.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => go(i)}
                aria-label={`Campaña ${i + 1}`}
                aria-current={i === index}
                className="flex h-8 w-8 items-center justify-center"
              >
                <span className={`h-2.5 w-2.5 rounded-circle bg-[#ffffff] ${i === index ? "" : "opacity-50"}`} />
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  )
}

export default Carousel
