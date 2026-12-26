import { STORE_NAME } from "@lib/brand"
import { Heading } from "@modules/common/components/ui"

const Hero = () => {
  return (
    <div className="h-[50vh] w-full border-b border-ui-border-base bg-ui-bg-subtle flex flex-col justify-center items-center text-center gap-2 px-6">
      <Heading level="h1" className="text-3xl leading-10 text-ui-fg-base font-normal">
        {STORE_NAME}
      </Heading>
      <Heading level="h2" className="text-xl text-ui-fg-subtle font-normal">
        Tienda de demostración
      </Heading>
    </div>
  )
}

export default Hero
