const API = 'https://de1.api.radio-browser.info/json'

function stationFromResponse(station) {
  const rawUrl = station.url_resolved || station.url
  let url
  try { url = new URL(rawUrl) } catch { return null }
  if (!['http:', 'https:'].includes(url.protocol)) return null
  let favicon = ''
  try {
    const iconUrl = new URL(station.favicon)
    if (iconUrl.protocol === 'https:') favicon = iconUrl.href
  } catch { /* station favicon is optional */ }
  const tags = typeof station.tags === 'string' ? station.tags : ''
  return {
    id: station.stationuuid,
    name: String(station.name || 'Unknown station'),
    country: String(station.country || 'Unknown location'),
    genre: tags.split(',').slice(0, 2).join(' · ') || 'Radio',
    url: url.href,
    favicon,
    codec: typeof station.codec === 'string' ? station.codec : '',
  }
}

export async function searchStations({ query = '', country = '', signal } = {}) {
  const params = new URLSearchParams({ limit: '24', hidebroken: 'true', order: 'clickcount', reverse: 'true' })
  if (query.trim()) params.set('name', query.trim())
  if (country.trim()) params.set('country', country.trim())
  const response = await fetch(`${API}/stations/search?${params}`, { signal })
  if (!response.ok) throw new Error(`Radio Browser returned ${response.status}. Try again in a moment.`)
  const stations = await response.json()
  return stations.filter((station) => station.name).map(stationFromResponse).filter(Boolean)
}

export async function stationsNear({ latitude, longitude, signal }) {
  const response = await fetch(
    `${API}/stations/search?${new URLSearchParams({ latitude: String(latitude), longitude: String(longitude), limit: '24', hidebroken: 'true', order: 'clickcount', reverse: 'true' })}`,
    { signal },
  )
  if (!response.ok) throw new Error(`Nearby station lookup returned ${response.status}.`)
  return (await response.json()).filter((station) => station.name).map(stationFromResponse).filter(Boolean)
}

export async function stationsAtLocation(location, signal) {
  const params = new URLSearchParams({ format: 'jsonv2', limit: '1', q: location.trim() })
  const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, { signal })
  if (!response.ok) throw new Error(`Location lookup returned ${response.status}. Try a station or country search instead.`)
  const [place] = await response.json()
  if (!place) throw new Error('That city, postal code, or country could not be located. Try a broader place name.')
  const latitude = Number(place.lat)
  const longitude = Number(place.lon)
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    throw new Error('The location service returned invalid coordinates. Try another place name.')
  }
  return stationsNear({ latitude, longitude, signal })
}
