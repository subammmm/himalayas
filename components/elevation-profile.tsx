"use client"

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react"
import { typePath } from "@/components/type-mark"
import { ELEVATION_LIMIT, formatElevation, type Place } from "@/lib/places"

interface ElevationProfileProps {
  places: Place[]
  shown: Place[]
  range: [number, number]
  selectedId: string | null
  hoveredId: string | null
  onSelect: (id: string) => void
  onHover: (id: string | null) => void
}

const HEIGHT = 196
const TOP = 40
const BASE = HEIGHT - 8
const MIN_SPACING = 50
/** Below this spacing only elevations are printed next to the points, not names. */
const NAME_SPACING = 180

const y = (metres: number) => BASE - (metres / ELEVATION_LIMIT) * (BASE - TOP)

// Deep ice at the bottom, snow at the top.
const BANDS = [
  { from: 0, to: 2000, fill: "#6fa9ca" },
  { from: 2000, to: 4000, fill: "#94c2db" },
  { from: 4000, to: 6000, fill: "#b9d8e8" },
  { from: 6000, to: 8000, fill: "#dbebf4" },
  { from: 8000, to: ELEVATION_LIMIT, fill: "#f4f8fb" },
]

export function ElevationProfile({
  places,
  shown,
  range,
  selectedId,
  hoveredId,
  onSelect,
  onHover,
}: ElevationProfileProps) {
  const frame = useRef<HTMLDivElement>(null)
  const buttons = useRef(new Map<string, HTMLButtonElement>())
  const [frameWidth, setFrameWidth] = useState(0)

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setFrameWidth(entry.contentRect.width))
    observer.observe(frame.current!)
    return () => observer.disconnect()
  }, [])

  const ridge = useMemo(
    () => places.filter((place) => place.elevation > 0).sort((a, b) => a.longitude - b.longitude),
    [places],
  )
  const visible = useMemo(() => new Set(shown.map((place) => place.id)), [shown])

  // Keep the chosen point in view when the profile is wider than the screen.
  useEffect(() => {
    const button = selectedId && buttons.current.get(selectedId)
    if (!button || !frame.current) return
    frame.current.scrollTo({ left: button.offsetLeft + button.offsetWidth / 2 - frame.current.clientWidth / 2 })
  }, [selectedId])

  const roomy = frameWidth >= 700
  const padLeft = roomy ? 96 : 28
  const padRight = roomy ? 72 : 28
  const gaps = Math.max(ridge.length - 1, 1)
  const width = Math.max(frameWidth, padLeft + padRight + gaps * MIN_SPACING)
  const spacing = (width - padLeft - padRight) / gaps
  const points = ridge.map((place, index) => ({ place, x: padLeft + index * spacing, y: y(place.elevation) }))
  const line = points.map((point) => `${point.x},${point.y}`).join(" ")
  const area = points.length ? `${points[0].x},${BASE} ${line} ${points.at(-1)!.x},${BASE}` : ""
  const named = spacing >= NAME_SPACING
  const current = ridge.find((place) => place.id === (hoveredId ?? selectedId))

  const moveFocus = (event: KeyboardEvent, id: string) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0
    if (!step) return
    event.preventDefault()
    const order = ridge.filter((place) => visible.has(place.id))
    const next = order[order.findIndex((place) => place.id === id) + step]
    if (next) buttons.current.get(next.id)?.focus()
  }

  return (
    <section
      aria-labelledby="profile-heading"
      className="border-y-2 border-ink bg-background sheet:col-span-2 sheet:row-start-3 sheet:border-b-0"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 px-4 pt-3 lg:px-6">
        <h2 id="profile-heading" className="wide-type text-base font-bold">
          Elevation profile, west to east
        </h2>
        <p className="min-h-5 text-sm text-muted-foreground">
          {current && !named ? (
            <span className="font-semibold text-ink">
              {current.name}, {formatElevation(current.elevation)}
            </span>
          ) : (
            "Evenly spaced places. The line joins recorded heights, not surveyed ground."
          )}
        </p>
      </div>

      <div ref={frame} className="relative overflow-x-auto overflow-y-hidden" style={{ height: HEIGHT }}>
        {frameWidth > 0 && (
          <div className="relative overflow-hidden" style={{ width, height: HEIGHT }}>
            <svg width={width} height={HEIGHT} aria-hidden="true" className="absolute inset-0">
              <defs>
                <clipPath id="ridge-area">
                  <polygon points={area} />
                </clipPath>
                <pattern id="hachure" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
                  <line x1="0" x2="0" y1="0" y2="5" stroke="#10243e" strokeWidth="1.1" />
                </pattern>
              </defs>

              {BANDS.slice(1).map(({ from }) => (
                <g key={from}>
                  <line x1={roomy ? 70 : 0} x2={width} y1={y(from)} y2={y(from)} stroke="#c5d5e1" />
                  {roomy && (
                    <text x={62} y={y(from) + 4} textAnchor="end" className="fill-muted-foreground text-[13px]">
                      {from.toLocaleString("en-US")}
                    </text>
                  )}
                </g>
              ))}

              <g clipPath="url(#ridge-area)">
                {BANDS.map(({ from, to, fill }) => (
                  <rect key={from} x="0" width={width} y={y(to)} height={y(from) - y(to)} fill={fill} />
                ))}
                {/* Slopes that fall to the east are hatched, as if lit from the west. */}
                {points.slice(1).map((point, index) => {
                  const previous = points[index]
                  if (point.y <= previous.y) return null
                  const foot = previous.x + spacing * 0.35
                  return (
                    <polygon
                      key={point.place.id}
                      points={`${previous.x},${previous.y} ${point.x},${point.y} ${point.x},${BASE} ${foot},${BASE}`}
                      fill="url(#hachure)"
                      opacity="0.45"
                    />
                  )
                })}
                <rect x="0" width={width} y={0} height={Math.max(y(range[1]), 0)} fill="#fff" opacity={range[1] < ELEVATION_LIMIT ? 0.75 : 0} />
                <rect x="0" width={width} y={y(range[0])} height={BASE - y(range[0])} fill="#fff" opacity="0.75" />
              </g>

              <line x1="0" x2={width} y1={BASE} y2={BASE} stroke="#10243e" strokeWidth="1.5" />
              <polyline points={line} fill="none" stroke="#10243e" strokeWidth="2.5" strokeLinejoin="round" />

              {points.map((point, index) => {
                const { place } = point
                if (!visible.has(place.id)) {
                  return <circle key={place.id} cx={point.x} cy={point.y} r="4" fill="#fff" stroke="#72879b" strokeWidth="2" />
                }
                const active = place.id === selectedId
                const hot = place.id === hoveredId
                // Move a label away from a side where the ridge climbs steeply enough to run through it.
                const reach = named ? 80 : 20
                const climbs = (neighbour?: { y: number }) => !!neighbour && ((point.y - neighbour.y) / spacing) * reach > 13
                const climbsWest = climbs(points[index - 1])
                const climbsEast = climbs(points[index + 1])
                const anchor =
                  (named && index === 0) || (climbsWest && !climbsEast)
                    ? "start"
                    : (named && index === points.length - 1) || (climbsEast && !climbsWest)
                      ? "end"
                      : "middle"
                const labelX = point.x + (anchor === "end" ? 10 : anchor === "start" ? -10 : 0)
                return (
                  <g key={place.id}>
                    {active && <line x1={point.x} x2={point.x} y1={point.y} y2={BASE} stroke="#ff5a1f" strokeWidth="3" />}
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r="11"
                      fill={active ? "#ff5a1f" : hot ? "#8fc1dc" : "#fff"}
                      stroke="#10243e"
                      strokeWidth="2"
                    />
                    <path
                      d={typePath(place.type)}
                      transform={`translate(${point.x - 5.6} ${point.y - 5.6}) scale(0.7)`}
                      className="fill-ink"
                    />
                    <text x={labelX} y={point.y - 17} textAnchor={anchor} className="fill-ink text-[13px]">
                      {named && <tspan className="font-semibold">{place.name}</tspan>}
                      <tspan dx={named ? 6 : 0} className={named ? "" : "narrow-type font-semibold"}>
                        {place.elevation.toLocaleString("en-US")}
                        {named && " m"}
                      </tspan>
                    </text>
                  </g>
                )
              })}
            </svg>

            <div role="group" aria-label="Places on the profile. Left and right arrow keys move between them.">
              {points
                .filter((point) => visible.has(point.place.id))
                .map(({ place, x }) => {
                  const hit = Math.min(Math.max(spacing, 44), 160)
                  return (
                    <button
                      key={place.id}
                      ref={(node) => {
                        if (node) buttons.current.set(place.id, node)
                        else buttons.current.delete(place.id)
                      }}
                      type="button"
                      aria-label={`${place.name}, ${place.type}, ${formatElevation(place.elevation)}`}
                      aria-pressed={place.id === selectedId}
                      onClick={() => onSelect(place.id)}
                      onKeyDown={(event) => moveFocus(event, place.id)}
                      onMouseEnter={() => onHover(place.id)}
                      onMouseLeave={() => onHover(null)}
                      onFocus={() => onHover(place.id)}
                      onBlur={() => onHover(null)}
                      className="absolute top-1 -outline-offset-3"
                      style={{ left: x - hit / 2, width: hit, height: HEIGHT - 8 }}
                    />
                  )
                })}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
