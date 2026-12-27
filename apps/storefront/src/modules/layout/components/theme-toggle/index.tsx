"use client"

import { Moon, Sun } from "@medusajs/icons"

const toggle = () => {
  const dark = document.documentElement.classList.toggle("dark")
  try {
    localStorage.setItem("theme", dark ? "dark" : "light")
  } catch {}
}

const ThemeToggle = () => (
  <button
    type="button"
    onClick={toggle}
    aria-label="Cambiar entre modo claro y oscuro"
    className="flex h-11 w-11 items-center justify-center text-ui-fg-base"
    data-testid="theme-toggle"
  >
    <Moon className="dark:hidden" />
    <Sun className="hidden dark:block" />
  </button>
)

export default ThemeToggle
