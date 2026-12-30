import { MedusaService } from "@medusajs/framework/utils"
import { Chargeback } from "./models/chargeback"

export default class ChargebackModuleService extends MedusaService({ Chargeback }) {}
