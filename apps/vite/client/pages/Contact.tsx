import { ContactChannels, ContactDetails, ContactHero } from "../components/ContactSections";
import { ContactInquiry } from "../components/ContactInquiry";
import { ContactQuestions } from "../components/ContactQuestions";
import { MobileDisclosure } from "../components/MobileDisclosure";
import "../components/contact-editorial.css";

export default function Contact() {
  return (
    <main className="contact-editorial min-h-screen bg-background text-foreground">
      <ContactHero />
      <ContactChannels />
      <ContactInquiry />
      <MobileDisclosure label="Visit & contact the Dallas studio"><ContactDetails /></MobileDisclosure>
      <MobileDisclosure label="Before you inquire"><ContactQuestions /></MobileDisclosure>
    </main>
  );
}
