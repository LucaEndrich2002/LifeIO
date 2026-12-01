export type NavigationIcon =
  "home" | "money" | "plan" | "goals" | "ai" | "notifications" | "profile";

export type NavigationItem = {
  href: string;
  label: string;
  icon: NavigationIcon;
  exact?: boolean;
};

export const navigation = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/money", label: "Money", icon: "money" },
  { href: "/plan", label: "Plan", icon: "plan" },
  { href: "/goals", label: "Goals", icon: "goals" },
  { href: "/ai", label: "AI", icon: "ai" },
] as const;

export const accountNavigation = [
  { href: "/account/home", label: "Home", icon: "home" },
  { href: "/account/money", label: "Money", icon: "money" },
  { href: "/account/plan", label: "Plan", icon: "plan" },
  { href: "/account/goals", label: "Goals", icon: "goals" },
  { href: "/account/ai", label: "AI", icon: "ai" },
  { href: "/account/notifications", label: "Hinweise", icon: "notifications" },
  { href: "/account", label: "Profil", icon: "profile", exact: true },
] as const;
