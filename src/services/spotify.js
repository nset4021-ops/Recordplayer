export function spotifyEmbedUrl(input) {
  let url
  try { url = new URL(input.trim()) } catch { throw new Error('Paste a Spotify track, album, playlist, or podcast URL.') }
  if (url.protocol !== 'https:' || !['open.spotify.com', 'www.open.spotify.com'].includes(url.hostname)) {
    throw new Error('Use a link from open.spotify.com.')
  }
  const segments = url.pathname.split('/').filter(Boolean)
  if (/^intl-[a-z]{2}$/i.test(segments[0] || '')) segments.shift()
  if (segments[0] === 'embed') segments.shift()
  const supported = ['track', 'album', 'playlist', 'artist', 'episode', 'show']
  if (!supported.includes(segments[0]) || segments.length !== 2 || !/^[a-zA-Z0-9]+$/.test(segments[1] || '')) {
    throw new Error('That Spotify link type is not supported. Try a track, album, playlist, or podcast.')
  }
  return `https://open.spotify.com/embed/${segments.map(encodeURIComponent).join('/')}`
}

export async function fetchSpotifyMetadata(embedUrl, signal) {
  const sourceUrl = embedUrl.replace('open.spotify.com/embed/', 'open.spotify.com/')
  const response = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(sourceUrl)}`, { signal })
  if (!response.ok) throw new Error(`Spotify artwork lookup returned ${response.status}.`)
  const data = await response.json()
  let artwork = ''
  try {
    const url = new URL(data.thumbnail_url)
    if (url.protocol === 'https:') artwork = url.href
  } catch { /* metadata may not include artwork */ }
  return { title: typeof data.title === 'string' ? data.title : 'Spotify selection', artwork }
}
