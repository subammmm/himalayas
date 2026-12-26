import { ArrowLeft } from "lucide-react"
import type { ReactNode } from "react"
import { TypeMark } from "@/components/type-mark"
import { Button } from "@/components/ui/button"
import { formatCoordinates, formatElevation, type Place } from "@/lib/places"

export function LocationDetails({ place, onClose }: { place: Place; onClose: () => void }) {
  const [cover, ...otherPhotos] = place.photoUrls
  const links = [
    ...(place.documentUrls ?? []).map((url, index) => ({ url, label: `Document ${index + 1}` })),
    ...(place.newsArticleUrls ?? []).map((url, index) => ({ url, label: `Article ${index + 1}` })),
  ]
  const updated = new Date(place.lastUpdated)

  return (
    <article aria-labelledby="place-heading" className="pb-8">
      <div className="sticky top-0 z-10 border-b border-border bg-background px-2 py-1 lg:px-4">
        <Button variant="ghost" className="h-11" onClick={onClose}>
          <ArrowLeft aria-hidden="true" />
          All places
        </Button>
      </div>

      <div className="border-b border-border bg-background px-4 py-5 lg:px-6">
        <h2
          id="place-heading"
          tabIndex={-1}
          className="wide-type scroll-mt-16 text-2xl font-bold leading-tight tracking-tight text-balance"
        >
          {place.name}
        </h2>
        <p className="mt-2 flex items-center gap-2 text-[15px]">
          <TypeMark type={place.type} />
          {place.type}, {place.region}
        </p>
        <p className="wide-type mt-4 text-4xl font-bold tracking-tight">{formatElevation(place.elevation)}</p>
        <p className="mt-1 text-[15px] text-muted-foreground">{formatCoordinates(place)}</p>
      </div>

      {cover && <Photo url={cover} alt={`${place.name}, image 1`} className="aspect-[16/9]" />}

      <div className="space-y-6 px-4 pt-5 text-[15px] leading-relaxed lg:px-6">
        {place.sample && (
          <p className="border-l-4 border-signal pl-3 font-medium">
            This record is sample data. Its history, dates and researcher are invented, and the images are placeholders.
          </p>
        )}
        <p className="text-base">{place.shortDescription}</p>
        <Section title="History">{place.fullHistory}</Section>
        <Section title="Local stories">{place.localLegends}</Section>
        <Section title="Geology">{place.geologicalFormation}</Section>
        <Section title="Climate">{place.climateZone}</Section>
        <Section title="Plants">{place.floraTags.join(", ")}</Section>
        <Section title="Animals">{place.faunaTags.join(", ")}</Section>
        <Section title="Research">{place.researchHistory}</Section>
        {links.length > 0 && (
          <Section title="Documents and articles">
            {links.map((link) => (
              <a key={link.url} href={link.url} className="flex min-h-11 items-center underline underline-offset-4">
                {link.label}
              </a>
            ))}
          </Section>
        )}
        {otherPhotos.map((url, index) => (
          <Photo key={url} url={url} alt={`${place.name}, image ${index + 2}`} className="aspect-[16/9]" />
        ))}
        <p className="border-t border-border pt-4 text-sm text-muted-foreground">
          Recorded by {place.researcherName}
          {!Number.isNaN(updated.getTime()) &&
            `, updated ${updated.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}`}
        </p>
      </div>
    </article>
  )
}

function Section({ title, children }: { title: string; children?: ReactNode }) {
  if (!children) return null
  return (
    <section>
      <h3 className="mb-1 text-base font-bold">{title}</h3>
      <div>{children}</div>
    </section>
  )
}

function Photo({ url, alt, className }: { url: string; alt: string; className: string }) {
  return <img src={url} alt={alt} loading="lazy" className={`w-full bg-muted object-cover ${className}`} />
}
