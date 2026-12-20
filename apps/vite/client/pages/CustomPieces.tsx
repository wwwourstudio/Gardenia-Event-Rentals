import { CustomPiecesHero, CustomPiecesProcess } from "../components/CustomPiecesHero";
import { CustomPiecesForm } from "../components/CustomPiecesForm";
import { MobileDisclosure } from "../components/MobileDisclosure";

export default function CustomPieces() {
  return <main className="min-h-screen bg-background text-foreground">
    <CustomPiecesHero />
    <MobileDisclosure label="How a custom piece comes together"><CustomPiecesProcess /></MobileDisclosure>
    <CustomPiecesForm />
  </main>;
}
