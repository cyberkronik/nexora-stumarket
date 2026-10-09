import {
  BookOpen,
  Gamepad2,
  Headphones,
  Home,
  Laptop,
  Scissors,
  Shirt,
  ShoppingBag,
  Smartphone,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  phones: Smartphone,
  phone: Smartphone,
  hair: Scissors,
  clothes: Shirt,
  clothing: Shirt,
  gadgets: Headphones,
  home: Home,
  electronics: Laptop,
  textbooks: BookOpen,
  services: Wrench,
  games: Gamepad2,
};

export const categoryIcon = (id?: string): LucideIcon =>
  (id && ICONS[id]) || ShoppingBag;
