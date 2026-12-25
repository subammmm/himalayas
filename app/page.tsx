"use client"

import { useState, useEffect, useCallback } from 'react'
import { MapContainer } from '@/components/map-container'
import { FilterSidebar } from '@/components/filter-sidebar'
import { LocationDetails } from '@/components/location-details'
import { Button } from '@/components/ui/button'

interface Location {
  id: string
  name: string
  latitude: number
  longitude: number
  region: string
  type: string
  elevation?: number
  description?: string
  history?: string
  photos?: string[]
  research?: string
  biodiversity?: string
  sample?: boolean
}

interface FilterState {
  search: string
  type: string[]
  region: string[]
  minElevation: number
  maxElevation: number
}

export default function Home() {
  const [allLocations, setAllLocations] = useState<Location[]>([])
  const [filteredLocations, setFilteredLocations] = useState<Location[]>([])
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null)
  const [loading, setLoading] = useState(true)
  const [mapStyle, setMapStyle] = useState<'terrain' | 'satellite' | 'light' | 'dark'>('terrain')

  useEffect(() => {
    const fetchLocations = async () => {
      try {
        const response = await fetch('/api/locations')
        const data = await response.json()
        setAllLocations(data)
        setFilteredLocations(data)
      } catch (error) {
        console.error('Error fetching locations:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchLocations()
  }, [])

  const handleFilterChange = useCallback(async (filters: FilterState) => {
    const params = new URLSearchParams()
    
    if (filters.search) {
      params.append('search', filters.search)
    }
    
    if (filters.type.length > 0) {
      params.append('type', filters.type.join(','))
    }
    
    if (filters.region.length > 0) {
      params.append('region', filters.region.join(','))
    }
    
    if (filters.minElevation > 0) {
      params.append('minElevation', filters.minElevation.toString())
    }
    
    if (filters.maxElevation < 9000) {
      params.append('maxElevation', filters.maxElevation.toString())
    }

    try {
      const response = await fetch(`/api/locations?${params.toString()}`)
      const data = await response.json()
      setFilteredLocations(data)
    } catch (error) {
      console.error('Error filtering locations:', error)
      setFilteredLocations([])
    }
  }, [])

  const handleLocationSelect = (location: Location) => {
    setSelectedLocation(location)
  }

  const handleCloseDetails = () => {
    setSelectedLocation(null)
  }

  if (loading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Loading Himalayan research archive...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-dvh w-full flex flex-col md:flex-row bg-background text-foreground">
      <FilterSidebar
        onFilterChange={handleFilterChange}
        locations={allLocations}
      />

      <main className="flex-1 min-w-0 min-h-0 flex flex-col">
        <div className="min-h-16 bg-card border-b border-border flex flex-wrap items-center justify-between gap-2 px-4 md:px-6 py-3">
          <h1 className="text-xl font-bold">
            Himalayan Research Archive
            {allLocations.some((location) => location.sample) && (
              <span className="block text-sm font-normal text-muted-foreground">Sample data, not real research</span>
            )}
          </h1>
          
          <div className="flex gap-2">
            <Button
              variant={mapStyle === 'terrain' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setMapStyle('terrain')}
            >
              Terrain
            </Button>
            <Button
              variant={mapStyle === 'satellite' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setMapStyle('satellite')}
            >
              Satellite
            </Button>
            <Button
              variant={mapStyle === 'light' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setMapStyle('light')}
            >
              Light
            </Button>
            <Button
              variant={mapStyle === 'dark' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setMapStyle('dark')}
            >
              Dark
            </Button>
          </div>
        </div>

        <div className="flex-1 relative">
          {filteredLocations.length === 0 ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <p className="text-muted-foreground">No locations match your filters. Try adjusting them.</p>
            </div>
          ) : (
            <MapContainer
              locations={filteredLocations}
              selectedLocation={selectedLocation}
              onLocationSelect={handleLocationSelect}
              mapStyle={mapStyle}
            />
          )}
        </div>
      </main>

      {selectedLocation && (
        <div className="fixed inset-x-0 bottom-0 z-10 h-[60dvh] md:static md:h-full shrink-0">
          <LocationDetails
            locationId={selectedLocation.id}
            onClose={handleCloseDetails}
          />
        </div>
      )}
    </div>
  )
}
