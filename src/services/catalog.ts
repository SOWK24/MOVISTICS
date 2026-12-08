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
  original_title?: string
  original_name?: string
  release_date?: string
  first_air_date?: string
  overview?: string
  poster_path?: string | null
  backdrop_path?: string | null
  genre_ids?: number[]
  vote_average?: number
  runtime?: number
  episode_run_time?: number[]
  images?: { posters?: Array<{ file_path?: string; iso_639_1?: string | null }>; backdrops?: Array<{ file_path?: string; iso_639_1?: string | null }> }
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
  80: 'Policier', 10749: 'Romance', 99: 'Documentaire', 10751: 'Familial',
  36: 'Histoire', 10752: 'Guerre', 10402: 'Musique', 37: 'Western', 10770: 'Téléfilm',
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
    poster: item.poster_path ? `${TMDB_IMAGE}/w500${item.poster_path}` : '',
    backdrop: item.backdrop_path ? `${TMDB_IMAGE}/w1280${item.backdrop_path}` : '',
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
    backdrop: item.bannerImage || '',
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


const MOVIE_GENRE_IDS: Record<string, number> = {
  Action: 28, Aventure: 12, Animation: 16, Drame: 18, Horreur: 27,
  Comédie: 35, Thriller: 53, 'Science-fiction': 878, Fantastique: 14,
  Policier: 80, Romance: 10749, Documentaire: 99, Familial: 10751,
  Histoire: 36, Guerre: 10752, Musique: 10402, Western: 37,
}

export type GenreMovieBatch = {
  items: CatalogItem[]
  bufferedItems?: CatalogItem[]
  nextPage: number
  totalPages: number
  totalResults: number
}

export async function fetchMoviesBySaga(startPage: number, signal: AbortSignal): Promise<GenreMovieBatch> {
  const key = import.meta.env.VITE_TMDB_API_KEY
  if (!key) throw new Error('Le catalogue mondial est indisponible : la clé TMDB manque dans la configuration.')
  let page = Math.max(1, Math.min(500, startPage))
  let totalPages = 1
  const items: CatalogItem[] = []
  while (items.length < 50 && page <= totalPages && page <= 500) {
    const params = new URLSearchParams({
      api_key: key, language: 'fr-FR', sort_by: 'popularity.desc',
      include_adult: 'false', include_video: 'false', page: String(page),
    })
    const response = await fetch('https://api.themoviedb.org/3/discover/movie?' + params, { signal })
    if (!response.ok) throw new Error('Impossible de charger les films de sagas pour le moment.')
    const data = await response.json() as { results?: TmdbItem[]; total_pages?: number }
    totalPages = Math.min(500, data.total_pages || 1)
    const details = await Promise.all((data.results || []).map(async movie => {
      const detailResponse = await fetch(`https://api.themoviedb.org/3/movie/${movie.id}?api_key=${key}&language=fr-FR`, { signal })
      if (!detailResponse.ok) return null
      const detail = await detailResponse.json() as TmdbItem & { belongs_to_collection?: { id: number; name: string } | null }
      return detail.belongs_to_collection ? mapTmdb({ ...movie, media_type: 'movie' }) : null
    }))
    items.push(...details.filter((item): item is CatalogItem => item !== null))
    page += 1
  }
  return { items: items.slice(0, 50), bufferedItems: items.slice(50), nextPage: page, totalPages, totalResults: 0 }
}

export async function fetchMoviesByGenre(
  genre: string,
  startPage: number,
  signal: AbortSignal,
  pageCount = 3,
): Promise<GenreMovieBatch> {
  const key = import.meta.env.VITE_TMDB_API_KEY
  if (!key) throw new Error('Le catalogue mondial est indisponible : la clé TMDB manque dans la configuration.')
  const genreId = MOVIE_GENRE_IDS[genre]
  if (!genreId && genre !== 'Disney') throw new Error('Ce filtre ne correspond pas à un genre de films TMDB.')
  const firstPage = Math.max(1, startPage)
  const requestedPages = Array.from({ length: pageCount }, (_, index) => firstPage + index).filter(page => page <= 500)
  if (!requestedPages.length) return { items: [], nextPage: 501, totalPages: 500, totalResults: 0 }
  const responses = await Promise.all(requestedPages.map(async page => {
    const params = new URLSearchParams({
      api_key: key,
      language: 'fr-FR',
      sort_by: 'popularity.desc',
      include_adult: 'false',
      include_video: 'false',
      ...(genreId ? { with_genres: String(genreId) } : { with_companies: '2|3|6125|3475' }),
      page: String(page),
    })
    const response = await fetch('https://api.themoviedb.org/3/discover/movie?' + params, { signal })
    if (!response.ok) throw new Error('Impossible de charger ce catalogue pour le moment.')
    return await response.json() as { results?: TmdbItem[]; total_pages?: number; total_results?: number }
  }))
  const allItems = responses.flatMap(data => (data.results || []).map(item => mapTmdb({ ...item, media_type: 'movie' })).filter((item): item is CatalogItem => Boolean(item)))
  const items = allItems.slice(0, 50)
  const bufferedItems = allItems.slice(50)
  const totalPages = Math.min(500, Math.max(1, ...responses.map(data => data.total_pages || 1)))
  const totalResults = Math.max(0, ...responses.map(data => data.total_results || 0))
  const nextPage = Math.min(500, requestedPages[requestedPages.length - 1] + 1, totalPages + 1)
  return { items, bufferedItems, nextPage, totalPages, totalResults }
}

export async function fetchArtwork(title: string, kind: CatalogKind, year: number, signal: AbortSignal, aliases: string[] = [], workId?: number): Promise<{ poster: string; backdrop: string; duration?: string } | null> {
  const key = import.meta.env.VITE_TMDB_API_KEY
  const tmdbType = kind === 'Film' ? 'movie' : 'tv'
  const imageUrl = (path?: string | null, size = 'w500') => path ? 'https://image.tmdb.org/t/p/' + size + path : ''
  const normalize = (value: string) => value.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLocaleLowerCase('fr-FR').replace(/[^a-z0-9]/g, '')
  const expectedTitles = new Set([title, ...aliases].map(normalize).filter(Boolean))

  // Prefer the provider ID: translated titles and aliases cannot change the identity of a work.
  if (kind === 'Animé' && workId !== undefined && workId < 0) {
    const response = await fetch('https://graphql.anilist.co', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, signal,
      body: JSON.stringify({ query: 'query ($id: Int) { Media(id: $id, type: ANIME) { duration coverImage { extraLarge large } bannerImage } }', variables: { id: Math.abs(workId) } }),
    })
    if (!response.ok) return null
    const data = await response.json() as { data?: { Media?: { duration?: number; coverImage?: { extraLarge?: string; large?: string }; bannerImage?: string } } }
    const item = data.data?.Media
    if (!item) return null
    const poster = item.coverImage?.extraLarge || item.coverImage?.large || ''
    const backdrop = item.bannerImage || ''
    return poster || backdrop ? { poster, backdrop, duration: item.duration ? String(item.duration) + ' min / épisode' : undefined } : null
  }

  if (kind !== 'Animé' && key && workId !== undefined && workId >= 2_000_000_000) {
    const providerId = workId - 2_000_000_000
    const response = await fetch('https://api.themoviedb.org/3/' + tmdbType + '/' + providerId + '?api_key=' + key + '&language=fr-FR&append_to_response=images&include_image_language=fr,en,null', { signal })
    if (response.ok) {
      const item = await response.json() as TmdbItem & { images?: { posters?: Array<{ file_path?: string; iso_639_1?: string | null }>; backdrops?: Array<{ file_path?: string; iso_639_1?: string | null }> } }
      const posterPath = item.poster_path || item.images?.posters?.find(image => image.iso_639_1 === 'fr')?.file_path || item.images?.posters?.[0]?.file_path
      const backdropPath = item.backdrop_path || item.images?.backdrops?.find(image => image.iso_639_1 === null)?.file_path || item.images?.backdrops?.[0]?.file_path
      const runtime = item.runtime || item.episode_run_time?.[0]
      const poster = imageUrl(posterPath)
      const backdrop = imageUrl(backdropPath, 'w1280')
      const duration = runtime ? (tmdbType === 'movie' ? Math.floor(runtime / 60) + ' h ' + runtime % 60 : runtime + ' min / épisode') : undefined
      if (poster || backdrop) return { poster, backdrop, duration }
    }
  }

  // Local demo entries and old cached records without a provider ID are matched by exact title.
  if (kind === 'Animé') {
    const response = await fetch('https://graphql.anilist.co', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, signal,
      body: JSON.stringify({ query: 'query ($search: String) { Page(page: 1, perPage: 25) { media(search: $search, type: ANIME, sort: SEARCH_MATCH) { title { romaji english native } synonyms startDate { year } duration coverImage { extraLarge large } bannerImage } } }', variables: { search: title } }),
    })
    if (!response.ok) return null
    const data = await response.json() as { data?: { Page?: { media?: Array<{ title: { romaji?: string; english?: string; native?: string }; synonyms?: string[]; startDate: { year?: number }; duration?: number; coverImage?: { extraLarge?: string; large?: string }; bannerImage?: string }> } } }
    const item = (data.data?.Page?.media || []).map(candidate => {
      const names = [candidate.title.romaji, candidate.title.english, candidate.title.native, ...(candidate.synonyms || [])].filter((value): value is string => Boolean(value))
      return { candidate, exact: names.some(name => expectedTitles.has(normalize(name))), distance: Math.abs((candidate.startDate.year || year) - year) }
    }).filter(result => result.exact).sort((a,b) => a.distance-b.distance)[0]?.candidate
    if (!item) return null
    const poster = item.coverImage?.extraLarge || item.coverImage?.large || ''
    const backdrop = item.bannerImage || ''
    return poster || backdrop ? { poster, backdrop, duration: item.duration ? String(item.duration) + ' min / épisode' : undefined } : null
  }

  if (!key) return null
  const queryNames = [...new Set([title, ...aliases].filter(Boolean))]
  const candidates: TmdbItem[] = []
  for (const query of queryNames) {
    const params = new URLSearchParams({ api_key: key, language: 'fr-FR', query, include_adult: 'false', page: '1' })
    const response = await fetch('https://api.themoviedb.org/3/search/' + tmdbType + '?' + params, { signal })
    if (!response.ok) continue
    const data = await response.json() as { results?: TmdbItem[] }
    candidates.push(...(data.results || []))
    const exact = candidates.find(item => [item.title, item.name, item.original_title, item.original_name].some(name => name && expectedTitles.has(normalize(name))))
    if (exact) break
  }
  const item = candidates.map(candidate => {
    const names = [candidate.title, candidate.name, candidate.original_title, candidate.original_name].filter((value): value is string => Boolean(value))
    const exact = names.some(name => expectedTitles.has(normalize(name)))
    const itemYear = Number((candidate.release_date || candidate.first_air_date || '').slice(0,4))
    return { candidate, exact, distance: itemYear && year ? Math.abs(itemYear-year) : 99 }
  }).filter(result => result.exact).sort((a,b) => a.distance-b.distance)[0]?.candidate
  if (!item) return null
  const detailResponse = await fetch('https://api.themoviedb.org/3/' + tmdbType + '/' + item.id + '?api_key=' + key + '&language=fr-FR&append_to_response=images&include_image_language=fr,en,null', { signal })
  const detail = detailResponse.ok ? await detailResponse.json() as TmdbItem & { images?: { posters?: Array<{ file_path?: string; iso_639_1?: string | null }>; backdrops?: Array<{ file_path?: string; iso_639_1?: string | null }> } } : item
  const posterPath = detail.poster_path || detail.images?.posters?.find(image => image.iso_639_1 === 'fr')?.file_path || detail.images?.posters?.[0]?.file_path
  const backdropPath = detail.backdrop_path || detail.images?.backdrops?.find(image => image.iso_639_1 === null)?.file_path || detail.images?.backdrops?.[0]?.file_path
  const runtime = detail.runtime || detail.episode_run_time?.[0]
  const poster = imageUrl(posterPath)
  const backdrop = imageUrl(backdropPath, 'w1280')
  const duration = runtime ? (tmdbType === 'movie' ? Math.floor(runtime / 60) + ' h ' + runtime % 60 : runtime + ' min / épisode') : undefined
  return poster || backdrop ? { poster, backdrop, duration } : null
}

export type SeriesEpisode = {
  id: number
  episodeNumber: number
  name: string
  overview: string
  airDate: string
  still: string
  runtime: number | null
}
export type SeriesSeason = {
  id: number
  seasonNumber: number
  name: string
  overview: string
  airDate: string
  poster: string
  episodes: SeriesEpisode[]
}
export type SeriesGuide = {
  id: number
  name: string
  status: string
  nextEpisode: { name: string; airDate: string; seasonNumber: number; episodeNumber: number } | null
  seasons: SeriesSeason[]
}


type ExploreFeed = { popular: CatalogItem[]; trending: CatalogItem[]; fresh: CatalogItem[] }

export async function fetchExploreSelections(signal: AbortSignal): Promise<ExploreFeed> {
  const key = import.meta.env.VITE_TMDB_API_KEY
  const tmdb = async (path: string, mediaType: 'movie'|'tv') => {
    if (!key) return [] as CatalogItem[]
    const pages = await Promise.all([1, 2, 3].map(async page => {
      const params = new URLSearchParams({ api_key: key, language: 'fr-FR', region: 'FR', page: String(page) })
      const response = await fetch(`https://api.themoviedb.org/3/${path}?${params}`, { signal })
      if (!response.ok) return [] as TmdbItem[]
      const data = await response.json() as { results?: TmdbItem[] }
      return data.results || []
    }))
    return pages.flat().map(item => mapTmdb({ ...item, media_type: mediaType })).filter((item): item is CatalogItem => Boolean(item))
  }
  const anime = async (sort: 'TRENDING_DESC'|'START_DATE_DESC') => {
    const pages = await Promise.all([1, 2, 3].map(async page => {
      const response = await fetch('https://graphql.anilist.co', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        signal,
        body: JSON.stringify({ query: `query { Page(page:${page},perPage:50) { media(type:ANIME,sort:${sort}) { id title { romaji english native } synonyms startDate { year } format episodes duration averageScore genres description(asHtml:false) coverImage { extraLarge large } bannerImage } } }` })
      })
      if (!response.ok) return [] as AniListItem[]
      const data = await response.json() as { data?: { Page?: { media?: AniListItem[] } } }
      return data.data?.Page?.media || []
    }))
    return pages.flat().map(mapAniList)
  }

  const [popularMovies, topMovies, popularSeries, topSeries, trendingMovies, trendingSeries, newMovies, newSeries, animeTrending, animeNew] = await Promise.all([
    tmdb('movie/popular', 'movie'),
    tmdb('movie/top_rated', 'movie'),
    tmdb('tv/popular', 'tv'),
    tmdb('tv/top_rated', 'tv'),
    tmdb('trending/movie/week', 'movie'),
    tmdb('trending/tv/week', 'tv'),
    tmdb('movie/now_playing', 'movie'),
    tmdb('tv/on_the_air', 'tv'),
    anime('TRENDING_DESC'),
    anime('START_DATE_DESC')
  ])
  if (signal.aborted) return { popular: [], trending: [], fresh: [] }

  const day = Math.floor(Date.now() / 86400000)
  const unique = (items: CatalogItem[]) => [...new Map(items.map(item => [item.id, item])).values()]
  const dailyMix = (items: CatalogItem[], salt: number) => {
    const list = unique(items)
    const pinned = list.slice(0, 20)
    const rest = list.slice(20)
    const offset = rest.length ? (day + salt) % rest.length : 0
    return [...pinned, ...rest.slice(offset), ...rest.slice(0, offset)]
  }
  const balanced = (movies: CatalogItem[], series: CatalogItem[], animeItems: CatalogItem[], salt: number) => {
    const groups = [dailyMix(movies, salt), dailyMix(series, salt + 1), dailyMix(animeItems, salt + 2)]
    const result: CatalogItem[] = []
    for (let index = 0; index < 60; index += 1) {
      for (const group of groups) if (group[index]) result.push(group[index])
    }
    return unique(result).slice(0, 180)
  }

  const currentYear = new Date().getFullYear()
  return {
    popular: balanced([...popularMovies, ...topMovies], [...popularSeries, ...topSeries], animeTrending, 11),
    trending: balanced(trendingMovies, trendingSeries, animeTrending, 29),
    fresh: balanced(newMovies, newSeries, animeNew.filter(item => item.year >= currentYear - 1), 47)
  }
}

export async function fetchSeriesGuide(title: string, year: number, signal: AbortSignal, aliases: string[] = []): Promise<SeriesGuide | null> {
  const key = import.meta.env.VITE_TMDB_API_KEY
  if (!key) return null
  const normalized = (value: string) => value.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLocaleLowerCase('fr-FR').replace(/[^a-z0-9]/g, '')
  const queries = [...new Set([title, ...aliases].map(value => value.trim()).filter(Boolean))]
  const results: Array<{ id: number; name: string; original_name?: string; first_air_date?: string }> = []
  for (const query of queries) {
    const params = new URLSearchParams({ api_key: key, language: 'fr-FR', query, first_air_date_year: year ? String(year) : '' })
    const response = await fetch(`https://api.themoviedb.org/3/search/tv?${params}`, { signal })
    if (!response.ok) continue
    const data = await response.json() as { results?: Array<{ id: number; name: string; first_air_date?: string; original_name?: string }> }
    for (const item of data.results || []) {
      if (!results.some(existing => existing.id === item.id)) results.push({ id: item.id, name: item.name || item.original_name || '', original_name: item.original_name, first_air_date: item.first_air_date })
    }
    const exact = results.find(item => [item.name, item.original_name].some(candidate => candidate && (normalized(candidate) === normalized(title) || aliases.some(alias => normalized(candidate) === normalized(alias)))))
    if (exact) break
  }
  const match = results.find(item => [item.name, item.original_name].some(candidate => candidate && (normalized(candidate) === normalized(title) || aliases.some(alias => normalized(candidate) === normalized(alias)))))
    || results.sort((a,b) => Math.abs((Number((a.first_air_date || '').slice(0,4)) || year)-year)-Math.abs((Number((b.first_air_date || '').slice(0,4)) || year)-year))[0]
  if (!match) return null
  const detailResponse = await fetch(`https://api.themoviedb.org/3/tv/${match.id}?api_key=${key}&language=fr-FR`, { signal })
  if (!detailResponse.ok) return null
  const detail = await detailResponse.json() as {
    id: number; name: string; status?: string
    seasons?: Array<{ id: number; season_number: number; name: string; overview?: string; air_date?: string; poster_path?: string | null }>
    next_episode_to_air?: { name?: string; air_date?: string; season_number: number; episode_number: number } | null
  }
  const seasons = (detail.seasons || []).filter(season => season.season_number >= 0)
  const seasonDetails = await Promise.all(seasons.map(async season => {
    const response = await fetch(`https://api.themoviedb.org/3/tv/${match.id}/season/${season.season_number}?api_key=${key}&language=fr-FR`, { signal })
    if (!response.ok) return { ...season, episodes: [] as SeriesEpisode[] }
    const data = await response.json() as { episodes?: Array<{ id: number; episode_number: number; name?: string; overview?: string; air_date?: string; still_path?: string | null; runtime?: number | null }> }
    return {
      ...season,
      episodes: (data.episodes || []).map(episode => ({
        id: episode.id, episodeNumber: episode.episode_number, name: episode.name || `Épisode ${episode.episode_number}`,
        overview: episode.overview || '', airDate: episode.air_date || '',
        still: episode.still_path ? `https://image.tmdb.org/t/p/w500${episode.still_path}` : '',
        runtime: episode.runtime ?? null,
      })),
    }
  }))
  return {
    id: detail.id, name: detail.name, status: detail.status || 'Statut inconnu',
    nextEpisode: detail.next_episode_to_air ? {
      name: detail.next_episode_to_air.name || 'Prochain épisode',
      airDate: detail.next_episode_to_air.air_date || '',
      seasonNumber: detail.next_episode_to_air.season_number,
      episodeNumber: detail.next_episode_to_air.episode_number,
    } : null,
    seasons: seasonDetails.map(season => ({
      id: season.id, seasonNumber: season.season_number, name: season.name || `Saison ${season.season_number}`,
      overview: season.overview || '', airDate: season.air_date || '',
      poster: season.poster_path ? `https://image.tmdb.org/t/p/w500${season.poster_path}` : '',
      episodes: season.episodes,
    })),
  }
}
