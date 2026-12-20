import { AboutIntro } from "../components/AboutSections";
import { AboutPhilosophy } from "../components/AboutPhilosophy";
import { AboutApproach } from "../components/AboutApproach";
import { AboutPlanning } from "../components/AboutPlanning";
import { AboutPortfolio } from "../components/AboutPortfolio";
import "../components/about-editorial.css";

export default function About() {
  return (
    <main className="about-editorial min-h-screen bg-background text-foreground">
      <AboutIntro />
      <AboutPhilosophy />
      <AboutApproach />
      <AboutPortfolio />
      <AboutPlanning />
    </main>
  );
}
