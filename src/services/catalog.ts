export type CatalogKind = 'Film' | 'Série' | 'Animé'

export type CatalogItem = {
  id: number
  title: string
  year: number
  kind: CatalogKind
  genre: string
  duration: string
  rating: number
  poster: string
  backdrop: string
  synopsis: string
  aliases?: string[]
}

type TmdbItem = {
  id: number
  media_type?: 'movie' | 'tv' | 'person'
  title?: string
  name?: string
  release_date?: string
  first_air_date?: string
  overview?: string
  poster_path?: string | null
  backdrop_path?: string | null
  genre_ids?: number[]
  vote_average?: number
  runtime?: number
  episode_run_time?: number[]
}

type AniListItem = {
  id: number
  title: { romaji?: string; english?: string; native?: string }
  synonyms?: string[]
  startDate: { year?: number }
  format?: string
  episodes?: number
  duration?: number
  averageScore?: number
  genres?: string[]
  description?: string
  coverImage?: { extraLarge?: string; large?: string }
  bannerImage?: string
}

const TMDB_IMAGE = 'https://image.tmdb.org/t/p'
const TMDB_GENRES: Record<number, string> = {
  28: 'Action', 12: 'Aventure', 16: 'Animation', 18: 'Drame', 27: 'Horreur',
  35: 'Comédie', 53: 'Thriller', 878: 'Science-fiction', 14: 'Fantastique',
  80: 'Policier', 10749: 'Romance', 99: 'Documentaire',
}

function mapTmdb(item: TmdbItem): CatalogItem | null {
  if (!item.id || item.media_type === 'person') return null
  const isMovie = item.media_type === 'movie'
  const title = item.title || item.name
  if (!title) return null
  const runtime = item.runtime || item.episode_run_time?.[0]
  return {
    id: 2_000_000_000 + item.id,
    title,
    year: Number((item.release_date || item.first_air_date || '').slice(0, 4)) || 0,
    kind: isMovie ? 'Film' : 'Série',
    genre: (item.genre_ids || []).map((id) => TMDB_GENRES[id]).filter(Boolean).slice(0, 2).join(' · ') || 'Non renseigné',
    duration: runtime ? (isMovie ? `${Math.floor(runtime / 60)} h ${runtime % 60}` : `${runtime} min / épisode`) : 'Durée inconnue',
    rating: Math.round((item.vote_average || 0) * 10) / 10,
    poster: item.poster_path ? `${TMDB_IMAGE}/w500${item.poster_path}` : item.backdrop_path ? `${TMDB_IMAGE}/w500${item.backdrop_path}` : '',
    backdrop: item.backdrop_path ? `${TMDB_IMAGE}/w1280${item.backdrop_path}` : item.poster_path ? `${TMDB_IMAGE}/w1280${item.poster_path}` : '',
    synopsis: item.overview || 'Aucun synopsis disponible pour le moment.',
  }
}

function mapAniList(item: AniListItem): CatalogItem {
  const title = item.title.english || item.title.romaji || item.title.native || 'Sans titre'
  const episodes = item.episodes ? `${item.episodes} épisodes` : 'Épisodes inconnus'
  return {
    id: -item.id,
    title,
    year: item.startDate.year || 0,
    kind: 'Animé',
    genre: (item.genres || []).slice(0, 2).join(' · ') || 'Animé',
    duration: item.duration ? `${item.duration} min / épisode` : episodes,
    rating: Math.round((item.averageScore || 0) / 10 * 10) / 10,
    poster: item.coverImage?.extraLarge || item.coverImage?.large || '',
    backdrop: item.bannerImage || item.coverImage?.extraLarge || item.coverImage?.large || '',
    synopsis: (item.description || 'Aucun synopsis disponible.').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&#039;/g, "'").trim(),
    aliases: [...new Set([item.title.romaji, item.title.english, item.title.native, ...(item.synonyms || [])].filter((value): value is string => Boolean(value && value.trim() && value.trim().toLocaleLowerCase() !== title.toLocaleLowerCase())).map((value) => value.trim()))],
  }
}

async function searchTmdb(query: string, signal: AbortSignal): Promise<CatalogItem[]> {
  const key = import.meta.env.VITE_TMDB_API_KEY
  if (!key) return []
  const params = new URLSearchParams({ api_key: key, language: 'fr-FR', query, include_adult: 'false', page: '1' })
  const response = await fetch(`https://api.themoviedb.org/3/search/multi?${params}`, { signal })
  if (!response.ok) throw new Error('Le catalogue films et séries est momentanément indisponible.')
  const data = await response.json() as { results?: TmdbItem[] }
  return (data.results || []).map(mapTmdb).filter((item): item is CatalogItem => item !== null)
}

async function searchAniList(query: string, signal: AbortSignal): Promise<CatalogItem[]> {
  const response = await fetch('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    signal,
    body: JSON.stringify({
      query: `query ($search: String) {
        Page(page: 1, perPage: 20) {
          media(search: $search, type: ANIME, sort: SEARCH_MATCH) {
            id title { romaji english native } synonyms startDate { year } format episodes duration
            averageScore genres description(asHtml: false)
            coverImage { extraLarge large } bannerImage
          }
        }
      }`,
      variables: { search: query },
    }),
  })
  if (!response.ok) throw new Error('Le catalogue animé est momentanément indisponible.')
  const data = await response.json() as { data?: { Page?: { media?: AniListItem[] } } }
  return (data.data?.Page?.media || []).map(mapAniList)
}

export async function searchCatalog(query: string, kind: 'Tout' | CatalogKind, signal: AbortSignal): Promise<CatalogItem[]> {
  const tasks: Promise<CatalogItem[]>[] = []
  if (kind !== 'Animé') tasks.push(searchTmdb(query, signal))
  if (kind === 'Tout' || kind === 'Animé') tasks.push(searchAniList(query, signal))
  const results = await Promise.all(tasks)
  const unique = new Map<number, CatalogItem>()
  results.flat().forEach((item) => unique.set(item.id, item))
  return [...unique.values()]
}

export async function fetchArtwork(title: string, kind: CatalogKind, year: number, signal: AbortSignal): Promise<{ poster: string; backdrop: string } | null> {
  const key = import.meta.env.VITE_TMDB_API_KEY
  if (kind === 'Animé') {
    const response = await fetch('https://graphql.anilist.co', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, signal,
      body: JSON.stringify({ query: `query ($search: String) { Page(page: 1, perPage: 8) { media(search: $search, type: ANIME, sort: SEARCH_MATCH) { startDate { year } coverImage { extraLarge large } bannerImage } } }`, variables: { search: title } }),
    })
    if (!response.ok) return null
    const data = await response.json() as { data?: { Page?: { media?: Array<{ startDate: { year?: number }; coverImage?: { extraLarge?: string; large?: string }; bannerImage?: string }> } } }
    const items = data.data?.Page?.media || []
    const item = items.sort((a,b) => Math.abs((a.startDate.year || year)-year)-Math.abs((b.startDate.year || year)-year))[0]
    const poster = item?.coverImage?.extraLarge || item?.coverImage?.large || item?.bannerImage || ''
    return poster ? { poster, backdrop: item?.bannerImage || poster } : null
  }
  if (!key) return null
  const params = new URLSearchParams({ api_key:key, language:'fr-FR', query:title, include_adult:'false', page:'1' })
  const response = await fetch(`https://api.themoviedb.org/3/search/multi?${params}`, { signal })
  if (!response.ok) return null
  const data = await response.json() as { results?: Array<TmdbItem & { media_type?: 'movie'|'tv'|'person' }> }
  const expected = kind === 'Film' ? 'movie' : 'tv'
  const candidates = (data.results || []).filter(item => item.media_type === expected && (item.poster_path || item.backdrop_path))
  const item = candidates.sort((a,b) => {
    const ay = Number((a.release_date || a.first_air_date || '').slice(0,4)) || year
    const by = Number((b.release_date || b.first_air_date || '').slice(0,4)) || year
    return Math.abs(ay-year)-Math.abs(by-year)
  })[0]
  if (!item) return null
  const poster = item.poster_path ? `${TMDB_IMAGE}/w500${item.poster_path}` : `${TMDB_IMAGE}/w500${item.backdrop_path}`
  const backdrop = item.backdrop_path ? `${TMDB_IMAGE}/w1280${item.backdrop_path}` : poster
  return { poster, backdrop }
}
