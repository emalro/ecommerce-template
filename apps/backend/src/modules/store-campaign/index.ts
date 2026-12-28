import { Module } from "@medusajs/framework/utils"
import StoreCampaignModuleService from "./service"

export const STORE_CAMPAIGN_MODULE = "store_campaign"

export default Module(STORE_CAMPAIGN_MODULE, { service: StoreCampaignModuleService })
