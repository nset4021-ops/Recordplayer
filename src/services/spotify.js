export function spotifyEmbedUrl(input) {
  let url
  try { url = new URL(input.trim()) } catch { throw new Error('Paste a Spotify track, album, playlist, or podcast URL.') }
  if (!['open.spotify.com', 'www.open.spotify.com'].includes(url.hostname)) {
    throw new Error('Use a link from open.spotify.com.')
  }
  const segments = url.pathname.split('/').filter(Boolean)
  if (segments[0] === 'embed') segments.shift()
  const supported = ['track', 'album', 'playlist', 'artist', 'episode', 'show']
  if (!supported.includes(segments[0]) || !segments[1]) {
    throw new Error('That Spotify link type is not supported. Try a track, album, playlist, or podcast.')
  }
  return `https://open.spotify.com/embed/${segments.map(encodeURIComponent).join('/')}`
}
