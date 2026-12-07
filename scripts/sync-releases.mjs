import { mkdir, writeFile } from 'node:fs/promises'

const TMDB_KEY = process.env.TMDB_API_KEY
const IMAGE = 'https://image.tmdb.org/t/p/w500'
const today = new Date()
const end = new Date(today)
end.setMonth(end.getMonth() + 6)
const parisDate = (value) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(value)
const todayKey = parisDate(today)
const endKey = parisDate(end)
const date = (value) => parisDate(value)
const isWithinReleaseWindow = (value) => Boolean(value && value >= todayKey && value <= endKey)
const output = []

async function tmdb(path, params) {
  if (!TMDB_KEY) return []
  const query = new URLSearchParams({ api_key: TMDB_KEY, language: 'fr-FR', ...params })
  const response = await fetch(`https://api.themoviedb.org/3/${path}?${query}`)
  if (!response.ok) throw new Error(`TMDB ${path}: HTTP ${response.status}`)
  const data = await response.json()
  return data.results || []
}

async function collectTmdb() {
  if (!TMDB_KEY) {
    console.log('TMDB_API_KEY absent : seules les sorties AniList seront synchronisées.')
    return
  }
  for (let page = 1; page <= 3; page += 1) {
    const movies = await tmdb('movie/upcoming', { region: 'FR', page: String(page) })
    for (const item of movies) {
      if (!isWithinReleaseWindow(item.release_date) || !item.title) continue
      output.push({
        id: `tmdb-Film-${item.id}`, title: item.title, kind: 'Film',
        releaseDate: item.release_date,
        poster: item.poster_path ? `${IMAGE}${item.poster_path}` : '',
        overview: item.overview || 'Synopsis à venir.', popularity: item.popularity || 0,
        source: 'TMDB', dateStatus: 'Date annoncée',
      })
    }
    const shows = await tmdb('discover/tv', {
      sort_by: 'popularity.desc',
      'first_air_date.gte': date(today),
      'first_air_date.lte': date(end),
      include_adult: 'false',
      page: String(page),
    })
    for (const item of shows) {
      if (!isWithinReleaseWindow(item.first_air_date) || !item.name) continue
      output.push({
        id: `tmdb-Série-${item.id}`, title: item.name, kind: 'Série',
        releaseDate: item.first_air_date,
        poster: item.poster_path ? `${IMAGE}${item.poster_path}` : '',
        overview: item.overview || 'Synopsis à venir.', popularity: item.popularity || 0,
        source: 'TMDB', dateStatus: 'Date annoncée',
      })
    }
  }
}

async function collectAniList() {
  const now = Math.floor(Date.now() / 1000)
  const until = now + 60 * 60 * 24 * 120
  for (let page = 1; page <= 3; page += 1) {
    const response = await fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        query: `query ($page: Int, $from: Int, $to: Int) {
          Page(page: $page, perPage: 50) {
            airingSchedules(airingAt_greater: $from, airingAt_lesser: $to, notYetAired: true) {
              airingAt episode media {
                id title { english romaji native } coverImage { extraLarge large }
                description(asHtml: false) popularity
              }
            }
          }
        }`,
        variables: { page, from: now, to: until },
      }),
    })
    if (!response.ok) throw new Error(`AniList: HTTP ${response.status}`)
    const data = await response.json()
    const schedules = data.data?.Page?.airingSchedules || []
    for (const schedule of schedules) {
      const media = schedule.media
      if (!media) continue
      output.push({
        id: `anilist-${media.id}-${schedule.airingAt}`,
        title: media.title.english || media.title.romaji || media.title.native || 'Animé sans titre',
        kind: 'Animé',
        releaseDate: new Date(schedule.airingAt * 1000).toISOString(),
        poster: media.coverImage?.extraLarge || media.coverImage?.large || '',
        overview: (media.description || 'Synopsis à venir.').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').trim(),
        popularity: media.popularity || 0,
        source: 'AniList', dateStatus: 'Diffusion planifiée',
      })
    }
  }
}

await Promise.all([collectTmdb(), collectAniList()])
const unique = new Map()
for (const item of output) unique.set(item.id, item)
const releases = [...unique.values()].sort((a, b) => a.releaseDate.localeCompare(b.releaseDate) || b.popularity - a.popularity)
await mkdir('public', { recursive: true })
await writeFile('public/releases.json', JSON.stringify({
  generatedAt: new Date().toISOString(),
  sources: ['TMDB', 'AniList'],
  releases,
}, null, 2) + '\n')
console.log(`Synchronisation terminée : ${releases.length} dates de sortie.`)
