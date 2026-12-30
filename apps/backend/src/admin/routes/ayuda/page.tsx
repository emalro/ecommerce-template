import { defineRouteConfig } from "@medusajs/admin-sdk"
import { QuestionMarkCircle } from "@medusajs/icons"
import { Navigate } from "react-router-dom"

// Agrupa sus subpáginas en el menú.
const Page = () => <Navigate to="/ayuda/guia" replace />

export const config = defineRouteConfig({ label: "Ayuda", icon: QuestionMarkCircle, rank: 3 })

export default Page
