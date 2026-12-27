/** Die 14 Hauptallergene nach EU-Verordnung 1169/2011, Kennzeichnung A–R gemäß österreichischer Codex-Empfehlung. */
export const ALLERGENS = {
  A: { de: 'Glutenhaltiges Getreide', en: 'Cereals containing gluten', nl: 'Glutenbevattende granen', pl: 'Zboża zawierające gluten', cs: 'Obiloviny obsahující lepek' },
  B: { de: 'Krebstiere', en: 'Crustaceans', nl: 'Schaaldieren', pl: 'Skorupiaki', cs: 'Korýši' },
  C: { de: 'Eier', en: 'Eggs', nl: 'Eieren', pl: 'Jaja', cs: 'Vejce' },
  D: { de: 'Fisch', en: 'Fish', nl: 'Vis', pl: 'Ryby', cs: 'Ryby' },
  E: { de: 'Erdnüsse', en: 'Peanuts', nl: "Pinda's", pl: 'Orzeszki ziemne', cs: 'Arašídy' },
  F: { de: 'Soja', en: 'Soybeans', nl: 'Soja', pl: 'Soja', cs: 'Sója' },
  G: { de: 'Milch & Laktose', en: 'Milk & lactose', nl: 'Melk & lactose', pl: 'Mleko i laktoza', cs: 'Mléko a laktóza' },
  H: { de: 'Schalenfrüchte (Nüsse)', en: 'Tree nuts', nl: 'Noten', pl: 'Orzechy', cs: 'Skořápkové plody (ořechy)' },
  L: { de: 'Sellerie', en: 'Celery', nl: 'Selderij', pl: 'Seler', cs: 'Celer' },
  M: { de: 'Senf', en: 'Mustard', nl: 'Mosterd', pl: 'Gorczyca', cs: 'Hořčice' },
  N: { de: 'Sesam', en: 'Sesame', nl: 'Sesamzaad', pl: 'Sezam', cs: 'Sezam' },
  O: { de: 'Schwefeldioxid & Sulfite', en: 'Sulphur dioxide & sulphites', nl: 'Zwaveldioxide & sulfieten', pl: 'Dwutlenek siarki i siarczyny', cs: 'Oxid siřičitý a siřičitany' },
  P: { de: 'Lupinen', en: 'Lupin', nl: 'Lupine', pl: 'Łubin', cs: 'Vlčí bob (lupina)' },
  R: { de: 'Weichtiere', en: 'Molluscs', nl: 'Weekdieren', pl: 'Mięczaki', cs: 'Měkkýši' },
} as const;

export type AllergenCode = keyof typeof ALLERGENS;
export const ALLERGEN_CODES = Object.keys(ALLERGENS) as AllergenCode[];
