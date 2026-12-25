import type { AirtableLocation } from "@/lib/airtable"

export type Place = AirtableLocation

export const ELEVATION_LIMIT = 9000

export interface Filters {
  search: string
  types: string[]
  regions: string[]
  elevation: [number, number]
}

export const NO_FILTERS: Filters = { search: "", types: [], regions: [], elevation: [0, ELEVATION_LIMIT] }

export function isFiltered(filters: Filters) {
  return (
    filters.search.trim() !== "" ||
    filters.types.length > 0 ||
    filters.regions.length > 0 ||
    filters.elevation[0] > 0 ||
    filters.elevation[1] < ELEVATION_LIMIT
  )
}

export function filterPlaces(places: Place[], { search, types, regions, elevation }: Filters) {
  const query = search.trim().toLowerCase()
  const [min, max] = elevation
  const anyElevation = min === 0 && max === ELEVATION_LIMIT
  return places.filter((place) => {
    if (types.length > 0 && !types.includes(place.type)) return false
    if (regions.length > 0 && !regions.includes(place.region)) return false
    if (!anyElevation && (!place.elevation || place.elevation < min || place.elevation > max)) return false
    if (!query) return true
    return [
      place.name,
      place.type,
      place.region,
      place.shortDescription,
      place.fullHistory,
      ...place.floraTags,
      ...place.faunaTags,
    ].some((text) => text.toLowerCase().includes(query))
  })
}

/** A missing elevation is stored as 0. */
export function formatElevation(metres: number) {
  return metres ? `${metres.toLocaleString("en-US")} m` : "Not recorded"
}

export function formatCoordinates({ latitude, longitude }: Place) {
  const lat = `${Math.abs(latitude).toFixed(2)}° ${latitude < 0 ? "S" : "N"}`
  const lon = `${Math.abs(longitude).toFixed(2)}° ${longitude < 0 ? "W" : "E"}`
  return `${lat}, ${lon}`
}
