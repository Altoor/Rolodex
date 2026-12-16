"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "#components/ui/dropdown-menu";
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
import { Menu } from "lucide-react";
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
  { href: "/evaluations", label: "Evaluations", requiresAuth: true },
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

  const labelFor = (item: NavItem) =>
    item.href === "/user" && user ? `User · ${user.name}` : item.label;

  const renderItem = (item: NavItem, className?: string) => {
    const active = isActive(item.href, currentPath);

    return (
      <NavigationMenuItem key={item.href} className={className}>
        <NavigationMenuLink
          href={item.href}
          className={navigationMenuTriggerStyle()}
          data-active={active ? "true" : undefined}
          aria-current={active ? "page" : undefined}
        >
          {labelFor(item)}
        </NavigationMenuLink>
      </NavigationMenuItem>
    );
  };

  /** Compact dropdown entry used by the small-screen burger menu. */
  const renderMobileItem = (item: NavItem) => {
    const active = isActive(item.href, currentPath);

    return (
      <DropdownMenuItem
        key={item.href}
        render={<a href={item.href} />}
        className={active ? "bg-muted" : undefined}
      >
        <span aria-current={active ? "page" : undefined}>{labelFor(item)}</span>
      </DropdownMenuItem>
    );
  };

  const advancedItems = ADVANCED_ITEMS.filter(isVisible);
  const trailingItems = TRAILING_ITEMS.filter(isVisible);
  const moreItems = [...advancedItems, ...trailingItems];

  return (
    <header className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4">
      <NavigationMenu>
        <NavigationMenuList>
          {LEADING_ITEMS.filter(isVisible).map((item) => renderItem(item))}

          {/* Widescreen: keep the advanced/trailing items inline. */}
          {advancedItems.length > 0 ? (
            <NavigationMenuItem className="hidden md:block">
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

          {trailingItems.map((item) => renderItem(item, "hidden md:block"))}

          {/* Small screens: Main, Todos, Files stay visible; the rest moves
              into this menu. */}
          {moreItems.length > 0 ? (
            <NavigationMenuItem className="md:hidden">
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <button
                      type="button"
                      aria-label="More navigation"
                      className={navigationMenuTriggerStyle()}
                    >
                      <Menu className="size-4" aria-hidden="true" />
                    </button>
                  }
                />
                <DropdownMenuContent align="end" className="min-w-48">
                  {advancedItems.map(renderMobileItem)}
                  {advancedItems.length > 0 && trailingItems.length > 0 ? (
                    <DropdownMenuSeparator />
                  ) : null}
                  {trailingItems.map(renderMobileItem)}
                </DropdownMenuContent>
              </DropdownMenu>
            </NavigationMenuItem>
          ) : null}
        </NavigationMenuList>
      </NavigationMenu>
      {loading ? <Spinner /> : null}
    </header>
  );
}
