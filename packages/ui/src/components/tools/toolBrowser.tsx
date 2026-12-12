"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "cn";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#components/ui/card";
import { Input } from "#components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#components/ui/select";
import { Badge } from "#components/ui/badge";
import type { ToolView } from "./toolCard/tool-test-service";
import { toolIdentity } from "./toolCard/tool-test-service";

const ALL_CATEGORIES = "all";
const UNCATEGORISED = "Uncategorised";

const categoryOf = (tool: ToolView) => tool.category ?? UNCATEGORISED;

interface ToolBrowserProps {
  tools: ToolView[];
  selectedKey: string | undefined;
  onSelect: (tool: ToolView) => void;
}

/**
 * The left-hand pane of the tools page. Search matches the tool name, key,
 * description, and category; the select narrows the list to one category.
 */
export default function ToolBrowser({
  tools,
  selectedKey,
  onSelect,
}: ToolBrowserProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(ALL_CATEGORIES);

  const categories = useMemo(
    () =>
      [...new Set(tools.map(categoryOf))].sort((a, b) => a.localeCompare(b)),
    [tools],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return tools.filter((tool) => {
      if (category !== ALL_CATEGORIES && categoryOf(tool) !== category) {
        return false;
      }
      if (!needle) return true;

      return [tool.name, tool.key, tool.description, categoryOf(tool)].some(
        (value) => value?.toLowerCase().includes(needle),
      );
    });
  }, [category, query, tools]);

  const grouped = useMemo(() => {
    const groups = new Map<string, ToolView[]>();

    for (const tool of filtered) {
      const categoryName = categoryOf(tool);
      const items = groups.get(categoryName);
      if (items) {
        items.push(tool);
      } else {
        groups.set(categoryName, [tool]);
      }
    }

    return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [filtered]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tools</CardTitle>
        <CardDescription>
          {filtered.length} of {tools.length} tool
          {tools.length === 1 ? "" : "s"}
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tools…"
            aria-label="Search tools"
            className="pl-8"
          />
        </div>

        <Select
          value={category}
          onValueChange={(value) => setCategory(value ?? ALL_CATEGORIES)}
        >
          <SelectTrigger className="w-full" aria-label="Filter by category">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value={ALL_CATEGORIES}>All categories</SelectItem>
              {categories.map((name) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

        <div className="flex max-h-96 flex-col gap-4 overflow-y-auto pr-1 xl:max-h-[calc(100dvh-24rem)]">
          {grouped.length === 0 ? (
            <p className="rounded-lg border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
              No tools match this filter.
            </p>
          ) : (
            grouped.map(([categoryName, items]) => (
              <section key={categoryName} className="flex flex-col gap-1.5">
                <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  {categoryName}
                </h2>
                <div className="flex flex-col gap-1">
                  {items.map((tool) => {
                    const key = toolIdentity(tool);
                    const isSelected = key === selectedKey;

                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => onSelect(tool)}
                        className={cn(
                          "flex w-full flex-col gap-1 rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                          isSelected
                            ? "border-primary bg-muted"
                            : "border-transparent hover:bg-muted",
                        )}
                      >
                        <span className="flex w-full items-center justify-between gap-2">
                          <span className="truncate font-medium">
                            {tool.name ?? "Unnamed tool"}
                          </span>
                          {tool.key ? (
                            <Badge variant="secondary" className="shrink-0">
                              {tool.key}
                            </Badge>
                          ) : null}
                        </span>
                        {tool.description ? (
                          <span className="line-clamp-2 text-xs text-muted-foreground">
                            {tool.description}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
