import {
  Boxes,
  Gamepad2,
  Gauge,
  LayoutDashboard,
  Palette,
  Syringe,
  Unlock,
  Wrench,
  type LucideIcon,
} from "lucide-react";

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  injectors: Syringe,
  trainers: Gamepad2,
  "visual-mods": Palette,
  "tools-utilities": Wrench,
  "cracked-loaders": Unlock,
  performance: Gauge,
  interface: LayoutDashboard,
};

export function categoryIcon(slug: string | undefined): LucideIcon {
  if (!slug) return Boxes;
  return CATEGORY_ICONS[slug] ?? Boxes;
}
