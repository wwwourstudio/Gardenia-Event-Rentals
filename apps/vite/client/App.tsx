import { lazy, Suspense, type ReactNode } from "react"
import { ThemeProvider } from "next-themes"
import { Navigate, useLocation } from "react-router-dom"
import { BrowserRouter, Route, Routes } from "./lib/router"
import Index from "./pages/Index"
import { RentalProvider } from "./lib/rental-store"
import { StoreLayout } from "./components/StoreLayout"
import { StudioProvider } from "./lib/studio-store"
import { PageSeo } from "./components/PageSeo"
import { MotionExperience } from "./components/motion/MotionExperience"
import { GalleryProvider } from "./lib/gallery-store"
import { GardeniaEditProvider } from "./lib/gardenia-edit"
import { JournalProvider } from "./lib/journal-store"
import { CompassProvider, useCompass } from "./components/compass/CompassProvider"
import { CompassPanel } from "./components/compass/CompassPanel"
import { GalleryCurationProvider } from "./lib/gallery-curation"
import { ModalViewport } from "./components/ModalViewport"
import { BrowserJepaProvider } from "./lib/browser-jepa"
import { GalleryAutomationProvider } from "./lib/gallery-automation-context"
import { WebsitePhotographyProvider } from "./lib/website-photography"
import { PublicWebsiteProvider } from "./lib/public-website"
import { ConfirmDialogProvider } from "./components/ConfirmDialog"

// Secondary public routes
const About = lazy(() => import("./pages/About"))
const Services = lazy(() => import("./pages/Services"))
const Gallery = lazy(() => import("./pages/Gallery"))
const GalleryAlbum = lazy(() => import("./pages/GalleryAlbum"))
const Inspiration = lazy(() => import("./pages/Inspiration"))
const Journal = lazy(() => import("./pages/Journal"))
const JournalArticle = lazy(() => import("./pages/JournalArticle"))
const EventPlanner = lazy(() => import("./pages/EventPlanner"))
const CompassTools = lazy(() => import("./pages/CompassTools"))
const Contact = lazy(() => import("./pages/Contact"))
const RequestQuote = lazy(() => import("./pages/RequestQuote"))
const Rentals = lazy(() => import("./pages/Rentals"))
const RentalProduct = lazy(() => import("./pages/RentalProduct"))
const RentalQuote = lazy(() => import("./pages/RentalQuote"))
const CustomPieces = lazy(() => import("./pages/CustomPieces"))
const Checkout = lazy(() => import("./pages/Checkout"))
const NotFound = lazy(() => import("./pages/NotFound"))

// Owner studio layout & pages (split completely from public initial bundle)
const OwnerLayout = lazy(() => import("./components/OwnerLayout").then(module => ({ default: module.OwnerLayout })))
const Dashboard = lazy(() => import("./pages/Dashboard"))
const Products = lazy(() => import("./pages/Products"))
const Categories = lazy(() => import("./pages/Categories"))
const GalleryManager = lazy(() => import("./pages/GalleryManager"))
const Website = lazy(() => import("./pages/Website"))
const JournalManager = lazy(() => import("./pages/JournalManager"))
const JournalEditor = lazy(() => import("./pages/JournalEditor"))
const Inventory = lazy(() => import("./pages/Inventory"))
const Orders = lazy(() => import("./pages/Orders"))
const QuoteRequests = lazy(() => import("./pages/QuoteRequests"))
const StudioSettings = lazy(() => import("./pages/StudioSettings"))
const Connections = lazy(() => import("./pages/Connections"))
const Clients = lazy(() => import("./pages/Clients"))
const EmailCenter = lazy(() => import("./pages/EmailCenter"))
const Analytics = lazy(() => import("./pages/Analytics"))
const StudioAtelier = lazy(() => import("./pages/StudioAtelier"))
const Intelligence = lazy(() => import("./pages/Intelligence"))
const Database = lazy(() => import("./pages/Database"))
const StudioNotFound = lazy(() => import("./pages/StudioNotFound"))

function RouteFallback() {
  return (
    <div role="status" aria-live="polite" className="flex min-h-[60vh] items-center justify-center bg-background px-ds-lg py-ds-2xl">
      <p className="type-caption tracking-widest text-muted-foreground">LOADING GARDENIA…</p>
    </div>
  )
}

function LegacyJournalIndex() {
  const location = useLocation()
  return <Navigate to={`/journal${location.search}${location.hash}`} state={location.state} replace />
}

// The existing Compass owns its own open state. JEPA listens only for the
// explicit recommendation workspace, not browsing or tracking events.
function BrowserIntelligence({ children }: { children: ReactNode }) {
  const { open } = useCompass();
  return <BrowserJepaProvider recommendationOpen={open}>{children}</BrowserJepaProvider>;
}

export default function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      <ConfirmDialogProvider>
      <ModalViewport />
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <PublicWebsiteProvider>
        <StudioProvider>
        <RentalProvider>
        <GalleryProvider>
        <JournalProvider>
        <CompassProvider>
        <BrowserIntelligence>
        <GardeniaEditProvider>
        <WebsitePhotographyProvider>
        <GalleryCurationProvider>
        <GalleryAutomationProvider>
        <PageSeo />
        <MotionExperience>
        <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route element={<StoreLayout />}>
          <Route path="/" element={<Index />} />
          <Route path="/about" element={<About />} />
          <Route path="/services" element={<Services />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/inspiration" element={<Inspiration />} />
          <Route path="/journal" element={<Journal />} />
          <Route path="/journal/:slug" element={<JournalArticle />} />
          <Route path="/blog" element={<LegacyJournalIndex />} />
          <Route path="/blog/:slug" element={<JournalArticle />} />
          <Route path="/post/:slug" element={<JournalArticle />} />
          <Route path="/planner" element={<EventPlanner />} />
          <Route path="/compass-tools" element={<CompassTools />} />
          <Route path="/gallery/:galleryId" element={<GalleryAlbum />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/request-quote" element={<RequestQuote />} />
          <Route path="/rentals" element={<Rentals />} />
          <Route path="/rentals/:productId" element={<RentalProduct />} />
          <Route path="/quote" element={<RentalQuote />} />
          <Route path="/custom-pieces" element={<CustomPieces />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="*" element={<NotFound />} />
          </Route>
          <Route path="/dashboard" element={<OwnerLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="products" element={<Products />} />
            <Route path="categories" element={<Categories />} />
            <Route path="gallery" element={<GalleryManager />} />
            <Route path="website" element={<Website />} />
            <Route path="journal" element={<JournalManager />} />
            <Route path="journal/:postId" element={<JournalEditor />} />
            <Route path="calendar" element={<Inventory />} />
            <Route path="orders" element={<Orders />} />
            <Route path="quotes" element={<QuoteRequests />} />
            <Route path="settings" element={<StudioSettings />} />
            <Route path="connections" element={<Connections />} />
            <Route path="clients" element={<Clients />} />
            <Route path="email" element={<EmailCenter />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="atelier" element={<StudioAtelier />} />
            <Route path="intelligence" element={<Intelligence />} />
            <Route path="data" element={<Database />} />
            <Route path="*" element={<StudioNotFound />} />
          </Route>
        </Routes>
        </Suspense>
        <CompassPanel />
        </MotionExperience>
        </GalleryAutomationProvider>
        </GalleryCurationProvider>
        </WebsitePhotographyProvider>
        </GardeniaEditProvider>
        </BrowserIntelligence>
        </CompassProvider>
        </JournalProvider>
        </GalleryProvider>
        </RentalProvider>
        </StudioProvider>
        </PublicWebsiteProvider>
      </BrowserRouter>
      </ConfirmDialogProvider>
    </ThemeProvider>
  )
}
