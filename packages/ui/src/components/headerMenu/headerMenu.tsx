"use client";

import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "#components/ui/navigation-menu";
import { Spinner } from "#components/ui/spinner";
import { useAuth } from "../auth/auth-provider";

interface NavItem {
  href: string;
  label: string;
  requiresAuth?: boolean;
  adminOnly?: boolean;
}

const LEADING_ITEMS: NavItem[] = [
  { href: "/", label: "Main" },
  { href: "/todos", label: "Todos", requiresAuth: true },
  { href: "/files", label: "Files", requiresAuth: true },
];

const ADVANCED_ITEMS: NavItem[] = [
  { href: "/decisions", label: "Decisions", requiresAuth: true },
  { href: "/task-queue", label: "Task queue", requiresAuth: true },
  { href: "/tools", label: "Tools", requiresAuth: true },
  { href: "/models", label: "Models", requiresAuth: true },
  { href: "/api-console", label: "API", requiresAuth: true },
  { href: "/admin", label: "Admin", requiresAuth: true, adminOnly: true },
];

const TRAILING_ITEMS: NavItem[] = [
  { href: "/settings", label: "Settings", requiresAuth: true },
  { href: "/user", label: "User" },
];

const isActive = (href: string, currentPath?: string) => {
  if (!currentPath) return false;
  if (href === "/") return currentPath === "/";
  return currentPath === href || currentPath.startsWith(`${href}/`);
};

interface HeaderMenuProps {
  currentPath?: string;
}

export default function HeaderMenu({ currentPath }: HeaderMenuProps) {
  const { user, loading } = useAuth();

  const isVisible = (item: NavItem) =>
    (!item.requiresAuth || Boolean(user)) &&
    (!item.adminOnly || user?.isAdmin === true);

  const renderItem = (item: NavItem) => {
    const active = isActive(item.href, currentPath);
    const label =
      item.href === "/user" && user ? `User · ${user.name}` : item.label;

    return (
      <NavigationMenuItem key={item.href}>
        <NavigationMenuLink
          href={item.href}
          className={navigationMenuTriggerStyle()}
          data-active={active ? "true" : undefined}
          aria-current={active ? "page" : undefined}
        >
          {label}
        </NavigationMenuLink>
      </NavigationMenuItem>
    );
  };

  const advancedItems = ADVANCED_ITEMS.filter(isVisible);

  return (
    <header className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4">
      <NavigationMenu>
        <NavigationMenuList>
          {LEADING_ITEMS.filter(isVisible).map(renderItem)}

          {advancedItems.length > 0 ? (
            <NavigationMenuItem>
              <NavigationMenuTrigger>Advanced</NavigationMenuTrigger>
              <NavigationMenuContent>
                {advancedItems.map((item) => {
                  const active = isActive(item.href, currentPath);
                  return (
                    <NavigationMenuLink
                      key={item.href}
                      href={item.href}
                      data-active={active ? "true" : undefined}
                      aria-current={active ? "page" : undefined}
                    >
                      {item.label}
                    </NavigationMenuLink>
                  );
                })}
              </NavigationMenuContent>
            </NavigationMenuItem>
          ) : null}

          {TRAILING_ITEMS.filter(isVisible).map(renderItem)}
        </NavigationMenuList>
      </NavigationMenu>
      {loading ? <Spinner /> : null}
    </header>
  );
}
