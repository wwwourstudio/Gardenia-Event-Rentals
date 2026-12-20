import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import App from "./App"
import "./global.css"
import "./components/mobile-refinements.css"
import "./components/dashboard-responsive.css"
import "./typography.css"
import "./components/public-mobile.css"
import "./components/fluid-layout.css"
import "./components/control-contrast.css"
import "./components/field-spacing.css"
import "./components/form-states.css"
import "./components/public-responsive.css"
import "./components/public-hero.css"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
