import type { ImageMetadata } from 'astro';
import site from '../content/site.json';
import { LANG_META, type Lang } from '../i18n/ui';
import type { AllergenCode } from './allergens';

/* ---------------------------------------------------------------- Typen */

export interface Dish {
  name: string;
  description?: string;
  name_en?: string;
  description_en?: string;
  name_nl?: string;
  description_nl?: string;
  name_pl?: string;
  description_pl?: string;
  name_cs?: string;
  description_cs?: string;
  group?: string;
  group_en?: string;
  group_nl?: string;
  group_pl?: string;
  group_cs?: string;
  price: string;
  size?: string;
  price2?: string;
  size2?: string;
  allergens?: AllergenCode[];
  tags?: ('vegetarian' | 'vegan' | 'spicy')[];
  recommended?: boolean;
  soldOut?: boolean;
  hidden?: boolean;
  image?: string | null;
  /** Echter 3D-Scan (GLB), z. B. aus Polycam – ersetzt das automatisch erzeugte Teller-Modell */
  model3d?: string | null;
  /** Optional: USDZ für iPhone (sonst wird es automatisch aus dem GLB erzeugt) */
  model3dIos?: string | null;
}

export interface Category {
  slug: string;
  name: string;
  name_en?: string;
  name_nl?: string;
  name_pl?: string;
  name_cs?: string;
  order?: number;
  hidden?: boolean;
  kind?: 'food' | 'drinks';
  image?: string | null;
  note?: string;
  note_en?: string;
  note_nl?: string;
  note_pl?: string;
  note_cs?: string;
  dishes: Dish[];
}

export type Site = typeof site;
export { site };

/* ------------------------------------------------------------- Bilder */

// Alle Bilder unter src/assets/images werden beim Build von Astro optimiert (AVIF/WebP, passende Größen).
const IMAGES = import.meta.glob<ImageMetadata>('/src/assets/images/**/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP}', {
  eager: true,
  import: 'default',
});

export function resolveImage(path?: string | null): ImageMetadata | undefined {
  if (!path) return undefined;
  const key = path.startsWith('/') ? path : `/${path}`;
  return IMAGES[key];
}

/** Automatische Zuordnung: Datei „src/assets/images/dishes/<gerichtname>.jpg" wird zum Foto des Gerichts. */
const DISH_IMAGES_BY_SLUG = new Map<string, ImageMetadata>();
for (const [key, img] of Object.entries(IMAGES)) {
  const m = key.match(/^\/src\/assets\/images\/dishes\/(.+)\.\w+$/);
  if (m) DISH_IMAGES_BY_SLUG.set(slugify(m[1].split('/').pop()!), img);
}

export function dishImage(dish: Dish, categorySlug: string): ImageMetadata | undefined {
  return (
    resolveImage(dish.image) ??
    DISH_IMAGES_BY_SLUG.get(slugify(dish.name)) ??
    DISH_IMAGES_BY_SLUG.get(`${categorySlug}-${slugify(dish.name)}`)
  );
}

/* --------------------------------------------------------- Speisekarte */

const MENU_FILES = import.meta.glob<Omit<Category, 'slug'>>('/src/content/menu/*.json', { eager: true, import: 'default' });

export function getMenu(): Category[] {
  return Object.entries(MENU_FILES)
    .map(([file, data]) => ({ ...data, slug: file.split('/').pop()!.replace(/\.json$/, '') }))
    .filter((c) => !c.hidden)
    .map((c) => ({ ...c, dishes: (c.dishes ?? []).filter((d) => !d.hidden) }))
    .filter((c) => c.dishes.length > 0)
    .sort((a, b) => (a.order ?? 100) - (b.order ?? 100) || a.name.localeCompare(b.name, 'de'));
}

/* ------------------------------------------------------------- Helfer */

/** Liefert das Feld in der gewünschten Sprache; Fallback (NL/PL/CS) → Englisch → Deutsch. */
export function loc<T extends object>(obj: T, field: string, lang: Lang): string {
  const o = obj as Record<string, unknown>;
  const chain = lang === 'de' ? [field] : lang === 'en' ? [`${field}_en`, field] : [`${field}_${lang}`, `${field}_en`, field];
  for (const k of chain) {
    const v = o[k];
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return '';
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** "13,50" | "13.5" → 13.5 */
export function parsePrice(p?: string): number | undefined {
  if (!p) return undefined;
  const n = Number(String(p).replace(/[^\d,.-]/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : undefined;
}

export function formatPrice(p: string | undefined, lang: Lang): string {
  const n = parsePrice(p);
  if (n === undefined) return p ?? '';
  return new Intl.NumberFormat(LANG_META[lang].locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

export function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}

export function fullAddress() {
  return `${site.street}, ${site.zip} ${site.city}`;
}

export function mapsUrl() {
  return site.googleMapsUrl || `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${site.name}, ${fullAddress()}`)}`;
}

export function whatsappHref(text = '') {
  // api.whatsapp.com statt wa.me: die wa.me-Weiterleitung zerstört Emojis im Text
  return `https://api.whatsapp.com/send?phone=${site.whatsapp}${text ? `&text=${encodeURIComponent(text)}` : ''}`;
}

export const DAY_ORDER = ['mo', 'tu', 'we', 'th', 'fr', 'sa', 'su'] as const;
export const SCHEMA_DAYS: Record<string, string> = {
  mo: 'Monday', tu: 'Tuesday', we: 'Wednesday', th: 'Thursday', fr: 'Friday', sa: 'Saturday', su: 'Sunday',
};

/** Ausnahmsweise geschlossene Tage (Feiertage, Urlaub) – gepflegt in der Admin-Oberfläche */
export interface ClosedDay { from: string; to?: string | null; reason?: string; reason_en?: string; reason_nl?: string; reason_pl?: string; reason_cs?: string }

export function closedDays(lang: Lang) {
  return ((site as { closedDays?: ClosedDay[] }).closedDays ?? [])
    .filter((c) => c?.from)
    .map((c) => {
      const to = c.to && c.to >= c.from ? c.to : c.from;
      return { from: c.from, to, reason: loc(c, 'reason', lang) };
    })
    .sort((a, b) => a.from.localeCompare(b.from));
}

/** "2026-12-24" → "Do., 24.12." in der jeweiligen Sprache */
export function formatClosedDate(iso: string, locale: string) {
  return new Intl.DateTimeFormat(locale, { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`));
}

/** Öffnungszeiten ohne die wöchentlichen Ruhetage (Admin: „Ruhetage") */
export function weeklyHours() {
  const rest = new Set<string>((site as { restDays?: string[] }).restDays ?? []);
  return site.openingHours.filter((h) => !rest.has(h.day));
}

export function hoursByDay() {
  const hours = weeklyHours();
  return DAY_ORDER.map((day) => ({
    day,
    slots: hours.filter((h) => h.day === day).map((h) => ({ open: h.open, close: h.close })),
  }));
}
