type RentalCopy = { name: string; description: string; category: string };

// Exact source-copy upgrades only: owner-authored descriptions and product facts stay intact.
const rentalEdits = [
  {
    previousName: "The golden candelabra",
    name: "Gold Five-Arm Candelabra",
    previousDescription: "An elegant centerpiece for an evening that glows. Gold-finish metal with five arms. Candles and floral styling are not included.",
    description: "Five gold-finish arms lend height and a warm gleam to the table. A sculptural companion to flowers and intimate conversation. Candles and floral styling are not included.",
  },
  {
    previousName: "Glass hurricane trio",
    name: "Glass Hurricane Trio",
    previousDescription: "A trio of clear glass hurricanes in graduated heights. Beautiful in clusters along the aisle or at the center of your table. Candles not included.",
    description: "Three clear glass hurricanes in graduated heights create a gentle rhythm along an aisle or tablescape. Gather them closely for a layered glow. Candles not included.",
  },
  {
    previousName: "The golden circle arch",
    name: "Gold Circle Ceremony Arch",
    previousDescription: "Frame your most meaningful moment with a timeless gold circle. Freestanding frame rental only; floral design is quoted separately.",
    description: "A sweeping gold circle gives your vows a graceful focal point, with room for your own floral expression. Freestanding frame only; floral design is quoted separately.",
  },
  {
    previousName: "Classic crystal goblet",
    name: "Classic Clear Glass Goblet",
    previousDescription: "Beautifully clear stemware that complements every place setting. Professionally cleaned and ready for your celebration.",
    description: "Clear stemware brings lightness to a layered place setting, from the first welcome to the final toast. Professionally cleaned and ready for your celebration.",
  },
  {
    previousName: "Champagne charger plate",
    name: "Champagne Gold Charger Plate",
    previousDescription: "A warm metallic detail that brings your tablescape together. Decorative charger; dinnerware and cutlery are not included.",
    description: "A champagne-gold accent frames each place setting with a warm metallic finish. Layer with your chosen linen and dinnerware. Decorative charger only; dinnerware and cutlery are not included.",
  },
  {
    previousName: "Ivory garden table linen",
    name: "Ivory Round Table Linen",
    previousDescription: "Soft ivory linen with a graceful drape, the perfect foundation for a layered tablescape. Laundering included.",
    description: "A soft ivory drape sets a quiet foundation for flowers, glass, and candlelight. A round table linen that lets every layer of your setting speak. Laundering included.",
  },
  {
    previousName: "White display pedestal",
    name: "White Floral Display Pedestal",
    previousDescription: "A clean-lined pedestal for a statement floral arrangement, welcome display, or sculptural detail. Flowers and accessories not included.",
    description: "A clean white silhouette gives a floral arrangement or welcome display its own moment. Style alone or in a considered grouping. Flowers and accessories not included.",
  },
  {
    previousName: "The sweetheart table",
    name: "Sweetheart Dining Table",
    previousDescription: "A special place for the two of you. Our intimate sweetheart table makes a lovely focal point for your reception. Styling is additional.",
    description: "An intimate table for two at the heart of the reception. A place to pause together, framed by the celebration around you. Styling is additional.",
  },
];

export function refreshRentalCopy<T extends RentalCopy>(product: T): T {
  const edit = rentalEdits.find(item => product.name === item.previousName || product.name === item.name);
  if (!edit) return product;
  const name = product.name === edit.previousName ? edit.name : product.name;
  const description = product.description === edit.previousDescription ? edit.description : product.description;
  return name === product.name && description === product.description ? product : { ...product, name, description };
}

// Styling suggestions, not additional specifications or promises of inclusion.
export function rentalMoodNote(product: RentalCopy): string {
  switch (product.category.toLowerCase()) {
    case "candlelight":
    case "candelabras, lanterns and candleholders":
    case "candelabras, lanterns & candleholders":
      return "Sculptural accents for an evening in candlelight.";
    case "arches & backdrops":
    case "arches, canopies and cabanas":
    case "arches, canopies & cabanas":
      return "A graceful frame for your most meaningful moments.";
    case "decorative walls":
      return "A backdrop for flowers, photographs, and first impressions.";
    case "pedestals":
      return "Give a floral gesture its own place in the room.";
    case "tabletop & glassware":
    case "glassware":
      return "A considered detail, from the place setting to the toast.";
    case "tablecloths":
    case "tables & linens":
      return "Set the foundation for a beautifully layered table.";
    case "sweetheart tables":
      return "An intimate focal point for the two of you.";
    default:
      return "";
  }
}
