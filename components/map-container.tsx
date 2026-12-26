"use client"

import { useEffect, useRef, useState } from "react"
import type { LngLatBoundsLike, Map as MapboxMap, Marker } from "mapbox-gl"
import Supercluster from "supercluster"
import { typePath } from "@/components/type-mark"
import { formatElevation, type Place } from "@/lib/places"

interface MapContainerProps {
  places: Place[]
  selected: Place | null
  hoveredId: string | null
  onSelect: (id: string) => void
  onHover: (id: string | null) => void
}

type StyleName = "survey" | "satellite"

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || ""

const STYLES: Record<StyleName, string> = {
  survey: "mapbox://styles/mapbox/light-v11",
  satellite: "mapbox://styles/mapbox/satellite-streets-v12",
}

const NEPAL: LngLatBoundsLike = [80, 26.3, 88.3, 30.5]
const FIT = { padding: { top: 110, right: 90, bottom: 90, left: 90 }, maxZoom: 10 }
const SELECTED_ZOOM = 11

function boundsOf(places: Place[]): LngLatBoundsLike {
  if (places.length === 0) return NEPAL
  const lon = places.map((place) => place.longitude)
  const lat = places.map((place) => place.latitude)
  return [Math.min(...lon), Math.min(...lat), Math.max(...lon), Math.max(...lat)]
}

export function MapContainer({ places, selected, hoveredId, onSelect, onHover }: MapContainerProps) {
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<MapboxMap | null>(null)
  const makeMarker = useRef<((element: HTMLElement) => Marker) | null>(null)
  const pins = useRef(new Map<string, { marker: Marker; element: HTMLElement; ids: string[] }>())
  const latest = useRef({ places, selected, onSelect, onHover })
  latest.current = { places, selected, onSelect, onHover }
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(!MAPBOX_TOKEN)
  const [style, setStyle] = useState<StyleName>("survey")
  const shownStyle = useRef<StyleName>("survey")

  useEffect(() => {
    if (!MAPBOX_TOKEN) return
    let cancelled = false

    import("mapbox-gl")
      .then(({ default: mapboxgl }) => {
        if (cancelled || !container.current) return
        mapboxgl.accessToken = MAPBOX_TOKEN
        // The camera is set once, from the places themselves, and drawn flat like a printed sheet.
        const instance = new mapboxgl.Map({
          container: container.current,
          style: STYLES.survey,
          projection: "mercator",
          bounds: boundsOf(latest.current.places),
          fitBoundsOptions: FIT,
          // On phones one finger scrolls the page and two fingers move the map.
          cooperativeGestures: window.matchMedia("(pointer: coarse) and (max-width: 767px)").matches,
        })
        map.current = instance
        makeMarker.current = (element) => new mapboxgl.Marker({ element })
        instance.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right")

        let loaded = false
        let movedByHand = false
        instance.on("style.load", () => {
          loaded = true
          if (shownStyle.current === "survey") drawSurveySheet(instance)
          setReady(true)
        })
        instance.on("error", () => {
          if (loaded || !map.current) return
          map.current = null
          instance.remove()
          setFailed(true)
        })
        instance.on("movestart", (event) => {
          if (event.originalEvent) movedByHand = true
        })
        instance.on("resize", () => {
          if (!movedByHand && !latest.current.selected) {
            instance.fitBounds(boundsOf(latest.current.places), { ...FIT, duration: 0 })
          }
        })
      })
      .catch(() => setFailed(true))

    return () => {
      cancelled = true
      pins.current.clear()
      map.current?.remove()
      map.current = null
    }
  }, [])

  const changeStyle = (next: StyleName) => {
    if (next === style) return
    setStyle(next)
    shownStyle.current = next
    map.current?.setStyle(STYLES[next])
  }

  // Pins. Clusters only change with the zoom level, so panning never rebuilds them.
  useEffect(() => {
    const instance = map.current
    if (!instance || !ready) return

    const index = new Supercluster<{ place: Place }>({ radius: 40, maxZoom: 16 })
    index.load(
      places.map((place) => ({
        type: "Feature",
        properties: { place },
        geometry: { type: "Point", coordinates: [place.longitude, place.latitude] },
      })),
    )

    let drawnZoom = -1
    const draw = () => {
      const zoom = Math.floor(instance.getZoom())
      if (zoom === drawnZoom) return
      drawnZoom = zoom

      const keep = new Set<string>()
      for (const feature of index.getClusters([-180, -85, 180, 85], zoom)) {
        const [longitude, latitude] = feature.geometry.coordinates
        const clusterId = "cluster_id" in feature.properties ? feature.properties.cluster_id : null
        const members =
          clusterId === null
            ? [(feature.properties as { place: Place }).place]
            : index.getLeaves(clusterId, Infinity).map((leaf) => leaf.properties.place)
        const key = members.map((place) => place.id).sort().join("|")
        keep.add(key)
        if (pins.current.has(key)) continue

        const element = createPin(members)
        element.addEventListener("click", (event) => {
          event.stopPropagation()
          if (members.length === 1) {
            latest.current.onSelect(members[0].id)
          } else {
            instance.easeTo({ center: [longitude, latitude], zoom: index.getClusterExpansionZoom(clusterId!) + 0.2 })
            // This pin splits into its places, so keep keyboard users on the map.
            instance.getCanvas().focus()
          }
        })
        element.addEventListener("mouseenter", () => latest.current.onHover(members[0].id))
        element.addEventListener("mouseleave", () => latest.current.onHover(null))
        const marker = makeMarker.current!(element).setLngLat([longitude, latitude]).addTo(instance)
        pins.current.set(key, { marker, element, ids: members.map((place) => place.id) })
      }

      for (const [key, pin] of pins.current) {
        if (keep.has(key)) continue
        pin.marker.remove()
        pins.current.delete(key)
      }
      markPins(latest.current.selected?.id ?? null, null)
    }

    draw()
    instance.on("zoom", draw)
    return () => {
      instance.off("zoom", draw)
    }
  }, [places, ready])

  const markPins = (selectedId: string | null, hotId: string | null) => {
    for (const { element, ids } of pins.current.values()) {
      element.dataset.active = String(selectedId !== null && ids.includes(selectedId))
      element.dataset.hot = String(hotId !== null && ids.includes(hotId))
    }
  }

  useEffect(() => markPins(selected?.id ?? null, hoveredId), [selected, hoveredId, places, ready])

  // Go to the selected place, or back to everything that matches the filters.
  useEffect(() => {
    if (!map.current || !ready) return
    if (selected) map.current.flyTo({ center: [selected.longitude, selected.latitude], zoom: SELECTED_ZOOM, duration: 1600 })
    else map.current.fitBounds(boundsOf(places), { ...FIT, duration: 900 })
  }, [selected, places, ready])

  if (failed) {
    return (
      <div key="failed" role="status" className="grid h-full place-items-center bg-secondary p-6">
        <div className="max-w-sm">
          <p className="text-lg font-bold">The map could not load</p>
          <p className="mt-1 text-[15px]">
            {MAPBOX_TOKEN
              ? "Check your connection and reload the page."
              : "This copy has no Mapbox token. Set NEXT_PUBLIC_MAPBOX_TOKEN and rebuild."}{" "}
            The list of places and the elevation profile still work.
          </p>
        </div>
      </div>
    )
  }

  return (
    <>
      <div ref={container} className="h-full w-full bg-snow" />
      <div role="group" aria-label="Map style" className="absolute left-3 top-3 flex rounded-md border border-ink bg-background">
        {(["survey", "satellite"] as const).map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={style === name}
            onClick={() => changeStyle(name)}
            className={`h-11 px-4 text-sm font-semibold ${style === name ? "bg-ink text-white" : "hover:bg-secondary"}`}
          >
            {name === "survey" ? "Survey" : "Satellite"}
          </button>
        ))}
      </div>
    </>
  )
}

function createPin(members: Place[]) {
  const [first] = members
  const element = document.createElement("button")
  element.type = "button"
  element.className = "map-pin"

  const symbol = document.createElement("span")
  symbol.className = "map-pin-symbol"
  if (members.length === 1) {
    symbol.innerHTML = `<svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="${typePath(first.type)}"/></svg>`
  } else {
    symbol.textContent = String(members.length)
  }

  const label = document.createElement("span")
  label.className = "map-pin-label"
  const names = members.map((place) => place.name).join(", ")
  label.textContent = names.length <= 26 ? names : `${members.length} places`

  element.append(symbol, label)
  element.setAttribute(
    "aria-label",
    members.length === 1
      ? `${first.name}, ${first.type}, ${formatElevation(first.elevation)}`
      : `Zoom in to ${names}`,
  )
  return element
}

/** Turns Mapbox's plain light style into a snow and glacier survey sheet with relief, contours and a grid. */
function drawSurveySheet(map: MapboxMap) {
  for (const layer of map.getStyle()?.layers ?? []) {
    const { id, type } = layer
    if (/^(road|bridge|tunnel|aeroway|building|poi|airport|land-structure|landuse|national-park|settlement-subdivision)/.test(id)) {
      map.setLayoutProperty(id, "visibility", "none")
    } else if (type === "background") {
      map.setPaintProperty(id, "background-color", "#f7fafc")
    } else if (id === "water") {
      map.setPaintProperty(id, "fill-color", "#8fc1dc")
    } else if (id === "waterway") {
      map.setPaintProperty(id, "line-color", "#8fc1dc")
    } else if (/^admin-0-boundary(-disputed)?$/.test(id)) {
      map.setPaintProperty(id, "line-color", "#10243e")
    } else if (type === "symbol") {
      map.setPaintProperty(id, "text-color", /country/.test(id) ? "#10243e" : "#46596f")
      map.setPaintProperty(id, "text-halo-color", "#f7fafc")
    }
  }

  map.addSource("relief", { type: "raster-dem", url: "mapbox://mapbox.mapbox-terrain-dem-v1", tileSize: 512, maxzoom: 14 })
  map.addLayer(
    {
      id: "relief",
      type: "hillshade",
      source: "relief",
      paint: {
        "hillshade-shadow-color": "#3f7fa6",
        "hillshade-highlight-color": "#ffffff",
        "hillshade-accent-color": "#a9cfe3",
        "hillshade-exaggeration": 0.7,
        "hillshade-illumination-direction": 300,
      },
    },
    "waterway",
  )
  map.addLayer(
    {
      id: "contours",
      type: "line",
      source: "composite",
      "source-layer": "contour",
      minzoom: 9,
      paint: {
        "line-color": "#2f6a8f",
        "line-opacity": 0.45,
        "line-width": ["match", ["get", "index"], [5, 10], 1.2, 0.5],
      },
    },
    "waterway",
  )

  const degrees = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index)
  const grid = (coordinates: number[][], label: string): GeoJSON.Feature => ({
    type: "Feature",
    properties: { label },
    geometry: { type: "LineString", coordinates },
  })
  map.addSource("grid", {
    type: "geojson",
    data: {
      type: "FeatureCollection",
      features: [
        ...degrees(60, 110).map((lon) => grid([[lon, 10], [lon, 50]], `${lon}° E`)),
        ...degrees(10, 50).map((lat) => grid([[60, lat], [110, lat]], `${lat}° N`)),
      ],
    },
  })
  map.addLayer({
    id: "grid",
    type: "line",
    source: "grid",
    minzoom: 5,
    paint: { "line-color": "#10243e", "line-opacity": 0.22, "line-width": 1 },
  })
  map.addLayer({
    id: "grid-labels",
    type: "symbol",
    source: "grid",
    minzoom: 5,
    layout: {
      "symbol-placement": "line",
      "symbol-spacing": 420,
      "text-field": ["get", "label"],
      "text-font": ["DIN Pro Medium", "Arial Unicode MS Regular"],
      "text-size": 13,
    },
    paint: { "text-color": "#46596f", "text-halo-color": "#f7fafc", "text-halo-width": 2 },
  })
}
