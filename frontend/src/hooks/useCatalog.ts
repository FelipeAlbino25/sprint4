import { useCallback, useEffect, useMemo, useState } from 'react'
import { request } from '../lib/api'
import type {
  CatalogCourt,
  CatalogFilters,
  CatalogResponse,
  Coordinates,
  Sport,
} from '../types/models'

const filtrosIniciais: CatalogFilters = {
  q: '',
  esporteId: '',
  cidade: '',
  precoMin: '',
  precoMax: '',
  data: '',
  horaInicio: '',
  horaFim: '',
  ordenar: '',
  raioKm: '',
}

export function useCatalog() {
  const [filters, setFilters] = useState<CatalogFilters>(filtrosIniciais)
  const [sports, setSports] = useState<Sport[]>([])
  const [coords, setCoords] = useState<Coordinates | null>(null)
  const [geoError, setGeoError] = useState<string | null>(null)
  const [geoLoading, setGeoLoading] = useState(false)
  const [items, setItems] = useState<CatalogCourt[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    request<Sport[]>('/api/quadras/esportes')
      .then(setSports)
      .catch(() => setSports([]))
  }, [])

  const query = useMemo(() => {
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.set(key, value)
    })
    if (coords) {
      params.set('lat', String(coords.latitude))
      params.set('lng', String(coords.longitude))
    }
    return params.toString()
  }, [filters, coords])

  useEffect(() => {
    let active = true
    const timer = setTimeout(() => {
      setLoading(true)
      request<CatalogResponse>(`/api/quadras/catalogo?${query}`)
        .then((data) => {
          if (!active) return
          setItems(data.itens)
          setTotal(data.total)
          setError(null)
        })
        .catch((erro) => {
          if (!active) return
          setItems([])
          setTotal(0)
          setError(
            erro instanceof Error ? erro.message : 'Não foi possível carregar o catálogo',
          )
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }, 250)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [query, refreshKey])

  const refresh = useCallback(() => setRefreshKey((current) => current + 1), [])

  const update = useCallback(
    <K extends keyof CatalogFilters>(key: K, value: CatalogFilters[K]) =>
      setFilters((current) => ({ ...current, [key]: value })),
    [],
  )

  const clear = useCallback(() => {
    setFilters(filtrosIniciais)
    setCoords(null)
    setGeoError(null)
  }, [])

  const useLocation = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setGeoError('Geolocalização não suportada neste navegador. Informe a cidade manualmente.')
      return
    }
    setGeoLoading(true)
    setGeoError(null)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({ latitude: position.coords.latitude, longitude: position.coords.longitude })
        setGeoLoading(false)
      },
      () => {
        setCoords(null)
        setFilters((current) =>
          current.raioKm ? { ...current, raioKm: '' } : current,
        )
        setGeoError('Não foi possível acessar sua localização. Informe a cidade manualmente.')
        setGeoLoading(false)
      },
      { timeout: 8000 },
    )
  }, [])

  return {
    filters,
    sports,
    coords,
    geoError,
    geoLoading,
    items,
    total,
    loading,
    error,
    update,
    clear,
    refresh,
    useLocation,
  }
}
