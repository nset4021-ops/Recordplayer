const API = 'https://de1.api.radio-browser.info/json'

function stationFromResponse(station) {
  const rawUrl = station.url_resolved || station.url
  let url
  try { url = new URL(rawUrl) } catch { return null }
  if (!['http:', 'https:'].includes(url.protocol)) return null
  return {
    id: station.stationuuid,
    name: station.name,
    country: station.country || 'Unknown location',
    genre: station.tags?.split(',').slice(0, 2).join(' · ') || 'Radio',
    url: url.href,
    favicon: station.favicon,
    codec: station.codec,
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
