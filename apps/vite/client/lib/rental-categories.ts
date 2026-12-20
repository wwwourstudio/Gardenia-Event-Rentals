// Display aliases only; owner-assigned product categories remain unchanged.
const collections = [
  { name: "Decorative Walls", short: "Decorative walls", aliases: ["Decorative walls"] },
  { name: "Arches, Canopies and Cabanas", short: "Arches & canopies", aliases: ["Arches & backdrops", "Arches, Canopies & Cabanas"] },
  { name: "Pedestals", short: "Pedestals", aliases: [] },
  { name: "Tablecloths", short: "Tablecloths", aliases: ["Tables & linens"] },
  { name: "Glassware", short: "Glassware", aliases: ["Tabletop & glassware"] },
  { name: "Sweetheart Tables", short: "Sweetheart tables", aliases: [] },
  { name: "Candelabras, Lanterns and Candleholders", short: "Candlelight", aliases: ["Candlelight", "Candelabras, Lanterns & Candleholders"] },
];

const findCollection = (name: string) => collections.find(collection =>
  [collection.name, ...collection.aliases].some(alias => alias.toLowerCase() === name.toLowerCase())
);
export const rentalCategoryLabel = (name: string) => findCollection(name)?.name ?? name;
export const rentalCategoryShortLabel = (name: string) => findCollection(name)?.short ?? name;
export const sameRentalCategory = (actual: string, selected: string) =>
  rentalCategoryLabel(actual).toLowerCase() === rentalCategoryLabel(selected).toLowerCase();
