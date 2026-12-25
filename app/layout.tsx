import type React from "react"
import type { Metadata, Viewport } from "next"
import { Archivo } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import "mapbox-gl/dist/mapbox-gl.css"
import "./globals.css"

const archivo = Archivo({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--font-archivo" })

export const metadata: Metadata = {
  title: "Himalayan Research Archive",
  description: "A map and elevation profile of places in the Himalaya, with a record for each one.",
  icons: {
    icon: [
      { url: "/icon-light-32x32.png", media: "(prefers-color-scheme: light)" },
      { url: "/icon-dark-32x32.png", media: "(prefers-color-scheme: dark)" },
    ],
  },
}

export const viewport: Viewport = { themeColor: "#ffffff", colorScheme: "light" }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={archivo.variable}>
      <body className="font-sans antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  )
}
