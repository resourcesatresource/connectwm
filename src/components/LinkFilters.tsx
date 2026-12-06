import { ArrowDown01Icon, Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

const sortOptions = [
  { value: "original", label: "Original order" },
  { value: "name", label: "Name" },
  { value: "created", label: "Recently added" },
  { value: "updated", label: "Recently updated" },
];

interface LinkFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  sortBy: string;
  onSortChange: (value: string) => void;
}

export default function LinkFilters({ search, onSearchChange, sortBy, onSortChange }: LinkFiltersProps) {
  const selectedLabel = sortOptions.find((option) => option.value === sortBy)?.label ?? "Original order";

  return (
    <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_14rem] sm:items-end">
      <div className="space-y-2">
        <Label htmlFor="link-search" className="text-muted-foreground">Search links</Label>
        <div className="relative">
          <HugeiconsIcon icon={Search01Icon} size={18} strokeWidth={1.8} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input id="link-search" type="search" value={search} onChange={(event) => onSearchChange(event.target.value)} placeholder="Search name, URL or description" className="h-12 rounded-2xl border-border/70 bg-card/60 pl-11 pr-4 text-base shadow-sm" />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="link-sort" className="text-muted-foreground">Sort links</Label>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button id="link-sort" type="button" variant="outline" className="h-12 w-full justify-between rounded-2xl border-border/70 bg-card/60 px-4 text-left font-normal shadow-sm">
              <span className="truncate">{selectedLabel}</span>
              <HugeiconsIcon icon={ArrowDown01Icon} size={18} strokeWidth={1.8} className="ml-3 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[var(--radix-dropdown-menu-trigger-width)] min-w-[12rem]">
            <DropdownMenuRadioGroup value={sortBy} onValueChange={onSortChange}>
              {sortOptions.map((option) => <DropdownMenuRadioItem key={option.value} value={option.value}>{option.label}</DropdownMenuRadioItem>)}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
