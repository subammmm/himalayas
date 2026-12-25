"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { ElevationProfile } from "@/components/elevation-profile"
import { LocationDetails } from "@/components/location-details"
import { MapContainer } from "@/components/map-container"
import { PlaceList } from "@/components/place-list"
import { filterPlaces, NO_FILTERS, type Filters, type Place } from "@/lib/places"

export function Archive({ places }: { places: Place[] }) {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const panel = useRef<HTMLElement>(null)
  const returnFocusTo = useRef<string | null>(null)

  const shown = useMemo(() => filterPlaces(places, filters), [places, filters])
  const selected = places.find((place) => place.id === selectedId) ?? null

  const close = () => {
    // The button being used is about to disappear, so put focus back on the place in the list.
    if (panel.current?.contains(document.activeElement)) returnFocusTo.current = selectedId
    setSelectedId(null)
  }

  useEffect(() => {
    if (selectedId) {
      panel.current?.scrollTo({ top: 0 })
      const heading = document.getElementById("place-heading")
      // Chosen from the list: the list is gone, so focus moves on. Chosen on the map or profile: focus stays there.
      if (document.activeElement === document.body) heading?.focus()
      else heading?.scrollIntoView({ block: "nearest" })
    } else if (returnFocusTo.current) {
      document.getElementById(`place-${returnFocusTo.current}`)?.focus()
      returnFocusTo.current = null
    }
  }, [selectedId])

  return (
    <div
      onKeyDown={(event) => {
        if (event.key === "Escape" && selectedId) close()
      }}
      className="flex flex-col sheet:grid sheet:h-dvh sheet:grid-cols-[300px_minmax(0,1fr)] sheet:grid-rows-[auto_minmax(0,1fr)_auto] lg:sheet:grid-cols-[380px_minmax(0,1fr)]"
    >
      <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-b-2 border-ink px-4 py-3 sheet:col-span-2 lg:px-6">
        <h1 className="wide-type text-xl font-bold tracking-tight lg:text-2xl">Himalayan Research Archive</h1>
        {places.some((place) => place.sample) && (
          <p className="border-l-4 border-signal pl-3 text-[15px] font-semibold">Sample data, not real research</p>
        )}
      </header>

      <main className="contents">
        <section
          aria-label="Places on the map"
          className="relative h-[46svh] min-h-72 sheet:col-start-2 sheet:row-start-2 sheet:h-auto sheet:min-h-0"
        >
          <MapContainer
            places={shown}
            selected={selected}
            hoveredId={hoveredId}
            onSelect={setSelectedId}
            onHover={setHoveredId}
          />
        </section>

        <ElevationProfile
          places={places}
          shown={shown}
          range={filters.elevation}
          selectedId={selectedId}
          hoveredId={hoveredId}
          onSelect={setSelectedId}
          onHover={setHoveredId}
        />

        <section
          ref={panel}
          aria-label={selected ? "Place record" : "Places"}
          className="bg-snow sheet:col-start-1 sheet:row-start-2 sheet:overflow-y-auto sheet:border-r sheet:border-ink"
        >
          {selected ? (
            <LocationDetails place={selected} onClose={close} />
          ) : (
            <PlaceList
              places={places}
              shown={shown}
              filters={filters}
              hoveredId={hoveredId}
              onFiltersChange={setFilters}
              onSelect={setSelectedId}
              onHover={setHoveredId}
            />
          )}
        </section>
      </main>

      <p aria-live="polite" className="sr-only">
        {selected ? `${selected.name} selected. Its record is open.` : ""}
      </p>
    </div>
  )
}
