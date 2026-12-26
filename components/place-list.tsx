import { Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Slider } from "@/components/ui/slider"
import { TypeMark } from "@/components/type-mark"
import { ELEVATION_LIMIT, formatElevation, isFiltered, NO_FILTERS, type Filters, type Place } from "@/lib/places"

interface PlaceListProps {
  places: Place[]
  shown: Place[]
  filters: Filters
  hoveredId: string | null
  onFiltersChange: (filters: Filters) => void
  onSelect: (id: string) => void
  onHover: (id: string | null) => void
}

const unique = (values: string[]) => [...new Set(values.filter(Boolean))].sort()
const toggle = (values: string[], value: string) =>
  values.includes(value) ? values.filter((other) => other !== value) : [...values, value]

export function PlaceList({ places, shown, filters, hoveredId, onFiltersChange, onSelect, onHover }: PlaceListProps) {
  const types = unique(places.map((place) => place.type))
  const regions = unique(places.map((place) => place.region))
  const filtered = isFiltered(filters)
  const [min, max] = filters.elevation

  return (
    <>
      <div className="space-y-4 border-b border-border bg-background p-4 lg:px-6">
        <div className="relative">
          <Search aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Search places"
            placeholder="Search places or wildlife"
            value={filters.search}
            onChange={(event) => onFiltersChange({ ...filters, search: event.target.value })}
            className="h-11 pl-9 text-base md:text-base"
          />
        </div>

        <ToggleGroup
          label="Type of place"
          options={types}
          active={filters.types}
          onToggle={(type) => onFiltersChange({ ...filters, types: toggle(filters.types, type) })}
          withMark
        />
        {regions.length > 1 && (
          <ToggleGroup
            label="Region"
            options={regions}
            active={filters.regions}
            onToggle={(region) => onFiltersChange({ ...filters, regions: toggle(filters.regions, region) })}
          />
        )}

        <div>
          <div className="flex justify-between gap-4 text-sm">
            <span className="font-semibold">Elevation</span>
            <span className="text-muted-foreground">
              {min.toLocaleString("en-US")} to {max.toLocaleString("en-US")} m
            </span>
          </div>
          <Slider
            thumbLabels={["Lowest elevation in metres", "Highest elevation in metres"]}
            value={filters.elevation}
            onValueChange={([low, high]) => onFiltersChange({ ...filters, elevation: [low, high] })}
            min={0}
            max={ELEVATION_LIMIT}
            step={100}
            className="h-11"
          />
        </div>
      </div>

      <div className="flex min-h-13 items-center justify-between gap-3 pl-4 pr-2 lg:pl-6 lg:pr-4">
        <h2 aria-live="polite" className="text-[15px] font-semibold">
          {filtered ? `${shown.length} of ${places.length} places` : `${places.length} places, highest first`}
        </h2>
        {filtered && (
          <Button variant="ghost" className="h-11 underline underline-offset-4" onClick={() => onFiltersChange(NO_FILTERS)}>
            Clear filters
          </Button>
        )}
      </div>

      {shown.length === 0 ? (
        <p className="border-t border-border px-4 py-6 text-[15px] lg:px-6">
          No places match. Try a wider elevation range or fewer types.
        </p>
      ) : (
        <ul className="border-t border-border">
          {[...shown]
            .sort((a, b) => b.elevation - a.elevation)
            .map((place) => (
              <li key={place.id} className="border-b border-border">
                <button
                  id={`place-${place.id}`}
                  type="button"
                  onClick={() => onSelect(place.id)}
                  onMouseEnter={() => onHover(place.id)}
                  onMouseLeave={() => onHover(null)}
                  className={`flex min-h-15 w-full items-center gap-3 px-4 py-2 text-left -outline-offset-3 lg:px-6 ${
                    hoveredId === place.id ? "bg-secondary" : ""
                  }`}
                >
                  <TypeMark type={place.type} className="size-4" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-semibold leading-snug">{place.name}</span>
                    <span className="block text-sm text-muted-foreground">{place.type}</span>
                  </span>
                  <span className="whitespace-nowrap text-base font-semibold">{formatElevation(place.elevation)}</span>
                </button>
              </li>
            ))}
        </ul>
      )}
    </>
  )
}

function ToggleGroup({
  label,
  options,
  active,
  onToggle,
  withMark = false,
}: {
  label: string
  options: string[]
  active: string[]
  onToggle: (option: string) => void
  withMark?: boolean
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const on = active.includes(option)
        return (
          <button
            key={option}
            type="button"
            aria-pressed={on}
            onClick={() => onToggle(option)}
            className={`flex h-11 items-center gap-2 rounded-md border px-3 text-sm font-medium ${
              on ? "border-ink bg-ink text-white" : "border-input bg-background hover:bg-secondary"
            }`}
          >
            {withMark && <TypeMark type={option} className="size-3.5" />}
            {option}
          </button>
        )
      })}
    </div>
  )
}
