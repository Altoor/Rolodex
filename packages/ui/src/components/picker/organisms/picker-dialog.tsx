"use client";

import { Plus } from "lucide-react";
import { Button } from "#components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "#components/ui/dialog";
import { Spinner } from "#components/ui/spinner";
import { ErrorState } from "#components/feedback/error-state";
import type { EntityPickerModel } from "../use-entity-picker";
import { PickerFavoritesToggle } from "../molecules/picker-favorites-toggle";
import { PickerSearchField } from "../molecules/picker-search-field";
import { PickerTypeFilters } from "../molecules/picker-type-filters";
import { PickerResults } from "./picker-results";

interface PickerDialogProps {
  picker: EntityPickerModel;
  label: string;
  title: string;
  description?: string;
  error?: unknown;
  loading: boolean;
  emptyMessage: string;
  createNewLabel: string;
  onCreateNew?: () => void;
}

/** Modal shell: search, filters, grouped results, and the create action. */
export function PickerDialog({
  picker,
  label,
  title,
  description,
  error,
  loading,
  emptyMessage,
  createNewLabel,
  onCreateNew,
}: PickerDialogProps) {
  const {
    open,
    setOpenState,
    query,
    updateQuery,
    typeFilter,
    updateTypeFilter,
    favoritesOnly,
    toggleFavoritesOnly,
    activeIndex,
    setActiveIndex,
    baseId,
    searchId,
    listboxId,
    titleId,
    descriptionId,
    sections,
    flatOptions,
    activeOptionId,
    sectionCollapsed,
    toggleSection,
    selectOption,
    onSearchKeyDown,
    registerOptionRef,
    typeFilters,
    prefs,
  } = picker;

  return (
    <Dialog open={open} onOpenChange={setOpenState}>
      <DialogContent
        className="max-w-2xl gap-3"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
      >
        <DialogHeader>
          <DialogTitle id={titleId}>{title}</DialogTitle>
          {description ? (
            <DialogDescription id={descriptionId}>
              {description}
            </DialogDescription>
          ) : null}
        </DialogHeader>

        <div className="flex flex-col gap-2">
          <PickerSearchField
            id={searchId}
            label={label}
            value={query}
            listboxId={listboxId}
            activeOptionId={activeOptionId}
            open={open}
            onQueryChange={updateQuery}
            onKeyDown={onSearchKeyDown}
          />

          <PickerTypeFilters
            filters={typeFilters}
            value={typeFilter}
            onChange={updateTypeFilter}
          />

          <PickerFavoritesToggle
            active={favoritesOnly}
            onToggle={toggleFavoritesOnly}
          />

          {error ? (
            <ErrorState
              title={`Could not load ${label.toLowerCase()}`}
              error={error}
            />
          ) : loading ? (
            <div className="flex items-center justify-center p-6">
              <Spinner />
            </div>
          ) : (
            <PickerResults
              listboxId={listboxId}
              label={title}
              baseId={baseId}
              sections={sections}
              flatOptions={flatOptions}
              activeIndex={activeIndex}
              selectedValue={picker.value}
              emptyMessage={emptyMessage}
              favoritesOnly={favoritesOnly}
              sectionCollapsed={sectionCollapsed}
              onToggleSection={toggleSection}
              onActivate={setActiveIndex}
              onSelect={selectOption}
              isFavorite={prefs.isFavorite}
              onToggleFavorite={prefs.toggleFavorite}
              registerOptionRef={registerOptionRef}
            />
          )}

          {onCreateNew ? (
            <Button
              type="button"
              variant="outline"
              className="justify-start"
              onClick={() => {
                setOpenState(false);
                onCreateNew();
              }}
            >
              <Plus />
              {createNewLabel}
            </Button>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
