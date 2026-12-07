export type ReleaseKind = 'Film' | 'Série' | 'Animé'

export type ReleaseItem = {
  id: string
  title: string
  kind: ReleaseKind
  releaseDate: string
  poster: string
  overview: string
  popularity: number
  source: 'TMDB' | 'AniList'
  dateStatus: 'Date annoncée' | 'Diffusion planifiée'
}

type TmdbRelease = {
  id: number
  title?: string
  name?: string
  release_date?: string
  first_air_date?: string
  poster_path?: string | null
  overview?: string
  popularity?: number
  genre_ids?: number[]
  media_type?: string
}

type AniListSchedule = {
  airingAt: number
  media: {
    id: number
    title: { english?: string; romaji?: string; native?: string }
    format?: string
    coverImage?: { extraLarge?: string; large?: string }
    description?: string
    popularity?: number
    genres?: string[]
  }
}

const IMAGE = 'https://image.tmdb.org/t/p/w500'

function parisToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
}

function tmdbKey() {
  return import.meta.env.VITE_TMDB_API_KEY as string | undefined
}

async function tmdbReleases(signal: AbortSignal): Promise<ReleaseItem[]> {
  const key = tmdbKey()
  if (!key) return []
  const today = new Date()
  const end = new Date(today)
  end.setMonth(end.getMonth() + 6)
  const date = (value: Date) => value.toISOString().slice(0, 10)
  const common = { api_key: key, language: 'fr-FR', region: 'FR', page: '1' }
  const movieParams = new URLSearchParams({ ...common })
  const tvParams = new URLSearchParams({
    api_key: key, language: 'fr-FR', sort_by: 'popularity.desc',
    'first_air_date.gte': date(today), 'first_air_date.lte': date(end),
    include_adult: 'false', page: '1',
  })
  const [moviesResponse, tvResponse] = await Promise.all([
    fetch(`https://api.themoviedb.org/3/movie/upcoming?${movieParams}`, { signal }),
    fetch(`https://api.themoviedb.org/3/discover/tv?${tvParams}`, { signal }),
  ])
  if (!moviesResponse.ok || !tvResponse.ok) throw new Error('Les sorties films et séries ne sont pas accessibles pour le moment.')
  const [movies, shows] = await Promise.all([
    moviesResponse.json() as Promise<{ results?: TmdbRelease[] }>,
    tvResponse.json() as Promise<{ results?: TmdbRelease[] }>,
  ])
  const map = (item: TmdbRelease, kind: 'Film' | 'Série'): ReleaseItem | null => {
    const releaseDate = kind === 'Film' ? item.release_date : item.first_air_date
    const title = item.title || item.name
    if (!releaseDate || !title) return null
    return {
      id: `tmdb-${kind}-${item.id}`, title, kind, releaseDate,
      poster: item.poster_path ? `${IMAGE}${item.poster_path}` : '',
      overview: item.overview || 'Synopsis à venir.',
      popularity: item.popularity || 0,
      source: 'TMDB', dateStatus: 'Date annoncée',
    }
  }
  return [
    ...(movies.results || []).map((item) => map(item, 'Film')),
    ...(shows.results || []).map((item) => map(item, 'Série')),
  ].filter((item): item is ReleaseItem => item !== null)
}

async function aniListReleases(signal: AbortSignal): Promise<ReleaseItem[]> {
  const now = Math.floor(Date.now() / 1000)
  const end = now + 60 * 60 * 24 * 120
  const response = await fetch('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    signal,
    body: JSON.stringify({
      query: `query ($from: Int, $to: Int) {
        Page(page: 1, perPage: 50) {
          airingSchedules(airingAt_greater: $from, airingAt_lesser: $to, notYetAired: true) {
            airingAt episode media {
              id title { english romaji native } format coverImage { extraLarge large }
              description(asHtml: false) popularity genres
            }
          }
        }
      }`,
      variables: { from: now, to: end },
    }),
  })
  if (!response.ok) throw new Error('Le calendrier des animés est momentanément indisponible.')
  const data = await response.json() as { data?: { Page?: { airingSchedules?: AniListSchedule[] } } }
  return (data.data?.Page?.airingSchedules || []).map((schedule) => {
    const media = schedule.media
    return {
      id: `anilist-${media.id}-${schedule.airingAt}`,
      title: media.title.english || media.title.romaji || media.title.native || 'Animé sans titre',
      kind: 'Animé' as const,
      releaseDate: new Date(schedule.airingAt * 1000).toISOString(),
      poster: media.coverImage?.extraLarge || media.coverImage?.large || '',
      overview: (media.description || 'Synopsis à venir.').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').trim(),
      popularity: media.popularity || 0,
      source: 'AniList' as const,
      dateStatus: 'Diffusion planifiée' as const,
    }
  })
}

export async function fetchUpcomingReleases(signal: AbortSignal): Promise<ReleaseItem[]> {
  type PublishedFeed = { releases?: ReleaseItem[] }
  const feedPromise = fetch(`${import.meta.env.BASE_URL}releases.json`, { signal, cache: 'no-cache' })
    .then(async (response) => response.ok ? await response.json() as PublishedFeed : { releases: [] })
    .catch(() => ({ releases: [] as ReleaseItem[] }))
  const [feed, liveResults] = await Promise.all([
    feedPromise,
    Promise.allSettled([tmdbReleases(signal), aniListReleases(signal)]),
  ])
  if (signal.aborted) return []
  const available = [
    ...(feed.releases || []),
    ...liveResults.flatMap((result) => result.status === 'fulfilled' ? result.value : []),
  ]
  if (available.length === 0 && liveResults.every((result) => result.status === 'rejected')) {
    throw new Error('Impossible de récupérer les sorties pour le moment. Réessaie dans quelques instants.')
  }
  const unique = new Map<string, ReleaseItem>()
  available.forEach((item) => unique.set(item.id, item))
  const today = parisToday()
  return [...unique.values()]
    .filter((item) => item.releaseDate.slice(0, 10) >= today)
    .sort((a, b) => a.releaseDate.localeCompare(b.releaseDate) || b.popularity - a.popularity)
}
