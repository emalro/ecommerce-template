"use client"

import { useState } from "react"
import { useSortBy } from "react-instantsearch"

import FilterRadioGroup from "@modules/common/components/filter-radio-group"
import {
  CATEGORY_ATTRIBUTE,
  LABELS_ATTRIBUTE,
  getSortOptions,
} from "./attributes"
import CurrentRefinements from "./current-refinements"
import OnSaleToggle from "./on-sale-toggle"
import OptionRefinements from "./option-refinements"
import PriceRange from "./price-range"
import RefinementGroup from "./refinement-group"

const SortProducts = ({ currencyCode }: { currencyCode: string }) => {
  const items = getSortOptions(currencyCode)
  const { currentRefinement, refine } = useSortBy({ items })

  return (
    <FilterRadioGroup
      title="Ordenar por"
      items={items}
      value={currentRefinement}
      handleChange={refine}
      data-testid="sort-by-container"
    />
  )
}

const StoreRefinements = ({ currencyCode }: { currencyCode: string }) => {
  // En celular los filtros arrancan cerrados para que se vean los productos.
  const [open, setOpen] = useState(false)

  return (
    <div className="mb-4 small:mb-8 small:w-[250px] small:shrink-0 small:ml-[1.675rem]">
      <button
        type="button"
        className="small:hidden w-full h-11 border border-ui-border-base rounded-rounded txt-medium-plus"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? "Ocultar filtros" : "Filtrar y ordenar"}
      </button>
      <div
        className={`${open ? "flex" : "hidden"} small:flex flex-col gap-12 py-4 pl-6 small:px-0`}
      >
      <SortProducts currencyCode={currencyCode} />
      <CurrentRefinements currencyCode={currencyCode} />
      <OptionRefinements />
      <PriceRange currencyCode={currencyCode} />
      <OnSaleToggle currencyCode={currencyCode} />
      <RefinementGroup attribute={CATEGORY_ATTRIBUTE} title="Categoría" />
      <RefinementGroup attribute={LABELS_ATTRIBUTE} title="Etiquetas" />
      </div>
    </div>
  )
}

export default StoreRefinements
