import { connection } from "next/server"
import { Archive } from "@/components/archive"
import { fetchLocationsFromAirtable } from "@/lib/airtable"

export default async function Home() {
  // Records can come from Airtable, so read them per request and not once at build time.
  await connection()
  return <Archive places={await fetchLocationsFromAirtable()} />
}
