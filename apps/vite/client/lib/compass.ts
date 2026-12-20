import type { EditMood } from "./gardenia-matching";
import type { EventPlan } from "./quote";

export type CompassView = "pathway" | "context" | "discover" | "simulate" | "prepare" | "brief";
export type SceneDraft = { mood: EditMood; date: string; guests: string; setting: string };
export type CompassProfile = { label: string; title: string; description: string; action: string; view: CompassView; next: string; nextLabel: string };

export function compassProfile(path: string): CompassProfile {
  if (path.startsWith("/rentals/")) return { label: "THE FINISHING TOUCH", title: "See what belongs beside it.", description: "Explore companions and same-category alternatives, grounded in the published collection.", action: "Find companions", view: "discover", next: "/quote", nextLabel: "Review your selection" };
  if (path === "/rentals") return { label: "A MORE CONSIDERED COLLECTION", title: "Pieces that speak to your setting.", description: "Connect your mood, date, and selected pieces. Understand every suggestion before adding it.", action: "Curate my rentals", view: "discover", next: "/inspiration", nextLabel: "Explore Inspiration" };
  if (path === "/quote" || path === "/checkout") return { label: "BEFORE THE NEXT STEP", title: "A little certainty, beautifully gathered.", description: "Check the details, spot quantity conflicts, and gather questions for the studio—without changing your quote.", action: "Check my brief", view: "prepare", next: "/contact", nextLabel: "Ask the studio" };
  if (path === "/request-quote" || path === "/contact") return { label: "A THOUGHTFUL INTRODUCTION", title: "Bring the whole occasion into focus.", description: "Gather a clear event brief and the practical questions worth asking before you send your inquiry.", action: "Prepare my inquiry", view: "prepare", next: "/request-quote", nextLabel: "Open your inquiry" };
  if (path.startsWith("/gallery")) return { label: "FROM A FEELING TO A SETTING", title: "Carry the mood beyond the photograph.", description: "Use a collection as inspiration for real catalog suggestions. Photography never implies rental availability.", action: path === "/gallery" ? "Find my visual direction" : "Style from this collection", view: "discover", next: "/inspiration", nextLabel: "Open the moodboard" };
  if (path.startsWith("/journal")) return { label: "FROM THE PAGE TO YOUR DAY", title: "Turn a lovely idea into a direction.", description: "Find related reading, explore your mood, and connect the story to Gardenia’s published collection.", action: "Explore the possibilities", view: "discover", next: "/planner", nextLabel: "Open the planning desk" };
  if (path === "/about") return { label: "YOUR OCCASION, OUR POINT OF VIEW", title: "Discover where your story meets ours.", description: "Explore four Gardenia directions, then shape one around the celebration you have in mind.", action: "Find my Gardenia direction", view: "simulate", next: "/services", nextLabel: "Explore our services" };
  if (path === "/services" || path === "/custom-pieces") return { label: "THE RIGHT KIND OF SUPPORT", title: "Separate the pieces from the possibilities.", description: "Build a rental direction and gather venue questions. Floral design and custom work remain a studio conversation.", action: "Shape my event brief", view: "prepare", next: "/contact", nextLabel: "Discuss custom design" };
  if (path === "/planner") return { label: "A LITTLE WHAT-IF", title: "Explore another version of your day.", description: "Compare a different mood, date, or setting before applying anything to your event plan.", action: "Compare a scenario", view: "simulate", next: "/quote", nextLabel: "Review your pieces" };
  if (path === "/inspiration") return { label: "BEYOND THE MOODBOARD", title: "One vision. More than one possibility.", description: "Test another direction side by side, keeping your selected pieces and current plan untouched until you choose.", action: "Compare directions", view: "simulate", next: "/rentals", nextLabel: "Browse the collection" };
  return { label: "THE GARDENIA COMPASS", title: "A feeling. A setting. A way forward.", description: "An evolving guide to your celebration, connecting inspiration, real rental pieces, and the details that matter.", action: "Find my direction", view: "discover", next: "/inspiration", nextLabel: "Explore Inspiration" };
}

export function validScene(value: unknown): value is SceneDraft {
  if (!value || typeof value !== "object") return false;
  const scene = value as SceneDraft;
  return ["romantic", "garden", "sculptural", "candlelit"].includes(scene.mood) && typeof scene.date === "string" && (!scene.date || /^\d{4}-\d{2}-\d{2}$/.test(scene.date)) && typeof scene.guests === "string" && (!scene.guests || /^\d{1,5}$/.test(scene.guests)) && ["Indoor", "Outdoor", "A little of both"].includes(scene.setting);
}

export function planningQuestions(plan: EventPlan, productText: string) {
  const questions: string[] = [];
  if (plan.setting !== "Indoor") questions.push("What is the weather plan, and who approves anchoring and installation?");
  if (/candle|lantern|candelabra/i.test(productText)) questions.push("Does the venue permit open flames, or require enclosed or LED candles?");
  if (/arch|canop|cabana|wall|backdrop/i.test(productText)) questions.push("What are the access dimensions, ceiling clearance, and installation restrictions?");
  if (plan.fulfillment === "delivery") questions.push("Can the studio confirm delivery eligibility, access, and the installation window?");
  else questions.push("What vehicle, protective packing, and return arrangements are required for pickup?");
  return questions;
}
