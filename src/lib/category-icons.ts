import {
  Atom,
  Brain,
  Feather,
  Globe,
  HandHeart,
  Rocket,
  ScrollText,
  Sprout,
  type LucideIcon,
} from "lucide-react";

/**
 * أيقونة كل تصنيف حسب slug.
 * اختيرت أيقونات تعبّر عن روح التصنيف لا عن معناه الحرفي فقط.
 */
export const categoryIcons: Record<string, LucideIcon> = {
  novels: Feather,
  "self-development": Sprout,
  religion: HandHeart,
  history: ScrollText,
  philosophy: Brain,
  science: Atom,
  kids: Rocket,
  languages: Globe,
};

export function getCategoryIcon(slug: string): LucideIcon {
  return categoryIcons[slug] ?? Feather;
}
