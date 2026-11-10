/**
 * Image search over Openverse (openverse.org), an open index of freely licensed pictures. It needs no
 * key. Results carry their creator and licence, which Loom keeps as a credit on the picture.
 */

export type SearchHit = {
  id: string
  title: string
  thumb: string
  full: string
  width: number
  height: number
  creator: string
  license: string
  landing: string
}

const API = 'https://api.openverse.org/v1/images/'

export const licenseLabel = (l: string) => (l === 'cc0' ? 'CC0' : l === 'pdm' ? 'Public domain' : `CC ${l.toUpperCase()}`)

export async function searchImages(query: string, page = 1, signal?: AbortSignal): Promise<{ hits: SearchHit[]; more: boolean }> {
  const url = `${API}?q=${encodeURIComponent(query)}&page=${page}&page_size=20&mature=false&format=json`
  let res: Response
  try {
    res = await fetch(url, { signal, headers: { Accept: 'application/json' } })
  } catch {
    throw new Error('Could not reach the image library. Check your connection.')
  }
  if (res.status === 401) throw new Error('The image library refused the request. Try a shorter search.')
  if (res.status === 429) throw new Error('The image library is busy. Try again in a minute.')
  if (!res.ok) throw new Error(`The image library returned ${res.status}.`)
  const data = (await res.json()) as {
    page_count?: number
    results?: { id: string; title?: string; thumbnail?: string; url?: string; width?: number; height?: number; creator?: string; license?: string; foreign_landing_url?: string }[]
  }
  const hits = (data.results ?? [])
    .filter((r) => r.thumbnail && r.url)
    .map((r) => ({
      id: r.id,
      title: r.title || 'Picture',
      thumb: r.thumbnail!,
      full: r.url!,
      width: r.width || 1024,
      height: r.height || 768,
      creator: r.creator || 'Unknown',
      license: r.license || 'cc0',
      landing: r.foreign_landing_url || '',
    }))
  return { hits, more: page < (data.page_count ?? 1) }
}

/** "Name, CC BY" for the caption, and a longer credit line. */
export const creditFor = (h: SearchHit) => ({ caption: `${h.creator.slice(0, 22)}, ${licenseLabel(h.license)}`, credit: `"${h.title}" by ${h.creator}, ${licenseLabel(h.license)}${h.landing ? `. ${h.landing}` : ''}` })
