import { ThemeProvider } from "next-themes"
import { Navigate, useLocation } from "react-router-dom"
import { BrowserRouter, Route, Routes } from "./lib/router"
import Index from "./pages/Index"
import NotFound from "./pages/NotFound"
import { RentalProvider } from "./lib/rental-store"
import { StoreLayout } from "./components/StoreLayout"
import { OwnerLayout } from "./components/OwnerLayout"
import Rentals from "./pages/Rentals"
import Checkout from "./pages/Checkout"
import Dashboard from "./pages/Dashboard"
import Products from "./pages/Products"
import Categories from "./pages/Categories"
import Orders from "./pages/Orders"
import StudioSettings from "./pages/StudioSettings"
import About from "./pages/About"
import Services from "./pages/Services"
import Gallery from "./pages/Gallery"
import GalleryAlbum from "./pages/GalleryAlbum"
import Contact from "./pages/Contact"
import RequestQuote from "./pages/RequestQuote"
import RentalProduct from "./pages/RentalProduct"
import RentalQuote from "./pages/RentalQuote"
import CustomPieces from "./pages/CustomPieces"
import Inventory from "./pages/Inventory"
import Clients from "./pages/Clients"
import EmailCenter from "./pages/EmailCenter"
import Analytics from "./pages/Analytics"
import Database from "./pages/Database"
import { StudioProvider } from "./lib/studio-store"
import { PageSeo } from "./components/PageSeo"
import { MotionExperience } from "./components/motion/MotionExperience"
import GalleryManager from "./pages/GalleryManager"
import { GalleryProvider } from "./lib/gallery-store"
import QuoteRequests from "./pages/QuoteRequests"
import Inspiration from "./pages/Inspiration"
import EventPlanner from "./pages/EventPlanner"
import { GardeniaEditProvider } from "./lib/gardenia-edit"
import { JournalProvider } from "./lib/journal-store"
import Journal from "./pages/Journal"
import JournalArticle from "./pages/JournalArticle"
import JournalManager from "./pages/JournalManager"
import JournalEditor from "./pages/JournalEditor"
import Intelligence from "./pages/Intelligence"
import { CompassProvider } from "./components/compass/CompassProvider"
import { CompassPanel } from "./components/compass/CompassPanel"
import Connections from "./pages/Connections"
import { GalleryCurationProvider } from "./lib/gallery-curation"
import CompassTools from "./pages/CompassTools"
import { ModalViewport } from "./components/ModalViewport"
import { BrowserJepaProvider } from "./lib/browser-jepa"
import { GalleryAutomationProvider } from "./lib/gallery-automation-context"
import { WebsitePhotographyProvider } from "./lib/website-photography"
import { PublicWebsiteProvider } from "./lib/public-website"
import Website from "./pages/Website"
import StudioNotFound from "./pages/StudioNotFound"
import StudioAtelier from "./pages/StudioAtelier"

function LegacyJournalIndex() {
  const location = useLocation()
  return <Navigate to={`/journal${location.search}${location.hash}`} state={location.state} replace />
}

export default function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      <ModalViewport />
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <PublicWebsiteProvider>
        <RentalProvider>
        <StudioProvider>
        <GalleryProvider>
        <JournalProvider>
        <BrowserJepaProvider>
        <GardeniaEditProvider>
        <WebsitePhotographyProvider>
        <GalleryCurationProvider>
        <GalleryAutomationProvider>
        <CompassProvider>
        <PageSeo />
        <MotionExperience>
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
        <CompassPanel />
        </MotionExperience>
        </CompassProvider>
        </GalleryAutomationProvider>
        </GalleryCurationProvider>
        </WebsitePhotographyProvider>
        </GardeniaEditProvider>
        </BrowserJepaProvider>
        </JournalProvider>
        </GalleryProvider>
        </StudioProvider>
        </RentalProvider>
        </PublicWebsiteProvider>
      </BrowserRouter>
    </ThemeProvider>
  )
}
