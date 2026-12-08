export function getYouTubeId(input) {
  const value = input.trim()
  if (/^[\w-]{11}$/.test(value)) return value
  try {
    const url = new URL(value.includes('://') ? value : `https://${value}`)
    let id = null
    if (url.hostname === 'youtu.be' || url.hostname.endsWith('.youtu.be')) id = url.pathname.split('/').filter(Boolean)[0] || null
    else if (!/(^|\.)youtube\.com$/.test(url.hostname)) return null
    else if (url.pathname === '/watch') id = url.searchParams.get('v')
    else {
      const parts = url.pathname.split('/').filter(Boolean)
      if (['embed', 'shorts', 'live'].includes(parts[0])) id = parts[1] || null
    }
    return id && /^[\w-]{11}$/.test(id) ? id : null
  } catch { return null }
}

export function youtubeEmbedUrl(videoId) {
  if (!/^[\w-]{11}$/.test(videoId)) throw new Error('Enter a valid YouTube video URL or 11-character video ID.')
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?enablejsapi=1&playsinline=1&rel=0`
}

export async function searchYouTube(query, apiKey, signal) {
  if (!apiKey) throw new Error('YouTube search needs an optional API key. You can paste a video URL or ID instead.')
  const params = new URLSearchParams({ part: 'snippet', type: 'video', maxResults: '8', q: query, key: apiKey })
  const response = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`, { signal })
  const data = await response.json()
  if (!response.ok) throw new Error(data.error?.message || 'YouTube search is unavailable.')
  return (data.items || []).map((item) => ({
    id: item.id.videoId,
    title: item.snippet.title,
    channel: item.snippet.channelTitle,
    thumbnail: item.snippet.thumbnails?.medium?.url,
  }))
}
