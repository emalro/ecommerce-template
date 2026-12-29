import { MedusaService } from "@medusajs/framework/utils"
import { PriceChange } from "./models/price-change"

export default class PriceChangeModuleService extends MedusaService({ PriceChange }) {}
