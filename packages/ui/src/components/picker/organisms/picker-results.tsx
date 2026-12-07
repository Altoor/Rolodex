"use client";

import type { PickerOption, PickerSection } from "../picker-sections";
import type { PickerItem } from "../picker-types";
import { PickerOptionRow } from "../molecules/picker-option-row";
import { PickerSectionHeader } from "../molecules/picker-section-header";

interface PickerResultsProps {
  listboxId: string;
  label: string;
  baseId: string;
  sections: PickerSection[];
  flatOptions: PickerOption[];
  activeIndex: number;
  selectedValue: string | null | undefined;
  emptyMessage: string;
  favoritesOnly: boolean;
  sectionCollapsed: (section: PickerSection) => boolean;
  onToggleSection: (sectionId: string) => void;
  onActivate: (index: number) => void;
  onSelect: (option: PickerOption) => void;
  isFavorite: (item: PickerItem) => boolean;
  onToggleFavorite: (item: PickerItem) => void;
  registerOptionRef: (index: number, element: HTMLLIElement | null) => void;
}

/** Scrollable grouped results list, including empty and collapsed states. */
export function PickerResults({
  listboxId,
  label,
  baseId,
  sections,
  flatOptions,
  activeIndex,
  selectedValue,
  emptyMessage,
  favoritesOnly,
  sectionCollapsed,
  onToggleSection,
  onActivate,
  onSelect,
  isFavorite,
  onToggleFavorite,
  registerOptionRef,
}: PickerResultsProps) {
  // Collapsible groups start collapsed, so `flatOptions` is empty on open.
  // Keep the headers visible so the user can expand a group.
  const hasOptions = sections.some((section) => section.options.length > 0);

  return (
    <div className="max-h-[55vh] overflow-y-auto rounded-lg border">
      {!hasOptions ? (
        <p className="p-4 text-sm text-muted-foreground">
          {favoritesOnly
            ? "No favorites yet. Star an item to find it here later."
            : emptyMessage}
        </p>
      ) : (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={label}
          className="flex flex-col p-1"
        >
          {sections.map((section) => {
            const collapsed = sectionCollapsed(section);
            const headerId = `${baseId}-${section.id}-label`;

            return (
              <li
                key={section.id}
                role="presentation"
                className="flex flex-col"
              >
                {section.label ? (
                  <PickerSectionHeader
                    id={headerId}
                    label={section.label}
                    description={section.description}
                    count={section.options.length}
                    pinned={section.pinned}
                    collapsible={section.collapsible}
                    collapsed={collapsed}
                    onToggle={() => onToggleSection(section.id)}
                  />
                ) : null}
                {collapsed ? null : (
                  <ul
                    role="group"
                    aria-labelledby={section.label ? headerId : undefined}
                    className="flex flex-col"
                  >
                    {section.options.map((option) => {
                      const index = flatOptions.indexOf(option);
                      const active = index === activeIndex;
                      const selected = option.value === selectedValue;

                      return (
                        <PickerOptionRow
                          key={option.key}
                          id={`${baseId}-option-${index}`}
                          option={option}
                          index={index}
                          active={active}
                          selected={selected}
                          favorite={
                            option.item != null && isFavorite(option.item)
                          }
                          onActivate={onActivate}
                          onSelect={onSelect}
                          onToggleFavorite={onToggleFavorite}
                          registerRef={registerOptionRef}
                        />
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
