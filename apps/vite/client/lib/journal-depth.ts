import type { JSONContent } from "@tiptap/core";
import type { JournalPost, PostContent } from "./journal-types";

type Study = { title: string; paragraphs: string[]; questions: string[] };
const studies = {
  table: {
    title: "From a beautiful table to a comfortable evening",
    paragraphs: [
      "A tablescape works on two scales at once. From the doorway, its repeated shapes give a room rhythm. From a seated position, those same objects become the immediate surroundings of dinner. Judge both views before adding another layer. A striking arrangement can still be wrong for a particular table if it competes with faces, menus or the way a meal will be served.",
      "Begin a trial setting with the items that must function: plates, cutlery, water glasses and any bread or shared dishes. Add a chair and sit down. Only then introduce flowers, candleholders and paper details. This reverses the temptation to fill an empty tabletop with decoration and squeeze the meal into whatever remains. Ask the caterer what will arrive during service, not just what will be present at the start.",
      "Long tables reward a sequence of pauses rather than an unbroken wall of objects. Repeat a vessel, a flower color or a finish, then allow open areas between those repeated notes. Round tables need a different test: look across the center from several seats. Neither low nor tall automatically means conversation-friendly; the footprint, foliage and position of each component all matter.",
      "Material choices are most useful when they have different jobs. Linen can soften the setting, glass can bring transparency, and a restrained metallic detail can catch the light. If every surface is reflective or highly patterned, the eye has nowhere to rest. Try removing one element during the mock-up. If the table becomes clearer without losing its character, that element may not need to return.",
      "Finally, plan the table as something people will use for several hours. Chairs move, bags appear and servers need access. Confirm the actual table dimensions and layout with the venue, and review the arrangement with the catering team. A photograph can communicate a feeling, but it cannot establish the working clearances or quantities for a different room."
    ],
    questions: ["What needs to fit on the table during each part of meal service?", "Can guests see one another from every seat in the trial setting?", "Which single repeated detail will connect the tables without making them identical?"]
  },
  flowers: {
    title: "Reading flowers beyond the flower list",
    paragraphs: [
      "The most useful floral reference is not always the one with the most identifiable blooms. Look first at its outline. Is the arrangement broad and grounded, tall and branching, or loose with stems extending into the surrounding air? That outline affects how a design sits against a dress, a tabletop or the architecture of a room. It is a clearer starting point than asking for an exact copy of every flower in a photograph.",
      "Separate color from texture when reviewing a reference. Two pale arrangements can feel entirely different if one is composed of rounded, closely gathered flowers and the other includes fine foliage and open branching. Describe what matters most: a soft tonal range, a particular silhouette, or the contrast between smooth petals and something more delicate. This gives a designer a meaningful priority if individual varieties need to change.",
      "Treat seasonal availability as part of the design conversation rather than a detail to resolve at the end. Ask which qualities can be preserved through substitutions and which elements are essential to your brief. An alternative stem may keep the intended movement while changing the texture; another may preserve color but make the outline heavier. Agree on the relationship you want to protect, not simply a list of replacements.",
      "Scale also changes how flowers are experienced. A bouquet is handled and seen close to the body. A ceremony arrangement may be read from across a room. A centerpiece belongs to a seated conversation. Share the setting and the intended use alongside each reference so that proportion can be considered honestly. More flowers are not automatically the answer when a design needs a stronger silhouette or a different position.",
      "Care and movement need their own plan. Heat, direct sun, handling and the time between installation and use can affect fresh materials. Discuss placement, care instructions and any planned relocation with the floral team. If flowers are to move between spaces, identify who is responsible and when the route is clear. Repurposing is a possibility to review, not a promise that every arrangement will travel well."
    ],
    questions: ["Is it the silhouette, color or texture that makes this floral reference meaningful?", "Which qualities should remain if a flower variety needs to change?", "Who will care for and move arrangements, if movement is approved?"]
  },
  ceremony: {
    title: "Designing the approach, not only the backdrop",
    paragraphs: [
      "A ceremony is experienced as a sequence: arrival, finding a seat, looking toward the focal point and moving out together. A photograph often isolates the most decorated part of that sequence. To adapt the idea well, step back and draw the whole approach. An arch that feels generous in a close view may be visually small in a broad landscape, while a modest floral gesture may be enough inside a room with strong existing architecture.",
      "Choose what the focal point is meant to do. It might frame the couple, soften an architectural edge or create intimacy in an open setting. Those are different tasks. A dense backdrop can hide a distracting service area, but it can also cover a view you chose the venue to enjoy. Mark the important views on the plan and share them with the designer before deciding how much structure or floral coverage is needed.",
      "Consider sightlines from more than the center aisle. Check the outer seats, the back row and any positions reserved for guests with access needs. Photograph the proposed view at seated height if a venue visit allows it. Low aisle flowers and structural bases should not become obstacles where guests turn, stand or exit. The venue must review circulation and accessible routes; a moodboard cannot confirm that a proposed layout is suitable.",
      "Outdoor ideas require a second, equally intentional version. Ask where the ceremony will move if weather changes and which parts of the design can safely work there. Wind, ground conditions, anchoring permissions and installation access all deserve professional review. Do not assume that a freestanding frame in a reference image is appropriate for your site or that its visible flowers reveal how it is supported.",
      "Build the transition into the schedule. If an installation is to be relocated, the team needs permission, labor and time without guests crossing the work area. If it is to remain in place, consider whether it becomes a portrait setting or simply stays as the ceremony’s own moment. Let the practical plan determine what can be reused instead of relying on an appealing but untested idea of moving everything."
    ],
    questions: ["What should remain visible through or around the ceremony focal point?", "Has the venue reviewed sightlines, accessible routes and the installation method?", "What is the approved weather and relocation plan?"]
  },
  light: {
    title: "Making atmosphere work after daylight fades",
    paragraphs: [
      "Warmth is not the same as darkness. An atmospheric room still needs guests to find their places, read a menu and move comfortably. Begin by distinguishing decorative light from the lighting that supports dining, circulation and service. A candleholder contributes a point of glow; it should not be expected to solve the lighting of an entire room. Review the room with the venue before deciding what the decorative layer needs to add.",
      "Notice where light repeats. A series of small reflections can connect a long table, while one taller grouping may give a focal area emphasis. The rhythm matters more than filling every gap. Glass, polished metal and mirrors can multiply bright points, sometimes beautifully and sometimes distractingly. Test a small group of the actual materials under the proposed light rather than relying only on how each object looks in daylight.",
      "Color changes after sunset. Ivory linen can look warm beside amber light, and saturated flowers may lose detail under strongly colored uplighting. Ask to see a lighting scene or trial image when possible. A phone photograph will not reproduce the room exactly, but it can reveal broad problems such as a color cast or a bright source directly behind the main subject. Bring your photographer into the conversation when portraits are an important part of the plan.",
      "Candle permissions should be resolved before quantities are chosen. Ask the venue about open flames, enclosure requirements, approved alternatives and who is responsible for lighting and extinguishing them. Flameless options vary in appearance, so evaluate the actual product if that is the approved route. Neither a reference photograph nor a product’s decorative description establishes permission for use at a particular venue.",
      "Plan what happens throughout the evening, not only at the first reveal. Dinner, speeches and dancing may need different lighting conditions. Identify who controls those changes and coordinate them with the event schedule. Keep decorative objects away from circulation and service areas, and have the venue and suppliers review any safety questions. The best atmospheric layer supports the occasion without asking guests or staff to work around it."
    ],
    questions: ["What will provide practical light as well as decorative glow?", "Which candle or flameless options has the venue actually approved?", "Who controls lighting changes and the care of decorative lights during the event?"]
  },
  portrait: {
    title: "Keeping people at the center of the picture",
    paragraphs: [
      "Portrait inspiration is most useful when you separate the setting from the experience of being in it. A dramatic backdrop may be beautiful, but the people in front of it still need room to stand, turn and interact naturally. Notice which parts of a reference create that ease: a quiet background, a flattering direction of light or a floral detail that frames rather than crowds the subject.",
      "Describe the feeling before asking for the pose. A relaxed walk, a still close-up and an architectural portrait each ask for a different amount of space and time. Share a small selection of references with your photographer and explain why each matters. The goal is a conversation about approach, not an obligation to recreate someone else’s weather, setting or moment.",
      "Consider what the decoration looks like at human height. A backdrop that feels balanced in an empty-room view can intersect awkwardly with faces or shoulders once people step into place. Review the full width as well as the center, especially if family groups will use the same spot. Check that chairs, flowers and structural bases do not reduce the space people need to move comfortably.",
      "Build a practical route between portrait locations. Long distances, steps, weather exposure and clothing all influence what is comfortable. Ask the venue which spaces remain available during setup and guest arrival. If an outdoor location is important, choose an indoor alternative with the photographer before the event. Decoration can help establish a setting, but it cannot guarantee light or access at a particular moment.",
      "Finally, be intentional about which images become public. Confirm permissions with the people involved and agree on any sharing preferences with the relevant professionals. A portfolio photograph is a design reference, not evidence that the same scene, people or pieces can be reproduced. Carry forward the quality you love—openness, intimacy, contrast—while allowing your own celebration to remain its own occasion."
    ],
    questions: ["What feeling, rather than what exact pose, draws you to this reference?", "Is the proposed setting comfortable and accessible for everyone being photographed?", "Have the portrait schedule, weather alternative and sharing permissions been discussed?"]
  },
  detail: {
    title: "Giving the small moments a clear purpose",
    paragraphs: [
      "A detail becomes memorable when it belongs to the larger celebration. Cake flowers, a welcome sign or a guestbook arrangement can each introduce a personal note, but they do not all need to make the same statement. Give each area a job: orient guests, invite a pause or mark a shared moment. That purpose will often clarify the scale and placement more effectively than adding more objects.",
      "Start with the thing that needs to work. For signage, that means readable wording and a position guests can approach without blocking a route. For a guestbook, it means room to write and somewhere for supplies. For a cake display, it means a stable surface and a plan agreed with the baker and venue. Decoration should be added around that function rather than replacing it.",
      "Repeat one visual relationship from the room instead of making a miniature copy of every table. A flower color, an edge of warm metal or the texture of a linen may be enough. Too many repeated motifs can make a small display busy at close range. Review it from the distance at which guests will first see it, then again from the position where they will use it.",
      "If fresh flowers are proposed near food, ask the baker and floral team to agree on materials and placement. A decorative stem is not automatically suitable for food contact, and a photograph cannot establish how a cake was safely prepared. Similarly, heavy signs, mirrors and display pieces need venue-approved support and positioning. Let the responsible supplier confirm the method rather than inferring it from the visible styling.",
      "Small displays also need an owner during the event. Decide who will move the guestbook indoors, remove packaging, check supplies or clear personal items at the end. Include the location and responsibility in the event notes. A well-resolved detail feels effortless to a guest because the unphotographed decisions—setup, access and care—have already been made."
    ],
    questions: ["What should a guest understand or do at this display?", "Which single material or color will connect it to the wider setting?", "Who has approved the installation or food-contact details, and who will look after it?"]
  },
  color: {
    title: "Turning a palette into a set of decisions",
    paragraphs: [
      "A palette is more useful as a hierarchy than as a row of equally important colors. Decide which tone will occupy the largest surfaces, which will support it and which deserves a smaller moment of emphasis. This allows a vivid flower or dark accent to feel intentional without requiring every napkin, sign and arrangement to carry the same amount of color.",
      "Begin with the venue’s fixed materials. Timber, stone, carpet and wall finishes are already part of the palette, even if they do not appear on the moodboard. Look for a relationship with them rather than trying to erase them. A warm room may welcome a contrasting cool note; a highly patterned interior may benefit from a quieter foundation. The right balance depends on the actual space, not a universal rule about which colors belong together.",
      "Collect physical samples when a color relationship is important. Linen, paper and petals can share a color name while behaving differently under light. Place them together in daylight and under a representative evening scene. Screens and edited photographs are useful for direction, but they cannot settle a precise material match. Ask the relevant suppliers how variation will be handled, particularly with naturally variable flowers.",
      "Distribute emphasis deliberately. A saturated focal arrangement may let guest tables stay simpler, while a restrained ceremony can lead into a more expressive reception. These are choices about sequence as well as quantity. Before repeating an accent everywhere, ask where a guest’s attention should go first and what needs to remain visually calm around it.",
      "When editing the final brief, name the relationships you want to preserve: pale linen against dark wood, transparent glass beside dense flowers, or a bright accent within a quieter room. Those descriptions are more resilient than a demand that every material match an image exactly. They give the team a way to evaluate substitutions without losing the underlying idea."
    ],
    questions: ["Which color is the foundation, and which is the accent?", "How will the venue’s existing materials and evening light affect the palette?", "What relationship must remain consistent if a material needs to change?"]
  },
  winter: {
    title: "Warmth as a spatial decision",
    paragraphs: [
      "A winter setting can feel welcoming without relying on a literal seasonal motif at every turn. Warmth often comes from how the room is organized: a clear arrival, an inviting focal point and areas where guests can gather without feeling exposed in a large space. Start by reading the architecture and the way people will enter before deciding which flowers or decorative details should carry the season.",
      "Let existing materials contribute. Timber brings a different visual temperature from polished stone or crystal, and each can support a winter celebration in its own way. In a richly textured room, pale flowers may offer a quiet contrast. In a more formal interior, a restrained warm accent can soften the composition. Avoid choosing extra decoration simply because a room is large; identify where it genuinely changes the experience.",
      "Review the event at the time of day it will happen. Earlier darkness changes the arrival sequence and how windows read from inside. Ask the venue about lighting at entrances, coat storage and any transition between indoor and outdoor spaces. These practical details are part of a welcoming atmosphere, even though they rarely appear in the reference photograph.",
      "Seasonal flowers and plants should be discussed with the floral team in relation to temperature, placement and care. Do not assume a material can move repeatedly between heated rooms and outdoor portraits without effect. If a seasonal plant or motif is not personally meaningful, there is no need to add it simply to signal winter. Texture, light and proportion can express the season more quietly.",
      "Give the weather alternative the same care as the preferred plan. Confirm the usable indoor spaces, setup access and responsibilities if conditions change. A contingency works best when it is designed in advance rather than treated as a reduced version of the main idea. The purpose is not to guarantee a particular weather experience, but to keep the celebration coherent and comfortable within the venue’s approved arrangements."
    ],
    questions: ["Which parts of the room already contribute warmth and texture?", "How will guests arrive and move through the venue after dark?", "Is the indoor alternative fully planned with the venue and suppliers?"]
  },
  planning: {
    title: "A design brief that helps people make decisions",
    paragraphs: [
      "A useful brief separates what is known, what is preferred and what still needs to be checked. Venue dimensions belong in the first group only when they have been confirmed. A favorite palette belongs in the second. Installation permissions, quantities and availability may remain in the third until the relevant supplier has reviewed them. Keeping these categories distinct prevents an appealing reference from quietly becoming an assumption.",
      "Choose a small number of priorities and explain why they matter. Perhaps dinner should feel intimate, the ceremony should preserve a landscape view or flowers should have an open, natural outline. These priorities give the team a way to make trade-offs when the room, budget or timing cannot support every idea at once. A long list of unrelated objects is less useful than a clear description of the experience you want.",
      "Annotate references instead of collecting them without context. Write one sentence about what you would borrow and one about what you would leave behind. You might love the low floral line in a photograph but not its palette, or the rhythm of repeated lights but not the table shape. This makes your references a set of instructions for discussion rather than an expectation of an exact replica.",
      "Ask for practical assumptions to be itemized when reviewing a proposal. Check which pieces, services, delivery or installation work are included, and which decisions are still open. Do not compare totals without comparing scope. Changes in quantities, access windows or venue requirements can alter a plan, so confirm how revisions will be reviewed before treating a draft as final.",
      "Close the loop with the venue and the people doing the work. Confirm the floor plan, access, setup sequence, collection arrangements and responsibility for any transitions. Keep a short list of unresolved questions and who can answer each one. Inspiration helps establish direction; a reviewed proposal and the provider’s agreed terms establish the actual scope. Saving an idea or requesting a quote does not reserve an item or book an event."
    ],
    questions: ["What is confirmed, what is a preference and what remains unverified?", "Which two design priorities should guide any trade-offs?", "Are scope, responsibilities, changes and collection arrangements clearly documented?"]
  }
} satisfies Record<string, Study>;

export function journalStudy(story: PostContent): Study {
  const title = story.title.toLowerCase();
  if (/winter|poinsettia|holiday/.test(title)) return studies.winter;
  if (/portrait|couple|bridal style/.test(title)) return studies.portrait;
  if (/cake|guestbook|signage|finishing touch/.test(title)) return studies.detail;
  if (/venue|planning|checklist|brief|before you|question/.test(title)) return studies.planning;
  if (/ceremony|aisle|arch|canop|installation|backdrop/.test(title)) return studies.ceremony;
  if (/table|dinner|sweetheart|banquet|reception/.test(title)) return studies.table;
  if (/candle|light|evening/.test(title)) return studies.light;
  if (/color|colour|palette|contrast/.test(title)) return studies.color;
  if (/flower|floral|bouquet|orchid|foliage/.test(title)) return studies.flowers;
  const text = story.tags.join(" ").toLowerCase();
  if (/winter|poinsettia|holiday/.test(text)) return studies.winter;
  if (/portrait|couple|bridal style/.test(text)) return studies.portrait;
  if (/cake|guestbook|signage|welcome sign|finishing touch/.test(text)) return studies.detail;
  if (/venue|planning|checklist|brief|before you|question/.test(text)) return studies.planning;
  if (/ceremony|aisle|arch|canop|installation|backdrop/.test(text)) return studies.ceremony;
  if (/table|dinner|sweetheart|banquet|reception/.test(text)) return studies.table;
  if (/candle|light|evening/.test(text)) return studies.light;
  if (/color|colour|palette|contrast/.test(text)) return studies.color;
  return story.category === "Flowers & foliage" || /flower|floral|bouquet|orchid|foliage/.test(text) ? studies.flowers : studies.planning;
}
const p = (text: string): JSONContent => ({ type: "paragraph", content: [{ type: "text", text }] });
const h = (text: string, level = 2): JSONContent => ({ type: "heading", attrs: { level }, content: [{ type: "text", text }] });
function deepen(story: PostContent): PostContent {
  const study = journalStudy(story);
  return { ...story, content: { ...story.content, content: [
    ...(story.content.content || []),
    h(study.title), ...study.paragraphs.slice(0, 2).map(p),
    h("The decisions behind the atmosphere", 3), ...study.paragraphs.slice(2, 4).map(p),
    h("Before you bring the idea to life", 3), p(study.paragraphs[4]),
    h("Questions to take into your design conversation", 3),
    { type: "bulletList", content: study.questions.map(text => ({ type: "listItem", content: [p(text)] })) }
  ] } };
}

// Expand only unchanged, shipped editorial. Never overwrite a custom article,
// an owner's revised prose, a trashed post, or an unpublished working draft.
// Content comparison makes this idempotent even before a browser-local save.
export function deepenKnownJournal(posts: JournalPost[], originals: JournalPost[]): JournalPost[] {
  const sources = new Map(originals.map(post => [post.id, post]));
  return posts.map(post => {
    const source = sources.get(post.id);
    if (!source || post.status === "trash") return post;
    const matches = (story: PostContent, baseline: PostContent) => story.title === baseline.title && JSON.stringify(story.content) === JSON.stringify(baseline.content);
    const working = source.published && post.status === "published" && matches(post, source) ? deepen(post).content : post.content;
    const published = post.published && source.published && matches(post.published, source.published) ? deepen(post.published) : post.published;
    return working === post.content && published === post.published ? post : { ...post, content: working, published };
  });
}
