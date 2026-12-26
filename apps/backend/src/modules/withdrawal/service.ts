import { MedusaService } from "@medusajs/framework/utils"
import { WithdrawalRequest } from "./models/withdrawal-request"

export default class WithdrawalModuleService extends MedusaService({ WithdrawalRequest }) {}
