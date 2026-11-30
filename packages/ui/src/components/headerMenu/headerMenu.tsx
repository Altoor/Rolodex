"use client";

import { cn } from "cn";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "#components/ui/navigation-menu";
import { Spinner } from "#components/ui/spinner";
import { useAuth } from "../auth/auth-provider";

// ── Types ────────────────────────────────────────────────────────────────────

/** A plain nav link (no submenu). */
interface NavItem {
  href: string;
  label: string;
  requiresAuth: boolean;
  adminOnly?: boolean;
}

/** A nav group that opens a sub-tab dropdown. */
interface NavGroup {
  label: string;
  requiresAuth?: boolean;
  adminOnly?: boolean;
  items: NavItem[];
}

// ── Navigation data ──────────────────────────────────────────────────────────

/** Top-level items visible in every header. */
const TOP_ITEMS: NavItem[] = [
  { href: "/", label: "Main", requiresAuth: false },
  { href: "/todos", label: "Todos", requiresAuth: true },
  { href: "/files", label: "Files", requiresAuth: true },
  { href: "/settings", label: "Settings", requiresAuth: true },
  { href: "/user", label: "User", requiresAuth: false },
];

/** Advanced section with sub-tabs; Admin stays admin-only. */
const ADVANCED_GROUP: NavGroup = {
  label: "Advanced",
  requiresAuth: true,
  adminOnly: false, // group visible to all authenticated users
  items: [
    { href: "/decisions", label: "Decisions", requiresAuth: true },
    { href: "/task-queue", label: "Task queue", requiresAuth: true },
    { href: "/tools", label: "Tools", requiresAuth: true },
    { href: "/models", label: "Models", requiresAuth: true },
    { href: "/api", label: "API", requiresAuth: true },
    { href: "/admin", label: "Admin", requiresAuth: true, adminOnly: true },
  ],
};

// ── Helpers ──────────────────────────────────────────────────────────────────

const isActivePath = (href: string, currentPath?: string) => {
  if (!currentPath) return false;
  if (href === "/") return currentPath === "/";
  return currentPath === href || currentPath.startsWith(`${href}/`);
};

/** Returns true when the current path belongs to a group. */
const isGroupActive = (group: NavGroup, currentPath?: string) =>
  group.items.some((item) => isActivePath(item.href, currentPath));

// ── Sub-tab navigation (imported by pages) ───────────────────────────────────

/**
 * Renders sub-tab navigation for Advanced pages.
 * Each page passes its own list of sub-tabs.
 */
export interface SubTab {
  href: string;
  label: string;
}

export interface SubTabNavigationProps {
  tabs: SubTab[];
  currentPath?: string;
}

export function SubTabNavigation({ tabs, currentPath }: SubTabNavigationProps) {
  if (tabs.length === 0) return null;

  return (
    <nav
      className="flex gap-1 border-b"
      role="tablist"
      aria-label="Advanced sub-tabs"
    >
      {tabs.map((tab) => {
        const active = isActivePath(tab.href, currentPath);
        return (
          <NavigationMenuItem key={tab.href}>
            <NavigationMenuLink
              href={tab.href}
              className={cn(
                "inline-flex h-9 items-center justify-center rounded-t-lg border-b-2 border-transparent px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground hover:border-b-primary/50 data-[active=true]:border-b-primary data-[active=true]:font-semibold data-[active=true]:text-foreground",
                active && "data-[active=true]",
              )}
              data-active={active ? "true" : "false"}
              aria-current={active ? "page" : undefined}
              role="tab"
            >
              {tab.label}
            </NavigationMenuLink>
          </NavigationMenuItem>
        );
      })}
    </nav>
  );
}

/** The set of sub-tabs that all belong to a given Advanced page. */
const ADVANCED_SUB_TABS: SubTab[] = [
  { href: "/decisions", label: "Decisions" },
  { href: "/task-queue", label: "Task queue" },
  { href: "/tools", label: "Tools" },
  { href: "/models", label: "Models" },
  { href: "/api", label: "API" },
  { href: "/admin", label: "Admin" },
];

/** Check whether a path is an Advanced page (has sub-tabs). */
const isAdvancedPage = (currentPath?: string) => {
  if (!currentPath) return false;
  return ADVANCED_SUB_TABS.some((tab) => isActivePath(tab.href, currentPath));
};

// ── Main component ───────────────────────────────────────────────────────────

interface HeaderMenuProps {
  currentPath?: string;
}

export default function HeaderMenu({ currentPath }: HeaderMenuProps) {
  const { user, loading } = useAuth();

  const visibleTopItems = TOP_ITEMS.filter(
    (item) =>
      (!item.requiresAuth || Boolean(user)) &&
      (!item.adminOnly || user?.isAdmin === true),
  );

  /** Index in TOP_ITEMS where Advanced should appear (after Files, before Settings). */
  const ADVANCED_INDEX = 2;

  // Advanced group is visible to all authenticated users;
  // Admin sub-item is shown only to admins.
  const visibleAdvancedItems = ADVANCED_GROUP.items.filter(
    (item) =>
      (!item.requiresAuth || Boolean(user)) &&
      (!item.adminOnly || user?.isAdmin === true),
  );

  const groupActive = isGroupActive(ADVANCED_GROUP, currentPath);

  // Determine which sub-tabs to show on the Advanced pages.
  // If the user is not an admin, hide the Admin tab from sub-navigation.
  const subTabs = visibleAdvancedItems.map((item) => ({
    href: item.href,
    label: item.label,
  }));

  return (
    <header className="border-b">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-2 px-4 py-3 md:px-6">
        <NavigationMenu className="min-w-0 flex-1">
          <NavigationMenuList className="w-full flex-wrap justify-start gap-1">
            {/* Top-level items, split around Advanced */}
            {visibleTopItems.slice(0, ADVANCED_INDEX).map((item) => {
              const active = isActivePath(item.href, currentPath);

              return (
                <NavigationMenuItem key={item.href}>
                  <NavigationMenuLink
                    href={item.href}
                    className={cn(
                      "max-w-48",
                      active && "bg-muted font-semibold",
                    )}
                    aria-current={active ? "page" : undefined}
                  >
                    <span className="truncate">{item.label}</span>
                  </NavigationMenuLink>
                </NavigationMenuItem>
              );
            })}

            {/* Advanced dropdown */}
            {visibleAdvancedItems.length > 0 && (
              <NavigationMenuItem>
                <NavigationMenuTrigger
                  className={cn(
                    groupActive && "bg-muted font-semibold",
                  )}
                >
                  {ADVANCED_GROUP.label}
                </NavigationMenuTrigger>
                {visibleAdvancedItems.length > 0 && (
                  <NavigationMenuContent>
                    <div className="flex flex-col gap-0.5 p-1">
                      {visibleAdvancedItems.map((item) => {
                        const active = isActivePath(
                          item.href,
                          currentPath,
                        );
                        return (
                          <NavigationMenuLink
                            key={item.href}
                            href={item.href}
                            className={cn(
                              "flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors hover:bg-muted data-[active=true]:bg-muted/50 data-[active=true]:font-semibold",
                            )}
                            data-active={active ? "true" : "false"}
                            aria-current={active ? "page" : undefined}
                          >
                            {item.label}
                          </NavigationMenuLink>
                        );
                      })}
                    </div>
                  </NavigationMenuContent>
                )}
              </NavigationMenuItem>
            )}

            {/* Top-level items after Advanced */}
            {visibleTopItems.slice(ADVANCED_INDEX).map((item) => {
              const active = isActivePath(item.href, currentPath);
              const label =
                item.href === "/user" && user
                  ? `User · ${user.name}`
                  : item.label;

              return (
                <NavigationMenuItem key={item.href}>
                  <NavigationMenuLink
                    href={item.href}
                    className={cn(
                      "max-w-48",
                      active && "bg-muted font-semibold",
                    )}
                    aria-current={active ? "page" : undefined}
                  >
                    <span className="truncate">{label}</span>
                  </NavigationMenuLink>
                </NavigationMenuItem>
              );
            })}
          </NavigationMenuList>
        </NavigationMenu>
        {loading ? <Spinner /> : null}
      </div>

      {/* Sub-tab navigation for Advanced pages */}
      {subTabs.length > 0 &&
      isAdvancedPage(currentPath) &&
      visibleAdvancedItems.length > 0 ? (
        <div className="mx-auto w-full max-w-6xl px-4 md:px-6">
          <SubTabNavigation tabs={subTabs} currentPath={currentPath} />
        </div>
      ) : null}
    </header>
  );
}

export {
  isActivePath,
  ADVANCED_SUB_TABS,
  isAdvancedPage,
};
