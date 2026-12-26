import { getStoreConfig } from "@lib/data/store"
import { Heading } from "@modules/common/components/ui"

const Hero = async () => {
  const { heroTitle, heroSubtitle } = await getStoreConfig()

  return (
    <div className="h-[50vh] w-full border-b border-ui-border-base bg-ui-bg-subtle flex flex-col justify-center items-center text-center gap-2 px-6">
      <Heading level="h1" className="text-3xl leading-10 text-ui-fg-base font-normal">
        {heroTitle}
      </Heading>
      {heroSubtitle && (
        <Heading level="h2" className="text-xl text-ui-fg-subtle font-normal">
          {heroSubtitle}
        </Heading>
      )}
    </div>
  )
}

export default Hero
