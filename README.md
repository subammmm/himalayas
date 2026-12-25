# Himalayan Research Archive

An early prototype of a map of Himalayan places, built with Next.js and Mapbox. The current project is
[thehimalayas](https://github.com/subammmm/thehimalayas).

**The built-in records are sample data.** Their histories, dates and researcher names are invented. They appear
whenever Airtable is not configured or cannot be reached, and the page labels them as sample data.

## Run it

Needs Node 20.9 or newer and [pnpm](https://pnpm.io).

```bash
pnpm install
```

```bash
pnpm dev
```

Settings, in `.env.local`:

| Name | Needed for |
| --- | --- |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | The map |
| `NEXT_PUBLIC_AIRTABLE_BASE_ID` | Your own records (optional) |
| `AIRTABLE_API_TOKEN` | Your own records (optional, keep it secret) |

`pnpm type-check` checks the types and `pnpm build` makes the production build.
