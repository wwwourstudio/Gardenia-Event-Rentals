import { ServiceDesignDetails, ServicesHero, ServicesNavigation } from "../components/ServicesSections";
import { ServiceCollections } from "../components/ServiceCollections";
import { CelebrationProcess, ServiceQuestions, ServiceStartingPoint, ServicesInvitation } from "../components/ServicesPlanning";
import "../components/services-editorial.css";

export default function Services() {
  return <main className="services-editorial min-h-screen bg-background text-foreground">
    <ServicesHero />
    <ServicesNavigation />
    <ServiceDesignDetails />
    <ServiceCollections />
    <ServiceStartingPoint />
    <CelebrationProcess />
    <ServiceQuestions />
    <ServicesInvitation />
  </main>;
}
