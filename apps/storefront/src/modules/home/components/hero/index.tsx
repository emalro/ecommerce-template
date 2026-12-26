import { getStoreConfig } from "@lib/data/store"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

const Hero = async () => {
  const { heroTitle, heroSubtitle, heroImage, heroButton } =
    await getStoreConfig()

  return (
    <div
      className={`relative flex items-end w-full p-5 small:p-10 bg-ui-bg-subtle-hover ${
        heroImage ? "min-h-[470px] small:min-h-[600px]" : ""
      }`}
    >
      {heroImage && (
        // eslint-disable-next-line @next/next/no-img-element -- puede venir de cualquier dominio
        <img
          src={heroImage}
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}
      <div className="relative flex flex-col items-stretch small:items-start gap-4 w-full max-w-[460px] bg-white p-5 small:p-8">
        <h1 className="text-[32px] small:text-5xl leading-tight">{heroTitle}</h1>
        {heroSubtitle && (
          <p className="text-base text-ui-fg-subtle">{heroSubtitle}</p>
        )}
        <LocalizedClientLink
          href="/store"
          className="bg-accent text-accent-text font-bold text-center px-7 py-4 hover:brightness-110"
        >
          {heroButton}
        </LocalizedClientLink>
      </div>
    </div>
  )
}

export default Hero
