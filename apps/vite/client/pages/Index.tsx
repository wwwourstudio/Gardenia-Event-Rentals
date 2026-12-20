import { HeroSection } from "../components/HeroSection";
import { HomeEventSearch } from "../components/HomeEventSearch";
import { HomeCollection } from "../components/HomeCollection";
import { HowItWorks } from "../components/HowItWorks";
import { StorySection } from "../components/StorySection";
import { SignatureServices } from "../components/SignatureServices";
import { GalleryPreview } from "../components/GalleryPreview";
import { HomeQuestions } from "../components/HomeQuestions";
import { HomeInvitation } from "../components/HomeInvitation";
import { HomeCompass } from "../components/compass/HomeCompass";
import { HomeFeaturedRentals } from "../components/HomeFeaturedRentals";
import "../components/home-editorial.css";

export default function Index() {
  return <main className="home-editorial min-h-screen bg-background text-foreground">
    <HeroSection />
    <HomeEventSearch />
    <HomeCollection />
    <HomeFeaturedRentals />
    <SignatureServices />
    <GalleryPreview />
    <StorySection />
    <HowItWorks />
    <HomeCompass />
    <HomeQuestions />
    <HomeInvitation />
  </main>;
}
