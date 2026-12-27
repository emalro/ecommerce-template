import { Text } from "@modules/common/components/ui"

const DeveloperCredit = () => (
  <Text className="flex gap-x-2 txt-compact-small-plus items-center">
    Desarrollado por
    <a href="https://emalro.com.ar" target="_blank" rel="noreferrer">
      <img src="/emalro.svg" alt="emalro" className="h-6 w-auto dark:invert" />
    </a>
  </Text>
)

export default DeveloperCredit
