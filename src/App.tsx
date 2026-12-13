import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from './lib/supabase'
import type { TouchEvent, TransitionEvent, PointerEvent as ReactPointerEvent, MouseEvent as ReactMouseEvent, CSSProperties, ImgHTMLAttributes } from 'react'
import { fetchArtwork, fetchSeriesGuide, searchCatalog, fetchMoviesByGenre, fetchMoviesBySaga, type CatalogItem, type SeriesGuide } from './services/catalog'
import { fetchUpcomingReleases, type ReleaseItem } from './services/releases'
import {
  Activity, BarChart3, CalendarDays, Check,
  Clock3, Film, Layers3, Library, ListFilter,
  Play, Plus, Search, Star, Trophy, Tv, X, BookmarkPlus, CheckCircle2, Clock3 as ClockIcon, ChevronDown, UserRound, Cloud, Settings, Download,
} from 'lucide-react'

type Kind = 'Film' | 'Série' | 'Animé'
type Work = {
  id: number
  title: string
  year: number
  kind: Kind
  genre: string
  duration: string
  rating: number
  poster: string
  backdrop: string
  synopsis: string
  aliases?: string[]
  status?: 'Vu' | 'En cours' | 'À voir' | 'Terminé'
}

const works: Work[] = [
  { id: 1, title: 'Dune : Deuxième partie', year: 2024, kind: 'Film', genre: 'Science-fiction', duration: '2 h 46', rating: 8.5, poster: 'https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg', backdrop: 'https://image.tmdb.org/t/p/w1280/xOMo8BRK7PfcJv9JCx6ml7gpXFT.jpg', synopsis: 'Paul Atréides rejoint Chani et les Fremen tout en préparant sa vengeance contre les conspirateurs qui ont détruit sa famille.' },
  { id: 2, title: 'Interstellar', year: 2014, kind: 'Film', genre: 'Science-fiction', duration: '2 h 49', rating: 9.0, poster: 'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg', backdrop: 'https://image.tmdb.org/t/p/w1280/xJHokMbljSS1pahK8fD4G6gW6W.jpg', synopsis: 'Une équipe d’explorateurs voyage au-delà de cette galaxie pour découvrir si l’humanité peut avoir un avenir parmi les étoiles.' },
  { id: 3, title: 'Breaking Bad', year: 2008, kind: 'Série', genre: 'Drame · Thriller', duration: '5 saisons', rating: 9.5, poster: 'https://image.tmdb.org/t/p/w500/ggFHVNu6YYI5L9pCfOacjizRGt.jpg', backdrop: 'https://image.tmdb.org/t/p/w1280/eSzpy96DwBujGFj0xMbXBcGcfxX.jpg', synopsis: 'Un professeur de chimie atteint d’un cancer se tourne vers la fabrication de méthamphétamine pour assurer l’avenir financier de sa famille.' },
  { id: 4, title: 'Attack on Titan', year: 2013, kind: 'Animé', genre: 'Action · Fantastique', duration: '4 saisons', rating: 9.3, poster: 'https://image.tmdb.org/t/p/w500/hTP1DtLGFamjfu8WqjnuQdP1n4i.jpg', backdrop: 'https://image.tmdb.org/t/p/w1280/4XM8DUTQb3lhLemJC51Jx4a2EuA.jpg', synopsis: 'L’humanité vit retranchée derrière d’immenses murs pour se protéger de créatures gigantesques appelées Titans.' },
  { id: 5, title: 'The Batman', year: 2022, kind: 'Film', genre: 'Action · Policier', duration: '2 h 56', rating: 8.1, poster: 'https://image.tmdb.org/t/p/w500/74xTEgt7R36Fpooo50r9T25onhq.jpg', backdrop: 'https://image.tmdb.org/t/p/w1280/b0PlSFdDwbyK0cf5RxwDpaOJQvQ.jpg', synopsis: 'Dans sa deuxième année de lutte contre le crime, Batman découvre la corruption qui gangrène Gotham et remonte la piste d’un tueur énigmatique.' },
  { id: 6, title: 'Jujutsu Kaisen', year: 2020, kind: 'Animé', genre: 'Action · Surnaturel', duration: '2 saisons', rating: 8.7, poster: 'https://image.tmdb.org/t/p/w500/fHpKWq9ayzSk8nSwqRuaAUemRKh.jpg', backdrop: 'https://image.tmdb.org/t/p/w1280/5hoS3nEkGGXUfmnu39yw1k52JX5.jpg', synopsis: 'Yuji Itadori rejoint une école d’exorcisme après avoir avalé un objet maudit pour sauver ses amis.' },
  { id: 7, title: 'The Last of Us', year: 2023, kind: 'Série', genre: 'Drame · Post-apocalyptique', duration: '2 saisons', rating: 8.8, poster: 'https://image.tmdb.org/t/p/w500/uKvVjHNqB5VmOrDXqAt2F7J78ED.jpg', backdrop: 'https://image.tmdb.org/t/p/w1280/9FA5pksWt6n9kZzjTbwPrlH5xJp.jpg', synopsis: 'Dans un monde ravagé, Joel escorte Ellie à travers les États-Unis, dans l’espoir de trouver un remède.' },
  { id: 8, title: 'Spider-Man: Across the Spider-Verse', year: 2023, kind: 'Film', genre: 'Animation · Aventure', duration: '2 h 20', rating: 8.6, poster: 'https://image.tmdb.org/t/p/w500/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg', backdrop: 'https://image.tmdb.org/t/p/w1280/4HodYYKEIsGOdinkGi2Ucz6X9i0.jpg', synopsis: 'Miles Morales retrouve Gwen Stacy et traverse le multivers pour rencontrer une équipe de Spider-Héros.' },
]

const tabs = [
  { id: 'library', label: 'Collection', icon: Library },
  { id: 'search', label: 'Rechercher', icon: Search },
  { id: 'upcoming', label: 'À venir', icon: CalendarDays },
  { id: 'stats', label: 'Stats', icon: BarChart3 },
  { id: 'rank', label: 'Top', icon: Trophy },

] as const
type Tab = typeof tabs[number]['id']
type DiscoveryFilter = 'Tout' | 'Action' | 'Aventure' | 'Horreur' | 'Animation' | 'Science-fiction' | 'Comédie' | 'Drame' | 'Thriller' | 'Fantastique' | 'Policier' | 'Romance' | 'Documentaire' | 'Familial' | 'Histoire' | 'Guerre' | 'Musique' | 'Saga' | 'Disney'

const discoveryFilters: DiscoveryFilter[] = ['Tout', 'Action', 'Aventure', 'Horreur', 'Animation', 'Science-fiction', 'Comédie', 'Drame', 'Thriller', 'Fantastique', 'Policier', 'Romance', 'Documentaire', 'Familial', 'Histoire', 'Guerre', 'Musique', 'Saga', 'Disney']
const disneyKeywords = ['disney', 'pixar', 'walt disney', 'frozen', 'la reine des neiges', 'vaiana', 'moana', 'encanto', 'zootopie', 'zootopia', 'le roi lion', 'lion king', 'toy story', 'finding nemo', 'le monde de nemo', 'ratatouille', 'vice-versa', 'inside out', 'coco', 'mulan', 'aladdin', 'aladin', 'raiponce', 'tangled', 'hercules', 'hercule', 'bambi', 'dumbo', 'lilo & stitch', 'lilo and stitch', 'monstres & cie', 'monsters inc', 'cars', 'les indestructibles', 'incredibles']

function matchesDiscoveryFilter(work: Pick<CatalogItem, 'title' | 'genre' | 'synopsis' | 'rating' | 'year'>, selected: DiscoveryFilter) {
  if (selected === 'Tout') return true
  const text = `${work.title} ${work.genre} ${work.synopsis}`.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLocaleLowerCase('fr-FR')
  const contains = (values: string[]) => values.some(value => text.includes(value.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLocaleLowerCase('fr-FR')))
  if (selected === 'Disney') return contains(disneyKeywords)
  return text.includes(selected.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLocaleLowerCase('fr-FR'))
}

function SafeImage({ src, fallbackSrc, alt = '', onRepair, ...props }: ImgHTMLAttributes<HTMLImageElement> & { fallbackSrc?: string; onRepair?: () => void }) {
  const [attempt, setAttempt] = useState(0)
  const repairCalled = useRef(false)
  useEffect(() => { setAttempt(0); repairCalled.current = false; if (!src && !repairCalled.current) { repairCalled.current = true; onRepair?.() } }, [src, fallbackSrc])
  const fallback = `${import.meta.env.BASE_URL}poster-fallback.svg`
  const currentSrc = attempt === 0 ? (src || fallbackSrc || fallback) : attempt === 1 ? (fallbackSrc || fallback) : fallback
  return <img {...props} key={currentSrc} decoding={props.decoding || 'async'} src={currentSrc} alt={alt} onError={() => setAttempt(value => { if (value === 0) { if (!repairCalled.current) { repairCalled.current = true; onRepair?.() } return 1 } if (value === 1) return 2; return 2 })} />
}

function Poster({ work, onClick, onSetStatus, onRepairArtwork, compact = false }: { work: Work; onClick: () => void; onSetStatus?: (work: Work, status: 'Terminé' | 'En cours' | 'À voir' | null) => void; onRepairArtwork?: (work: Work) => void; compact?: boolean }) {
  const [statusMenuOpen, setStatusMenuOpen] = useState(false)
  const completed = work.status === 'Terminé' || work.status === 'Vu'
  const watching = work.status === 'En cours'
  const discover = work.status === 'À voir'
  const statusLabel = completed ? 'Terminé' : watching ? 'En cours' : discover ? 'À découvrir' : 'Sans statut'
  const hasStatus = completed || watching || discover
  const chooseStatus = (event: ReactMouseEvent<HTMLButtonElement>, status: 'Terminé' | 'En cours' | 'À voir') => {
    event.stopPropagation()
    setStatusMenuOpen(false)
    onSetStatus?.(work, status)
  }
  return (
    <div className={`poster-card ${compact ? 'poster-card--compact' : ''}`} role="button" tabIndex={0} onClick={onClick} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onClick() } }} aria-label={`Ouvrir ${work.title}`}>
      <div className="poster-image-wrap">
        <SafeImage src={work.poster} alt={`Affiche de ${work.title}`} loading="lazy" onRepair={() => onRepairArtwork?.(work)} />
        {onSetStatus && <button type="button" className={`poster-status-control ${completed ? 'is-completed' : watching ? 'is-watching' : discover ? 'is-discover' : 'is-neutral'}`} title={hasStatus ? `Statut : ${statusLabel}. Toucher pour retirer.` : 'Choisir un statut'} aria-label={hasStatus ? `Retirer le statut ${statusLabel} de ${work.title}` : `Choisir le statut de ${work.title}`} aria-pressed={hasStatus} onClick={event => { event.stopPropagation(); if (hasStatus) onSetStatus(work, null); else setStatusMenuOpen(value => !value) }}>
          {completed ? <Check size={12} strokeWidth={3}/> : watching ? <Play size={10} fill="currentColor"/> : discover ? <BookmarkPlus size={11}/> : <Plus size={12}/>}
        </button>}
        {statusMenuOpen && <div className="poster-status-menu" onClick={event => event.stopPropagation()}>
          <button type="button" className="status-choice watching" onClick={event => chooseStatus(event, 'En cours')}><Play size={11} fill="currentColor"/> En cours</button>
          <button type="button" className="status-choice completed" onClick={event => chooseStatus(event, 'Terminé')}><Check size={11}/> Terminé</button>
          <button type="button" className="status-choice discover" onClick={event => chooseStatus(event, 'À voir')}><BookmarkPlus size={11}/> À découvrir</button>
        </div>}
        <span className="poster-rating"><Star size={11} fill="currentColor" /> {work.rating.toFixed(1)}</span>
      </div>
      <span className="poster-title">{work.title}</span>
      <span className="poster-meta">{work.year} <i /> {work.kind}</span>
    </div>
  )
}

function App() {
  const [active, setActive] = useState<Tab>('library')
  const [query, setQuery] = useState('')
  const filter: 'Tout' | Kind = 'Tout'
  const [discoveryFilter, setDiscoveryFilter] = useState<DiscoveryFilter>('Tout')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [genreResults, setGenreResults] = useState<CatalogItem[]>([])
  const [genreBufferedResults, setGenreBufferedResults] = useState<CatalogItem[]>([])
  const [genreNextPage, setGenreNextPage] = useState(1)
  const [genreTotalPages, setGenreTotalPages] = useState(500)
  const [genreTotalResults, setGenreTotalResults] = useState(0)
  const [genreHasMore, setGenreHasMore] = useState(false)
  const [genreLoading, setGenreLoading] = useState(false)
  const [genreError, setGenreError] = useState('')
  const [remoteResults, setRemoteResults] = useState<CatalogItem[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [catalogCache, setCatalogCache] = useState<Record<number, CatalogItem>>(() => {
    try { return JSON.parse(window.localStorage.getItem('movistics:catalogue-cache') || '{}') as Record<number, CatalogItem> }
    catch { return {} }
  })
  const [collection, setCollection] = useState<number[]>(() => {
    try {
      const saved = window.localStorage.getItem('movistics:collection')
      if (!saved) return []
      const parsed: unknown = JSON.parse(saved)
      return Array.isArray(parsed)
        ? (JSON.stringify(parsed) === '[1,2,3,4,8]' ? [] : [...new Set(parsed.filter((id): id is number => Number.isInteger(id)))])
        : []
    } catch {
      return []
    }
  })
  const [selected, setSelected] = useState<Work | null>(null)
  const [toast, setToast] = useState('')
  const [profileOpen, setProfileOpen] = useState(false)
  const [cloudUser, setCloudUser] = useState<{ id: string; email?: string } | null>(null)
  const [cloudEmail, setCloudEmail] = useState('')
  const [cloudPassword, setCloudPassword] = useState('')
  const [cloudAuthBusy, setCloudAuthBusy] = useState(false)
  const [cloudAuthMessage, setCloudAuthMessage] = useState('')
  const [cloudStatus, setCloudStatus] = useState('Connexion requise')
  const [cloudReady, setCloudReady] = useState(false)
  const [cloudSavedAt, setCloudSavedAt] = useState(0)
  const [syncPulse, setSyncPulse] = useState(0)
  const restoredCloudUser = useRef<string | null>(null)
  const [lastLocalSave, setLastLocalSave] = useState<number>(() => Number(window.localStorage.getItem('movistics:last-local-save') || 0))
  const [watchStatuses, setWatchStatuses] = useState<Record<number, 'Terminé' | 'En cours'>>(() => {
    try { const saved = window.localStorage.getItem('movistics:watch-status'); if (saved) { const parsed = JSON.parse(saved) as Record<number, 'Terminé' | 'En cours'>; const keys = Object.keys(parsed).sort().join(','); if (keys === '1,2,3,4,8' && parsed[1] === 'Terminé' && parsed[2] === 'Terminé' && parsed[3] === 'Terminé' && parsed[4] === 'En cours' && parsed[8] === 'Terminé') return {}; return parsed } } catch { /* start with an empty personal watch history */ }
    return {}
  })
  const [watchlist, setWatchlist] = useState<number[]>(() => { try { const saved = window.localStorage.getItem('movistics:watchlist'); return saved ? JSON.parse(saved) as number[] : [] } catch { return [] } })
  const [episodeProgress, setEpisodeProgress] = useState<Record<number, number[]>>(() => { try { return JSON.parse(window.localStorage.getItem('movistics:episode-progress') || '{}') as Record<number, number[]> } catch { return {} } })
  const [episodeRuntimes, setEpisodeRuntimes] = useState<Record<number, Record<number, number>>>(() => { try { return JSON.parse(window.localStorage.getItem('movistics:episode-runtimes') || '{}') as Record<number, Record<number, number>> } catch { return {} } })
  const [rankOrders, setRankOrders] = useState<Record<string, number[]>>(() => { try { return JSON.parse(window.localStorage.getItem('movistics:rank-orders') || '{}') as Record<string, number[]> } catch { return {} } })
  const [rankSelections, setRankSelections] = useState<Record<string, number[]>>(() => { try { return JSON.parse(window.localStorage.getItem('movistics:rank-selections') || '{}') as Record<string, number[]> } catch { return {} } })
  const [exploreSelections, setExploreSelections] = useState<{ popular: CatalogItem[]; trending: CatalogItem[]; fresh: CatalogItem[] }>({ popular: [], trending: [], fresh: [] })
  const [exploreLoading, setExploreLoading] = useState(false)

  const [rankFilter, setRankFilter] = useState<'Film' | 'Série' | 'Animé'>('Film')
  const touch = useRef<{ x: number; y: number; at: number } | null>(null)
  const pageTrackRef = useRef<HTMLDivElement | null>(null)
  const pendingSwipe = useRef<Tab | null>(null)
  const artworkController = useRef<AbortController | null>(null)
  const artworkRepairing = useRef<number | null>(null)
  const artworkVerified = useRef(new Set<number>())
  const [swipeOffset, setSwipeOffset] = useState(0)
  const [swipePreview, setSwipePreview] = useState<Tab | null>(null)
  const [swipeDirection, setSwipeDirection] = useState<'left' | 'right' | null>(null)
  const [swipeAnimating, setSwipeAnimating] = useState(false)
  const activeIndex = tabs.findIndex((tab) => tab.id === active)

  useEffect(() => {
    let alive = true
    supabase.auth.getSession().then(({ data }) => { if (alive) setCloudUser(data.session?.user ? { id: data.session.user.id, email: data.session.user.email } : null) })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => { setCloudUser(session?.user ? { id: session.user.id, email: session.user.email } : null) })
    const onOnline = () => setSyncPulse(value => value + 1)
    window.addEventListener('online', onOnline)
    return () => { alive = false; subscription.unsubscribe(); window.removeEventListener('online', onOnline) }
  }, [])

  useEffect(() => {
    if (!cloudUser) { setCloudReady(false); restoredCloudUser.current = null; setCloudStatus('Connexion requise'); return }
    if (restoredCloudUser.current === cloudUser.id) return
    let cancelled = false
    setCloudReady(false); setCloudStatus('Récupération du cloud…')
    const localPayload = { version: 1, collection, watchStatuses, watchlist, episodeProgress, episodeRuntimes, rankOrders, rankSelections }
    supabase.from('user_backups').select('payload, updated_at').eq('user_id', cloudUser.id).maybeSingle().then(async ({ data, error }) => {
      if (cancelled) return
      if (error) { setCloudStatus('Erreur de lecture cloud'); setCloudAuthMessage(error.message); return }
      if (data?.payload && typeof data.payload === 'object') {
        const saved = data.payload as Record<string, unknown>
        if (Array.isArray(saved.collection)) setCollection(saved.collection as number[])
        if (saved.watchStatuses && typeof saved.watchStatuses === 'object') setWatchStatuses(saved.watchStatuses as Record<number, 'Terminé' | 'En cours'>)
        if (Array.isArray(saved.watchlist)) setWatchlist(saved.watchlist as number[])
        if (saved.episodeProgress && typeof saved.episodeProgress === 'object') setEpisodeProgress(saved.episodeProgress as Record<number, number[]>)
        if (saved.episodeRuntimes && typeof saved.episodeRuntimes === 'object') setEpisodeRuntimes(saved.episodeRuntimes as Record<number, Record<number, number>>)
        if (saved.rankOrders && typeof saved.rankOrders === 'object') setRankOrders(saved.rankOrders as Record<string, number[]>)
        if (saved.rankSelections && typeof saved.rankSelections === 'object') setRankSelections(saved.rankSelections as Record<string, number[]>)
        setCloudSavedAt(data.updated_at ? new Date(data.updated_at).getTime() : 0); setCloudStatus('Données restaurées')
      } else {
        const { error: saveError } = await supabase.from('user_backups').upsert({ user_id: cloudUser.id, payload: localPayload, updated_at: new Date().toISOString() })
        if (cancelled) return
        if (saveError) { setCloudStatus('Sauvegarde en attente'); setCloudAuthMessage(saveError.message); return }
        setCloudSavedAt(Date.now()); setCloudStatus('Sauvegarde cloud activée')
      }
      restoredCloudUser.current = cloudUser.id; setCloudReady(true); setCloudAuthMessage('')
    }, (error: unknown) => { if (!cancelled) { setCloudStatus('Cloud indisponible'); setCloudAuthMessage(error instanceof Error ? error.message : 'Erreur de connexion') } })
    return () => { cancelled = true }
  }, [cloudUser?.id])

  useEffect(() => {
    if (!cloudUser || !cloudReady) return
    const payload = { version: 1, collection, watchStatuses, watchlist, episodeProgress, episodeRuntimes, rankOrders, rankSelections }
    const timer = window.setTimeout(async () => {
      if (!navigator.onLine) { setCloudStatus('Hors ligne · sauvegarde locale active'); return }
      setCloudStatus('Synchronisation…')
      const { error } = await supabase.from('user_backups').upsert({ user_id: cloudUser.id, payload, updated_at: new Date().toISOString() })
      if (error) { setCloudStatus('Sauvegarde cloud en attente'); return }
      setCloudSavedAt(Date.now()); setCloudStatus('Synchronisé')
    }, 850)
    return () => window.clearTimeout(timer)
  }, [cloudUser?.id, cloudReady, collection, watchStatuses, watchlist, episodeProgress, episodeRuntimes, rankOrders, rankSelections, catalogCache, syncPulse])

  useEffect(() => {
    try {
      window.localStorage.setItem('movistics:catalogue-cache', JSON.stringify(catalogCache))
    } catch {
      // Cached catalogue items are optional; collection IDs remain available.
    }
  }, [catalogCache])

  useEffect(() => {
    try { window.localStorage.setItem('movistics:collection', JSON.stringify(collection)) } catch { /* optional persistence */ }
  }, [collection])

  useEffect(() => { try { window.localStorage.setItem('movistics:watch-status', JSON.stringify(watchStatuses)) } catch { /* optional persistence */ } }, [watchStatuses])
  useEffect(() => { try { window.localStorage.setItem('movistics:watchlist', JSON.stringify(watchlist)) } catch { /* optional persistence */ } }, [watchlist])
  useEffect(() => { try { window.localStorage.setItem('movistics:episode-progress', JSON.stringify(episodeProgress)) } catch { /* optional persistence */ } }, [episodeProgress])
  useEffect(() => { try { window.localStorage.setItem('movistics:episode-runtimes', JSON.stringify(episodeRuntimes)) } catch { /* optional persistence */ } }, [episodeRuntimes])
  useEffect(() => { try { window.localStorage.setItem('movistics:rank-orders', JSON.stringify(rankOrders)) } catch { /* optional persistence */ } }, [rankOrders])
  useEffect(() => { try { window.localStorage.setItem('movistics:rank-selections', JSON.stringify(rankSelections)) } catch { /* optional persistence */ } }, [rankSelections])
  useEffect(() => {
    const savedAt = Date.now()
    try { window.localStorage.setItem('movistics:last-local-save', String(savedAt)) } catch { /* best effort */ }
    setLastLocalSave(savedAt)
  }, [catalogCache, collection, watchStatuses, watchlist, episodeProgress, episodeRuntimes, rankOrders, rankSelections])
  useEffect(() => {
    if (active !== 'search' || query.trim().length >= 2) return
    const controller = new AbortController()
    const today = new Date().toISOString().slice(0, 10)
    const cacheKey = 'movistics:explore-feed:v2'
    try {
      const cached = JSON.parse(window.localStorage.getItem(cacheKey) || 'null') as { date?: string; data?: typeof exploreSelections } | null
      if (cached?.date === today && cached.data) { setExploreSelections(cached.data); return () => controller.abort() }
    } catch { /* refresh malformed cache */ }
    setExploreLoading(true)
    import('./services/catalog').then(({ fetchExploreSelections }) => fetchExploreSelections(controller.signal)).then(data => {
      if (controller.signal.aborted) return
      setExploreSelections(data)
      try { window.localStorage.setItem(cacheKey, JSON.stringify({ date: today, data })) } catch { /* optional */ }
      setCatalogCache(current => ({ ...current, ...Object.fromEntries([...data.popular, ...data.trending, ...data.fresh].map(item => [item.id, item])) }))
    }).catch(() => undefined).finally(() => { if (!controller.signal.aborted) setExploreLoading(false) })
    return () => controller.abort()
  }, [active, query])


  useEffect(() => {
    if (discoveryFilter === 'Tout') {
      setGenreResults([])
      setGenreBufferedResults([])
      setGenreNextPage(1)
      setGenreTotalPages(500)
      setGenreTotalResults(0)
      setGenreHasMore(false)
      setGenreError('')
      setGenreLoading(false)
      return
    }
    const controller = new AbortController()
    setGenreResults([])
    setGenreBufferedResults([])
    setGenreNextPage(1)
    setGenreTotalPages(500)
    setGenreTotalResults(0)
    setGenreHasMore(false)
    setGenreError('')
    setGenreLoading(true)
    const initialBatch = discoveryFilter === 'Saga' ? fetchMoviesBySaga(1, controller.signal) : fetchMoviesByGenre(discoveryFilter, 1, controller.signal, 3)
    initialBatch.then(batch => {
      if (controller.signal.aborted) return
      setGenreResults(batch.items)
      setGenreBufferedResults(batch.bufferedItems || [])
      setGenreNextPage(batch.nextPage)
      setGenreTotalPages(batch.totalPages)
      setGenreTotalResults(batch.totalResults)
      setGenreHasMore((batch.bufferedItems?.length || 0) > 0 || (batch.nextPage <= batch.totalPages && batch.nextPage <= 500))
      setCatalogCache(current => ({ ...current, ...Object.fromEntries(batch.items.map(item => [item.id, item])) }))
    }).catch(error => {
      if (!controller.signal.aborted) setGenreError(error instanceof Error ? error.message : 'Chargement du genre impossible.')
    }).finally(() => {
      if (!controller.signal.aborted) setGenreLoading(false)
    })
    return () => controller.abort()
  }, [discoveryFilter])

  const loadMoreGenreMovies = async () => {
    if (genreLoading || !genreHasMore || discoveryFilter === 'Tout') return
    setGenreLoading(true)
    setGenreError('')
    try {
      let buffered = [...genreBufferedResults]
      let nextPage = genreNextPage
      let totalPages = genreTotalPages
      let totalResults = genreTotalResults
      let fetchedItems: CatalogItem[] = []
      if (buffered.length < 50 && nextPage <= totalPages && nextPage <= 500) {
        const controller = new AbortController()
        const batch = await (discoveryFilter === 'Saga' ? fetchMoviesBySaga(nextPage, controller.signal) : fetchMoviesByGenre(discoveryFilter, nextPage, controller.signal, 3))
        fetchedItems = [...batch.items, ...(batch.bufferedItems || [])]
        nextPage = batch.nextPage
        totalPages = batch.totalPages
        totalResults = batch.totalResults
      }
      const orderedItems = [...buffered, ...fetchedItems]
      const additions = orderedItems.slice(0, 50)
      const remaining = orderedItems.slice(50)
      setGenreResults(current => [...new Map([...current, ...additions].map(item => [item.id, item])).values()])
      setGenreBufferedResults(remaining)
      setGenreNextPage(nextPage)
      setGenreTotalPages(totalPages)
      setGenreTotalResults(totalResults)
      setGenreHasMore(remaining.length > 0 || (nextPage <= totalPages && nextPage <= 500))
      setCatalogCache(current => ({ ...current, ...Object.fromEntries(additions.map(item => [item.id, item])) }))
    } catch (error) {
      setGenreError(error instanceof Error ? error.message : 'Chargement des films supplémentaires impossible.')
    } finally {
      setGenreLoading(false)
    }
  }

  const changeTab = (next: Tab) => {
    const nextIndex = tabs.findIndex((tab) => tab.id === next)
    if (nextIndex === activeIndex || swipeAnimating) return
    const side = nextIndex > activeIndex ? 'left' : 'right'
    setSwipeDirection(side)
    setSwipePreview(next)
    setSwipeOffset(side === 'left' ? -window.innerWidth : window.innerWidth)
    pendingSwipe.current = next
    setSwipeAnimating(true)
    setSelected(null)
  }

  useEffect(() => {
    const normalized = query.trim()
    if (normalized.length < 2) { setRemoteResults([]); setSearchError(''); setIsSearching(false); return }
    const controller = new AbortController()
    const timeout = window.setTimeout(async () => {
      setIsSearching(true)
      setSearchError('')
      try {
        const results = await searchCatalog(normalized, filter, controller.signal)
        setRemoteResults(results)
        setCatalogCache((current) => ({ ...current, ...Object.fromEntries(results.map((item) => [item.id, item])) }))
      } catch (error) {
        if (!controller.signal.aborted) setSearchError(error instanceof Error ? error.message : 'Recherche impossible pour le moment.')
      } finally {
        if (!controller.signal.aborted) setIsSearching(false)
      }
    }, 350)
    return () => { window.clearTimeout(timeout); controller.abort() }
  }, [query, filter])

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLocaleLowerCase('fr-FR')
    const matchesText = (value: string) => value.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLocaleLowerCase('fr-FR').includes(normalizedQuery)
    const localMatches = works.filter((work) => normalizedQuery.length === 0 || matchesText(work.title) || (work.aliases || []).some(matchesText) || matchesText(work.genre))
    const merged = new Map<number, CatalogItem | Work>()
    localMatches.forEach((work) => merged.set(work.id, catalogCache[work.id] ? { ...work, ...catalogCache[work.id] } : work))
    remoteResults.forEach((work) => merged.set(work.id, catalogCache[work.id] ? { ...work, ...catalogCache[work.id] } : work))
    return [...merged.values()].filter((work) => (filter === 'Tout' || work.kind === filter) && matchesDiscoveryFilter(work, discoveryFilter))
  }, [query, filter, discoveryFilter, remoteResults, catalogCache])

  const allWorks = [...new Map([...works, ...Object.values(catalogCache)].map(work => [work.id, work])).values()].map(work => ({ ...work, status: watchStatuses[work.id] || (watchlist.includes(work.id) ? 'À voir' as const : undefined) }))
  const myWorks = allWorks.filter((work) => collection.includes(work.id))
  useEffect(() => {
    const targets = collection.map(id => allWorks.find(work => work.id === id)).filter((work): work is NonNullable<typeof work> => Boolean(work && (!work.poster || !work.backdrop) && !artworkVerified.current.has(work.id)))
    if (!targets.length) return
    const controller = new AbortController()
    void (async () => {
      for (let index = 0; index < targets.length; index += 4) {
        const batch = targets.slice(index, index + 4)
        await Promise.all(batch.map(async work => {
          try {
            const artwork = await fetchArtwork(work.title, work.kind, work.year, controller.signal, work.aliases, work.id)
            if (controller.signal.aborted) return
            if (artwork) setCatalogCache(current => ({
              ...current,
              [work.id]: {
                ...(current[work.id] || work),
                ...artwork,
                poster: artwork.poster || current[work.id]?.poster || work.poster,
                backdrop: artwork.backdrop || artwork.poster || current[work.id]?.backdrop || work.backdrop,
              },
            }))
          } catch { /* a failed provider request can be retried when the work is opened */ }
          finally { /* only successful repairs are marked as verified */ }
        }))
      }
    })()
    return () => controller.abort()
  }, [collection])

  const wishlistWorks = allWorks.filter(work => watchlist.includes(work.id))
  const notify = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 2200)
  }
  const setWorkStatus = (work: Work, status: 'Terminé' | 'En cours') => {
    setCatalogCache(current => ({ ...current, [work.id]: { ...(current[work.id] || {} as CatalogItem), ...work, poster: work.poster || current[work.id]?.poster || '', backdrop: work.backdrop || current[work.id]?.backdrop || '' } }))
    setCollection(current => current.includes(work.id) ? current : [...new Set([...current, work.id])])
    setWatchStatuses(current => current[work.id] === status ? current : ({ ...current, [work.id]: status }))
    notify(status === 'Terminé' ? 'Œuvre marquée comme terminée' : 'Suivi démarré')
  }
  const setPosterStatus = (work: Work, status: 'Terminé' | 'En cours' | 'À voir' | null) => {
    setCatalogCache(current => ({ ...current, [work.id]: { ...(current[work.id] || {} as CatalogItem), ...work } }))
    if (status === null) {
      setWatchStatuses(current => { const updated = { ...current }; delete updated[work.id]; return updated })
      setWatchlist(current => current.filter(id => id !== work.id))
      notify('Statut réinitialisé')
      return
    }
    if (status === 'À voir') {
      setWatchStatuses(current => { const updated = { ...current }; delete updated[work.id]; return updated })
      setWatchlist(current => current.includes(work.id) ? current : [...current, work.id])
      notify('Ajouté à À découvrir')
      return
    }
    setWatchlist(current => current.filter(id => id !== work.id))
    setCollection(current => current.includes(work.id) ? current : [...current, work.id])
    setWatchStatuses(current => ({ ...current, [work.id]: status }))
    notify(status === 'Terminé' ? 'Œuvre marquée comme terminée' : 'Suivi démarré')
  }
  const toggleWatchlist = (work: Work) => {
    if (!works.some(item => item.id === work.id)) setCatalogCache(current => ({ ...current, [work.id]: work }))
    setWatchlist(current => current.includes(work.id) ? current.filter(id => id !== work.id) : [...current, work.id])
    notify(watchlist.includes(work.id) ? 'Retiré de À découvrir' : 'Ajouté à À découvrir')
  }
  const updateEpisodeProgress = (workId: number, episodeIds: number[], runtimes: Record<number, number>, throughEpisodeId?: number) => {
    setEpisodeProgress(current => {
      const currentIds = new Set(current[workId] || [])
      if (throughEpisodeId !== undefined) {
        const targetIndex = episodeIds.indexOf(throughEpisodeId)
        if (targetIndex < 0) return current
        if (currentIds.has(throughEpisodeId)) episodeIds.slice(targetIndex).forEach(id => currentIds.delete(id))
        else episodeIds.slice(0, targetIndex + 1).forEach(id => currentIds.add(id))
      } else {
        episodeIds.forEach(id => currentIds.add(id))
      }
      return { ...current, [workId]: [...currentIds] }
    })
    setEpisodeRuntimes(current => ({ ...current, [workId]: { ...(current[workId] || {}), ...runtimes } }))
  }
  const setRankPosition = (kind: Kind, workId: number, position: number, ids: number[]) => {
    const next = [...ids]; const from = next.indexOf(workId); if (from < 0) return
    next.splice(from, 1); next.splice(Math.max(0, Math.min(next.length, position - 1)), 0, workId)
    setRankOrders(current => ({ ...current, [kind]: next }))
  }
  const runtimeMinutes = (duration: string) => { const hours = duration.match(/([0-9]+)\s*h/i); const minutes = duration.match(/([0-9]+)\s*min/i) || duration.match(/h\s*([0-9]+)/i); return (hours ? Number(hours[1]) * 60 : 0) + (minutes ? Number(minutes[1]) : 0) }
  const collectedMovies = myWorks.filter(work => work.kind === 'Film')
  const collectedSeries = myWorks.filter(work => work.kind === 'Série' || work.kind === 'Animé')
  const completedMovieIds = new Set(collectedMovies.filter(work => watchStatuses[work.id] === 'Terminé').map(work => work.id))
  const watchedEpisodeCount = myWorks.reduce((total, work) => total + (episodeProgress[work.id] || []).length, 0)
  const totalWatchMinutes = myWorks.filter(work => completedMovieIds.has(work.id)).reduce((total, work) => total + runtimeMinutes(work.duration), 0) + myWorks.reduce((total, work) => total + (episodeProgress[work.id] || []).reduce((sum, id) => sum + (episodeRuntimes[work.id]?.[id] || 0), 0), 0)
  const ratedWorks = myWorks.filter(work => Number.isFinite(work.rating) && work.rating > 0)
  const averageRating = ratedWorks.length ? ratedWorks.reduce((total, work) => total + work.rating, 0) / ratedWorks.length : 0
  const rankCandidates = myWorks.filter(work => work.kind === rankFilter)
  const rankedCollection = (rankSelections[rankFilter] || []).map(id => rankCandidates.find(work => work.id === id)).filter((work): work is typeof rankCandidates[number] => Boolean(work)).sort((a,b) => { const order = rankOrders[rankFilter] || []; const ai = order.indexOf(a.id), bi = order.indexOf(b.id); if (ai >= 0 || bi >= 0) return (ai < 0 ? 99999 : ai) - (bi < 0 ? 99999 : bi); return 0 })
  const toggleRankSelection = (kind: Kind, workId: number) => setRankSelections(current => {
    const ids = current[kind] || []
    if (ids.includes(workId)) return { ...current, [kind]: ids.filter(id => id !== workId) }
    if (ids.length >= 50) { notify('Ton classement est limité à 50 œuvres'); return current }
    return { ...current, [kind]: [...ids, workId] }
  })

  const onTouchStart = (event: TouchEvent<HTMLElement>) => {
    if (swipeAnimating || selected) return
    const target = event.target as HTMLElement
    if (target.closest('input, textarea, select, a, button, [role="button"], [data-no-swipe], .horizontal-posters, .filter-row, .poster-grid, .rank-list, .release-list')) return
    const point = event.touches[0]
    touch.current = { x: point.clientX, y: point.clientY, at: performance.now() }
    pageTrackRef.current?.style.setProperty('--swipe-duration', '0ms')
  }
  const onTouchMove = (event: TouchEvent<HTMLElement>) => {
    if (!touch.current || swipeAnimating) return
    const dx = event.touches[0].clientX - touch.current.x
    const dy = event.touches[0].clientY - touch.current.y
    if (Math.abs(dx) < 3 || Math.abs(dx) < Math.abs(dy) * 1.08) return
    const nextIndex = Math.max(0, Math.min(tabs.length - 1, activeIndex + (dx < 0 ? 1 : -1)))
    if (nextIndex === activeIndex) return
    const nextTab = tabs[nextIndex].id
    const side = dx < 0 ? 'left' : 'right'
    if (swipeDirection !== side || swipePreview !== nextTab) { setSwipeDirection(side); setSwipePreview(nextTab) }
    pendingSwipe.current = nextTab
    const track = pageTrackRef.current
    if (track) {
      // Keep the track exactly under the finger: no CSS transition while dragging.
      track.style.setProperty('--swipe-duration', '0ms')
      track.style.setProperty('--swipe-offset', dx + 'px')
    }
  }
  const onTouchEnd = (event: TouchEvent<HTMLElement>) => {
    if (!touch.current || swipeAnimating) return
    const start = touch.current
    const dx = event.changedTouches[0].clientX - start.x
    const dy = event.changedTouches[0].clientY - start.y
    const elapsed = Math.max(1, performance.now() - start.at)
    const velocity = Math.abs(dx) / elapsed
    touch.current = null
    const targetTab = pendingSwipe.current || swipePreview
    const shouldChange = targetTab && (Math.abs(dx) >= 16 || velocity >= 0.12) && Math.abs(dx) >= Math.abs(dy) * 1.08
    if (!shouldChange) {
      pendingSwipe.current = null
      if (swipePreview) {
        pageTrackRef.current?.style.setProperty('--swipe-duration', '180ms')
        setSwipeAnimating(true); setSwipeOffset(0)
        pageTrackRef.current?.style.setProperty('--swipe-offset', '0px')
      }
      return
    }
    pendingSwipe.current = targetTab
    pageTrackRef.current?.style.setProperty('--swipe-duration', '190ms')
    setSwipeAnimating(true)
    setSwipeOffset(dx < 0 ? -window.innerWidth : window.innerWidth)
  }
  const onTrackTransitionEnd = (event: TransitionEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget || event.propertyName !== 'transform' || !swipeAnimating) return
    const next = pendingSwipe.current
    if (next) { setActive(next); setSelected(null) }
    pendingSwipe.current = null
    setSwipePreview(null); setSwipeDirection(null); setSwipeOffset(0); setSwipeAnimating(false)
  }
  const openWork = (work: Work) => {
    setSelected(work)
    artworkController.current?.abort()
    const controller = new AbortController()
    artworkController.current = controller
    if (artworkVerified.current.has(work.id)) return
    fetchArtwork(work.title, work.kind, work.year, controller.signal, work.aliases, work.id).then(artwork => {
      if (!artwork || controller.signal.aborted) return
      const repaired = { poster: artwork.poster || work.poster || '', backdrop: artwork.backdrop || work.backdrop || '', duration: artwork.duration || work.duration }
      setSelected(current => current?.id === work.id ? { ...current, ...repaired } : current)
      setCatalogCache(current => ({ ...current, [work.id]: { ...(current[work.id] || work), ...work, ...repaired } }))
      setRemoteResults(current => current.map(item => item.id === work.id ? { ...item, ...repaired } : item))
      setExploreSelections(current => ({
        popular: current.popular.map(item => item.id === work.id ? { ...item, ...repaired } : item),
        trending: current.trending.map(item => item.id === work.id ? { ...item, ...repaired } : item),
        fresh: current.fresh.map(item => item.id === work.id ? { ...item, ...repaired } : item),
      }))
      artworkVerified.current.add(work.id)
    }).catch(() => undefined)
  }

  const repairSelectedArtwork = (work: Work) => {
    if (artworkRepairing.current === work.id) return
    artworkRepairing.current = work.id
    const controller = new AbortController()
    fetchArtwork(work.title, work.kind, work.year, controller.signal, work.aliases, work.id).then(artwork => {
      if (!artwork || controller.signal.aborted || (!artwork.poster && !artwork.backdrop)) return
      const repaired = {
        ...work,
        poster: artwork.poster || work.poster || '',
        backdrop: artwork.backdrop || work.backdrop || '',
        duration: artwork.duration || work.duration,
      }
      setSelected(current => current?.id === work.id ? { ...current, ...repaired } : current)
      setCatalogCache(current => ({ ...current, [work.id]: { ...(current[work.id] || work), ...repaired } }))
      setRemoteResults(current => current.map(item => item.id === work.id ? { ...item, ...repaired } : item))
      setExploreSelections(current => ({
        popular: current.popular.map(item => item.id === work.id ? { ...item, ...repaired } : item),
        trending: current.trending.map(item => item.id === work.id ? { ...item, ...repaired } : item),
        fresh: current.fresh.map(item => item.id === work.id ? { ...item, ...repaired } : item),
      }))
      artworkVerified.current.add(work.id)
    }).catch(() => undefined).finally(() => { if (artworkRepairing.current === work.id) artworkRepairing.current = null })
  }

  const renderPage = (tab: Tab) => {
    if (tab === 'search') return <section className="page-section">
      <div className="page-heading-row">
        <div><h1>Explorer<span className="accent">.</span></h1><p className="muted">Trouve ta prochaine histoire.</p></div>
        <button className={filtersOpen ? 'soft-icon active' : 'soft-icon'} aria-label="Ouvrir les filtres" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(value => !value)}><ListFilter size={18}/></button>
      </div>
      <label className="search-field"><Search size={19}/><input type="text" inputMode="search" enterKeyHint="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Film, série, animé..." autoComplete="off" autoCapitalize="none" spellCheck={false} style={{ fontSize: 17, WebkitTextSizeAdjust: "100%" }}/>{query && <button onClick={() => setQuery('')}><X size={16}/></button>}</label>
      {filtersOpen && <div className="genre-filter-panel">
        <div className="discovery-filter-heading"><span>GENRES & UNIVERS</span>{discoveryFilter !== 'Tout' && <button onClick={() => setDiscoveryFilter('Tout')}>Tout effacer</button>}</div>
        <div className="filter-row discovery-filter-row">{discoveryFilters.filter(item => item !== 'Tout').map(item => <button key={item} className={discoveryFilter === item ? 'filter-chip active' : 'filter-chip'} onClick={() => { setDiscoveryFilter(item); setFiltersOpen(false); setQuery('') }}>{item}</button>)}</div>
      </div>}
      {isSearching && <p className="search-feedback">Recherche dans les catalogues…</p>}
      {searchError && <p className="search-feedback search-feedback--error">{searchError}</p>}
      {query.trim().length >= 2 ? <>
        {!isSearching && filtered.length === 0 && !searchError && <p className="search-feedback">Aucun résultat. Essaie un autre titre.</p>}
        <div className="poster-grid">{filtered.map(work => <Poster key={work.id} work={{ ...work, status: watchStatuses[work.id] || (watchlist.includes(work.id) ? 'À voir' : undefined) }} onClick={() => openWork(work)} onSetStatus={setPosterStatus} onRepairArtwork={repairSelectedArtwork}/>)}</div>
      </> : discoveryFilter !== 'Tout' ? <>
        <div className="explore-section-heading genre-results-heading"><div><span className="eyebrow">CATALOGUE MONDIAL · FILMS</span><h3>{discoveryFilter}</h3></div><span className="explore-live">{discoveryFilter === 'Saga' ? 'Films rattachés à une collection TMDB' : `${genreTotalResults.toLocaleString('fr-FR')} résultats référencés`}</span></div>
        {genreError && <p className="search-feedback search-feedback--error">{genreError}</p>}
        {genreLoading && genreResults.length === 0 && <p className="search-feedback">Chargement des premiers films…</p>}
        <div className="poster-grid">{genreResults.map(work => <Poster key={work.id} work={{ ...work, status: watchStatuses[work.id] || (watchlist.includes(work.id) ? 'À voir' : undefined) }} onClick={() => openWork(work)} onSetStatus={setPosterStatus} onRepairArtwork={repairSelectedArtwork}/>)}</div>
        {genreLoading && genreResults.length > 0 && <p className="search-feedback">Chargement des films suivants…</p>}
        {genreError && <button className="soft-button" onClick={loadMoreGenreMovies}>Réessayer</button>}
        {genreHasMore && <button className="load-more-movies" disabled={genreLoading} onClick={loadMoreGenreMovies}>{genreLoading ? 'Chargement…' : 'Afficher plus de films'}</button>}
        {!genreLoading && !genreHasMore && genreResults.length > 0 && <p className="search-feedback">Fin des résultats accessibles sur cette sélection TMDB.</p>}
      </> : <div className="explore-discovery">
        <div className="explore-section-heading"><div><span className="eyebrow">TENDANCES</span><h3>Tendances à ne pas manquer</h3></div><span className="explore-live">Mis à jour chaque semaine</span></div>
        {exploreLoading && !exploreSelections.trending.length && <p className="search-feedback">Préparation des tendances…</p>}
        <div className="horizontal-posters">{exploreSelections.trending.map(work => <Poster key={work.id} work={{ ...work, status: watchStatuses[work.id] || (watchlist.includes(work.id) ? 'À voir' : undefined) }} compact onClick={() => openWork(work)} onSetStatus={setPosterStatus} onRepairArtwork={repairSelectedArtwork}/>)}</div>
        <div className="explore-section-heading"><div><span className="eyebrow">SÉLECTIONS ÉVOLUTIVES</span><h3>Sélections évolutives</h3></div><span className="explore-live">Actualisées quotidiennement</span></div>
        <div className="horizontal-posters">{[...new Map([...exploreSelections.popular, ...exploreSelections.fresh].map(work => [work.id, work])).values()].map(work => <Poster key={work.id} work={{ ...work, status: watchStatuses[work.id] || (watchlist.includes(work.id) ? 'À voir' : undefined) }} compact onClick={() => openWork(work)} onSetStatus={setPosterStatus} onRepairArtwork={repairSelectedArtwork}/>)}</div>
        {!exploreLoading && !exploreSelections.popular.length && <p className="search-feedback">Les sélections apparaîtront dès que les catalogues répondent.</p>}
      </div>}
    </section>
    if (tab === 'upcoming') return <UpcomingPage onOpen={openWork} />
    if (tab === 'library') return <LibraryPage items={myWorks} wishlist={wishlistWorks} onOpen={openWork} onExplore={() => changeTab('search')} onSetStatus={setPosterStatus} onRepairArtwork={repairSelectedArtwork} />
    if (tab === 'stats') return <StatsPage movies={collectedMovies.length} series={collectedSeries.length} episodes={watchedEpisodeCount} average={averageRating} minutes={totalWatchMinutes} />
    return <RankPage kind={rankFilter} setKind={setRankFilter} items={rankedCollection} candidates={rankCandidates} onToggleSelection={toggleRankSelection} onOpen={openWork} onSetPosition={setRankPosition} onRepairArtwork={repairSelectedArtwork} />
  }

  const handleCloudAuth = async (mode: 'signin' | 'signup') => {
    if (!cloudEmail.trim() || cloudPassword.length < 6) { setCloudAuthMessage('Renseigne ton e-mail et un mot de passe de 6 caractères minimum.'); return }
    setCloudAuthBusy(true); setCloudAuthMessage('')
    const result = mode === 'signup'
      ? await supabase.auth.signUp({ email: cloudEmail.trim(), password: cloudPassword })
      : await supabase.auth.signInWithPassword({ email: cloudEmail.trim(), password: cloudPassword })
    setCloudAuthBusy(false)
    if (result.error) { setCloudAuthMessage(result.error.message); return }
    if (mode === 'signup' && !result.data.session) setCloudAuthMessage('Compte créé : confirme ton adresse e-mail depuis le message reçu, puis connecte-toi.')
    else { setCloudPassword(''); setCloudAuthMessage('Connexion réussie. Initialisation de la sauvegarde…') }
  }

  const handleCloudSignOut = async () => {
    await supabase.auth.signOut()
    setCloudUser(null); setCloudReady(false); setCloudAuthMessage('Déconnecté. Tes données locales restent sur cet appareil.')
  }

  return (
    <div className="app-shell" onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}>
      <div className="ambient ambient-one" /><div className="ambient ambient-two" />
      <header className="topbar">
        <button className="brand" onClick={() => changeTab('library')} aria-label="MOVISTICS collection">
          <SafeImage className="brand-mark-image" src={`${import.meta.env.BASE_URL}movistics-icon-ios.png?v=2`} alt="" />
          <span className="brand-word">MOVISTICS</span>
        </button>
        <div className="topbar-actions">
          <button className="avatar" onClick={() => setProfileOpen(true)} aria-label="Ouvrir mon profil"><UserRound size={17}/></button>
        </div>
      </header>

      {profileOpen && <div className="profile-overlay" role="presentation" onClick={() => setProfileOpen(false)}>
        <section className="profile-sheet" role="dialog" aria-modal="true" aria-labelledby="profile-title" onClick={event => event.stopPropagation()}>
          <div className="profile-sheet-header">
            <div className="profile-brand-mark"><SafeImage src={`${import.meta.env.BASE_URL}movistics-icon-ios.png?v=2`} alt="MOVISTICS"/></div>
            <div className="profile-heading"><span className="profile-kicker">ESPACE PERSONNEL</span><h2 id="profile-title">Mon profil</h2><p>Ton univers, tes données, tes préférences.</p></div>
            <button className="profile-close" onClick={() => setProfileOpen(false)} aria-label="Fermer"><X size={19}/></button>
          </div>
          <div className="profile-save-card"><div className="profile-save-icon"><Cloud size={19}/></div><div className="profile-save-copy"><strong>{cloudUser ? 'Sauvegarde cloud automatique' : 'Sauvegarde locale automatique'}</strong><span>{cloudUser ? cloudStatus : (lastLocalSave ? `Dernier enregistrement local : ${new Date(lastLocalSave).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}` : 'En attente du premier enregistrement')}</span><small>{cloudUser ? (cloudSavedAt ? `Dernière sauvegarde cloud : ${new Date(cloudSavedAt).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}` : 'Synchronisation de ton espace…') : 'Connecte-toi pour retrouver tes données sur tous tes appareils.'}</small></div><span className={cloudUser && cloudStatus === 'Synchronisé' ? 'profile-save-state' : 'profile-save-state profile-save-state--pending'}><i/> {cloudUser ? (cloudStatus === 'Synchronisé' ? 'En ligne' : 'Actif') : 'Local'}</span></div>
          {cloudUser ? <div className="cloud-account-panel"><div className="cloud-account-user"><strong>{cloudUser.email || 'Compte MOVISTICS'}</strong><small>Compte personnel sécurisé</small></div><button className="cloud-auth-button secondary" onClick={handleCloudSignOut}>Se déconnecter</button></div> : <div className="cloud-auth-panel"><div className="cloud-auth-title">Activer ma sauvegarde cloud</div><input type="email" autoComplete="email" value={cloudEmail} onChange={event => setCloudEmail(event.target.value)} placeholder="Adresse e-mail"/><input type="password" autoComplete="current-password" value={cloudPassword} onChange={event => setCloudPassword(event.target.value)} placeholder="Mot de passe (6 caractères minimum)"/><div className="cloud-auth-actions"><button className="cloud-auth-button" disabled={cloudAuthBusy} onClick={() => handleCloudAuth('signin')}>{cloudAuthBusy ? 'Patiente…' : 'Se connecter'}</button><button className="cloud-auth-button secondary" disabled={cloudAuthBusy} onClick={() => handleCloudAuth('signup')}>Créer mon compte</button></div>{cloudAuthMessage && <p className="cloud-auth-message">{cloudAuthMessage}</p>}</div>}
          <div className="profile-cloud-note"><Cloud size={15}/><span>{cloudUser ? 'Tes modifications sont sauvegardées automatiquement dans ton espace cloud. En cas de coupure, elles restent sur cet appareil et se synchronisent au retour du réseau.' : 'Tes données restent enregistrées localement tant que tu n’es pas connecté. La première connexion transfère ta sauvegarde actuelle vers ton espace cloud.'}</span></div>
          <div className="profile-section-title">MON ACTIVITÉ</div>
          <div className="profile-metrics"><div><strong>{myWorks.length + wishlistWorks.length}</strong><span>Œuvres suivies</span></div><div><strong>{myWorks.filter(work => work.status === 'Terminé').length}</strong><span>Terminées</span></div><div><strong>{myWorks.filter(work => work.status === 'En cours').length}</strong><span>En cours</span></div></div>
          <div className="profile-section-title">APPARENCE & PRÉFÉRENCES</div>
          <div className="profile-setting-row"><span className="profile-setting-icon"><Settings size={17}/></span><div><strong>Identité visuelle</strong><small>Violet ultraviolet · Fond noir</small></div><span className="profile-violet-dot"/></div>
          <div className="profile-setting-row"><span className="profile-setting-icon"><Activity size={17}/></span><div><strong>Interface</strong><small>Mode sombre · Animations conservées</small></div></div>
          <button className="profile-export" onClick={() => { const payload = { app: 'MOVISTICS', version: 1, exportedAt: new Date().toISOString(), collection, watchStatuses, watchlist, episodeProgress, episodeRuntimes, rankOrders, rankSelections }; const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = `movistics-sauvegarde-${new Date().toISOString().slice(0,10)}.json`; link.click(); URL.revokeObjectURL(url) }}><Download size={16}/> Exporter une sauvegarde JSON</button>
          <p className="profile-footnote">L’export permet de conserver une copie de tes données. Garde une sauvegarde avant de supprimer les données du navigateur.</p>
        </section>
      </div>}
      <main className="main-content">
        <div ref={pageTrackRef} className="page-track" onTransitionEnd={onTrackTransitionEnd} style={{ '--swipe-offset': swipeOffset + 'px', '--swipe-base': swipeDirection === 'right' ? '-50%' : '0%', '--swipe-duration': swipeAnimating ? '220ms' : '0ms' } as CSSProperties}>
          {swipePreview && swipeDirection === 'right' && <div className="page-slide" key={swipePreview}>{renderPage(swipePreview)}</div>}
          <div className="page-slide" key={active}>{renderPage(active)}</div>
          {swipePreview && swipeDirection === 'left' && <div className="page-slide" key={swipePreview}>{renderPage(swipePreview)}</div>}
        </div>
      </main>

      {!selected && <nav className="bottom-nav" aria-label="Navigation principale" style={{ '--active-index': activeIndex } as CSSProperties}>
        <i className="nav-active-bubble" aria-hidden="true" />
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} className={active === id ? 'nav-item active' : 'nav-item'} onClick={() => changeTab(id)}>
            <span className="nav-icon-wrap"><Icon size={19} strokeWidth={active === id ? 2.3 : 1.8}/></span>
            <span>{label}</span>
          </button>
        ))}
      </nav>}

      {selected && <DetailModal key={selected.id} work={selected} status={watchStatuses[selected.id]} inCollection={collection.includes(selected.id)} inWishlist={watchlist.includes(selected.id)} watchedEpisodes={episodeProgress[selected.id] || []} onClose={() => setSelected(null)} onSetStatus={(status) => setWorkStatus(selected, status)} onRemove={() => { setCollection(current => current.filter(id => id !== selected.id)); setWatchStatuses(current => { const next = { ...current }; delete next[selected.id]; return next }); setSelected(null); notify('Retiré de ta collection') }} onToggleWishlist={() => toggleWatchlist(selected)} onToggleEpisode={(episodeIds, runtimes, throughEpisodeId) => updateEpisodeProgress(selected.id, episodeIds, runtimes, throughEpisodeId)} onRepairArtwork={() => repairSelectedArtwork(selected)} />}
      {toast && <div className="toast"><Check size={15}/>{toast}</div>}
    </div>
  )
}


function UpcomingPage({ onOpen }: { onOpen: (work: Work) => void }) {
  const [releases, setReleases] = useState<ReleaseItem[]>([])
  const [kind, setKind] = useState<'Tout' | 'Film' | 'Série' | 'Animé'>('Tout')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const releaseRepairAttempted = useRef(new Set<string>())
  const repairReleaseArtwork = (item: ReleaseItem) => {
    if (releaseRepairAttempted.current.has(item.id)) return
    releaseRepairAttempted.current.add(item.id)
    const parts = item.id.split('-')
    const providerId = item.source === 'TMDB' ? Number(parts[parts.length - 1]) : Number(parts[1])
    if (!Number.isFinite(providerId)) return
    const workId = item.source === 'TMDB' ? 2_000_000_000 + providerId : -providerId
    const controller = new AbortController()
    fetchArtwork(item.title, item.kind, Number(item.releaseDate.slice(0, 4)), controller.signal, [], workId).then(artwork => {
      if (!artwork) return
      setReleases(current => current.map(release => release.id === item.id ? { ...release, poster: artwork.poster } : release))
    }).catch(() => undefined)
  }

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    fetchUpcomingReleases(controller.signal).then((items) => {
      if (controller.signal.aborted) return
      setReleases(items)
      setLastUpdated(new Date())
    }).catch((reason: unknown) => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Le calendrier est indisponible.')
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })
    return () => controller.abort()
  }, [refreshKey])

  useEffect(() => {
    releases.filter(item => !item.poster).slice(0, 20).forEach(repairReleaseArtwork)
  }, [releases])

  const shown = useMemo(() => releases.filter((item) => kind === 'Tout' || item.kind === kind), [releases, kind])
  const grouped = useMemo(() => {
    const groups = new Map<string, ReleaseItem[]>()
    shown.forEach((item) => {
      const key = item.releaseDate.slice(0, 7)
      groups.set(key, [...(groups.get(key) || []), item])
    })
    return [...groups.entries()]
  }, [shown])
  const monthLabel = (key: string) => new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }).format(new Date(`${key}-01T12:00:00`))
  const hasTmdb = releases.some((item) => item.source === 'TMDB')
  return (
    <section className="page-section upcoming-page">
      
      <div className="page-heading-row"><div><h1>À venir<span className="accent">.</span></h1></div><button className="soft-icon" onClick={() => setRefreshKey((value) => value + 1)} aria-label="Actualiser le calendrier" disabled={loading}><Activity size={18}/></button></div>
      <div className="filter-row">{(['Tout','Film','Série','Animé'] as const).map((item)=><button key={item} className={kind===item?'filter-chip active':'filter-chip'} onClick={()=>setKind(item)}>{item}</button>)}</div>
      <div className="release-status-row"><span>{shown.length} SORTIES RÉFÉRENCÉES</span><span>{lastUpdated ? `Actualisé à ${lastUpdated.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}` : 'Mise à jour automatique à l’ouverture'}</span></div>
      {loading && <div className="release-empty"><Activity size={20}/><span>Actualisation des calendriers…</span></div>}
      {error && <div className="release-error">{error}<button onClick={() => setRefreshKey((value) => value + 1)}>Réessayer</button></div>}
      {!loading && !error && shown.length === 0 && <div className="release-empty"><CalendarDays size={24}/><strong>Aucune sortie à afficher</strong><span>Les prochaines dates apparaîtront ici dès qu'elles seront publiées par les catalogues.</span></div>}
      {!loading && grouped.map(([month, items]) => (
        <section className="release-month" key={month}>
          <div className="release-month-heading"><span>{monthLabel(month)}</span><i/></div>
          <div className="release-list">
            {items.map((item) => (
              <article className="release-card release-card--clickable" key={item.id} role="button" tabIndex={0} aria-label={`Ouvrir la fiche de ${item.title}`} onClick={() => onOpen({
                id: item.source === 'TMDB' ? 2_000_000_000 + Number(item.id.split('-').at(-1)) : -Number(item.id.split('-')[1]),
                title: item.title,
                year: Number(item.releaseDate.slice(0, 4)) || new Date().getFullYear(),
                kind: item.kind,
                genre: item.kind === 'Animé' ? 'Animation' : 'À venir',
                duration: 'À venir',
                rating: 0,
                poster: item.poster || '',
                backdrop: '',
                synopsis: item.overview || 'Synopsis à venir.',
              })} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onOpen({
                id: item.source === 'TMDB' ? 2_000_000_000 + Number(item.id.split('-').at(-1)) : -Number(item.id.split('-')[1]),
                title: item.title,
                year: Number(item.releaseDate.slice(0, 4)) || new Date().getFullYear(),
                kind: item.kind,
                genre: item.kind === 'Animé' ? 'Animation' : 'À venir',
                duration: 'À venir',
                rating: 0,
                poster: item.poster || '',
                backdrop: '',
                synopsis: item.overview || 'Synopsis à venir.',
              }) } }}>
                <div className="release-date"><strong>{new Date(item.releaseDate.length === 10 ? `${item.releaseDate}T12:00:00` : item.releaseDate).toLocaleDateString('fr-FR',{day:'2-digit',timeZone:'Europe/Paris'})}</strong><span>{new Date(item.releaseDate.length === 10 ? `${item.releaseDate}T12:00:00` : item.releaseDate).toLocaleDateString('fr-FR',{weekday:'short',timeZone:'Europe/Paris'}).replace('.','')}</span></div>
                {item.poster ? <SafeImage className="release-poster" src={item.poster} alt={`Affiche de ${item.title}`} loading="lazy" onRepair={() => repairReleaseArtwork(item)}/>: <div className="release-poster release-poster-placeholder"><Film size={19}/></div>}
                <div className="release-info"><div className="release-meta"><span>{item.kind}</span><span>{item.source}</span></div><strong>{item.title}</strong><p>{item.overview}</p><small>{item.dateStatus}</small></div>
              </article>
            ))}
          </div>
        </section>
      ))}
      {!hasTmdb && !loading && <p className="demo-note">Le calendrier des animés est connecté. Pour enrichir aussi les films et séries, ajoute une clé API TMDB dans les variables d'environnement du projet.</p>}
      <p className="demo-note">Les dates proviennent des catalogues sources et peuvent évoluer selon les territoires et les distributeurs. MOVISTICS affiche les dates disponibles, sans les présenter comme garanties.</p>
    </section>
  )
}

function LibraryPage({ items, wishlist, onOpen, onExplore, onSetStatus, onRepairArtwork }: { items: Work[]; wishlist: Work[]; onOpen: (work: Work) => void; onExplore: () => void; onSetStatus: (work: Work, status: 'Terminé' | 'En cours' | 'À voir' | null) => void; onRepairArtwork: (work: Work) => void }) {
  const [view, setView] = useState<'collection' | 'wishlist'>('collection')
  const [kind, setKind] = useState<'Tout' | Kind>('Tout')
  const [statusFilter, setStatusFilter] = useState<'Tout' | 'Terminé' | 'En cours'>('Tout')
  const source = view === 'collection' ? items : wishlist
  const shown = source.filter(work => (kind === 'Tout' || work.kind === kind) && (view === 'wishlist' || statusFilter === 'Tout' || work.status === statusFilter))
  const completed = items.filter(work => work.status === 'Terminé' || work.status === 'Vu').length
  const watching = items.filter(work => work.status === 'En cours').length
  return <section className="page-section library-page">
    <div className="page-heading-row"><div><h1>Ma collection<span className="accent">.</span></h1><p className="muted">{view === 'collection' ? items.length + ' œuvres suivies' : wishlist.length + ' œuvres à découvrir'}</p></div><button className="soft-icon" onClick={onExplore} aria-label="Explorer le catalogue"><Plus size={19}/></button></div>
    <div className="library-views"><button className={view === 'collection' ? 'library-view active' : 'library-view'} onClick={() => setView('collection')}><Library size={15}/> Ma collection <b>{items.length}</b></button><button className={view === 'wishlist' ? 'library-view active' : 'library-view'} onClick={() => setView('wishlist')}><BookmarkPlus size={15}/> À découvrir <b>{wishlist.length}</b></button></div>
    {view === 'collection' && <div className="library-status-summary"><div className="library-status-pill completed"><CheckCircle2 size={16}/><strong>{completed}</strong><span>Terminés</span></div><div className="library-status-pill watching"><ClockIcon size={16}/><strong>{watching}</strong><span>En cours</span></div></div>}
    <div className="filter-row">{(['Tout','Film','Série','Animé'] as const).map(item => <button key={item} className={kind === item ? 'filter-chip active' : 'filter-chip'} onClick={() => setKind(item)}>{item}</button>)}</div>
    {view === 'collection' && <div className="library-status-filters">{(['Tout','Terminé','En cours'] as const).map(item => <button key={item} className={statusFilter === item ? 'status-filter active' : 'status-filter'} onClick={() => setStatusFilter(item)}>{item}</button>)}</div>}
    {shown.length ? <div className="poster-grid">{shown.map(work => <Poster key={work.id} work={work} onClick={() => onOpen(work)} onSetStatus={onSetStatus} onRepairArtwork={onRepairArtwork}/>)}</div> : <div className="empty-state">{view === 'wishlist' ? <BookmarkPlus size={30}/> : <Library size={30}/>}<strong>{view === 'wishlist' ? 'Ta liste est encore vide' : 'Aucune œuvre dans cette sélection'}</strong><p>{view === 'wishlist' ? 'Ajoute les films et séries que tu souhaites découvrir.' : 'Ajoute tes premières œuvres depuis l’exploration.'}</p><button className="primary-button" onClick={onExplore}>Explorer le catalogue</button></div>}
  </section>
}

function StatsPage({ movies, series, episodes, average, minutes }: { movies: number; series: number; episodes: number; average: number; minutes: number }) {
  const hours = Math.floor(minutes / 60), remainingMinutes = minutes % 60
  const days = minutes / 1440, months = days / 30.4375, years = days / 365.25
  const format = (value: number) => value.toLocaleString('fr-FR', { maximumFractionDigits: 1 })
  return <section className="page-section stats-page"><div className="page-heading-row"><div><h1>Statistiques<span className="accent">.</span></h1><p className="muted">Calculées depuis ta collection</p></div><span className="stats-live-indicator"><i/> EN DIRECT</span></div>
    <div className="stats-feature"><div className="stats-feature-copy"><span className="stats-label">TEMPS DE VISIONNAGE CONFIRMÉ</span><strong>{hours}<span>h</span> {remainingMinutes}<span>min</span></strong><p>Films terminés et épisodes cochés comme vus</p></div><div className="stats-graphic"><div className="graphic-ring"><span><Clock3 size={23}/></span></div></div></div>
    <div className="stats-grid"><div className="metric-card"><span className="metric-icon"><Film size={20}/></span><strong>{movies}</strong><span className="metric-label">Films dans ta collection</span></div><div className="metric-card"><span className="metric-icon"><Tv size={20}/></span><strong>{series}</strong><span className="metric-label">Séries & animés suivis</span></div><div className="metric-card"><span className="metric-icon"><Layers3 size={20}/></span><strong>{episodes}</strong><span className="metric-label">Épisodes vus</span></div><div className="metric-card"><span className="metric-icon"><Star size={20}/></span><strong>{average ? average.toLocaleString('fr-FR',{minimumFractionDigits:1,maximumFractionDigits:1}) : '—'}</strong><span className="metric-label">Note moyenne TMDB des œuvres</span></div></div>
    <div className="watch-equivalent"><div className="watch-equivalent-heading"><span>TON TEMPS À L’ÉCRAN</span><small>Équivalent du temps réellement renseigné</small></div><div className="watch-equivalent-grid"><div><strong>{format(days)}</strong><span>jours</span></div><div><strong>{format(months)}</strong><span>mois</span></div><div><strong>{format(years)}</strong><span>années</span></div></div><p className="stats-data-note">Calcul fondé sur la durée des films terminés et des épisodes cochés. Les durées inconnues ne sont pas estimées.</p></div>
  </section>
}

function RankPage({ kind, setKind, items, candidates, onToggleSelection, onOpen, onSetPosition, onRepairArtwork }: { kind: Kind; setKind: (kind: Kind) => void; items: Work[]; candidates: Work[]; onToggleSelection: (kind: Kind, workId: number) => void; onOpen: (work: Work) => void; onSetPosition: (kind: Kind, workId: number, position: number, ids: number[]) => void; onRepairArtwork: (work: Work) => void }) {
  const rankedItems = items.slice(0, 50)
  const ids = rankedItems.map(work => work.id)
  const [managing, setManaging] = useState(false)
  const [pickerQuery, setPickerQuery] = useState('')
  const normalizedPickerQuery = pickerQuery.trim().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLocaleLowerCase('fr-FR')
  const searchableCandidates = candidates.filter(work => !normalizedPickerQuery || work.title.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLocaleLowerCase('fr-FR').includes(normalizedPickerQuery) || (work.aliases || []).some(alias => alias.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLocaleLowerCase('fr-FR').includes(normalizedPickerQuery)))
  const [draggingId, setDraggingId] = useState<number | null>(null)
  const [dropIndex, setDropIndex] = useState<number | null>(null)
  const holdTimer = useRef<number | null>(null)
  const pointerId = useRef<number | null>(null)
  const didDrag = useRef(false)
  const clearHold = () => { if (holdTimer.current !== null) window.clearTimeout(holdTimer.current); holdTimer.current = null }
  const finishDrag = () => { clearHold(); if (draggingId !== null && dropIndex !== null) { const currentIndex = ids.indexOf(draggingId); if (currentIndex !== dropIndex) onSetPosition(kind, draggingId, dropIndex + 1, ids) } setDraggingId(null); setDropIndex(null); pointerId.current = null }
  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>, workId: number, index: number) => { if (event.pointerType === 'mouse' && event.button !== 0) return; pointerId.current = event.pointerId; didDrag.current = false; const row = event.currentTarget; holdTimer.current = window.setTimeout(() => { setDraggingId(workId); setDropIndex(index); didDrag.current = true; try { row.setPointerCapture(event.pointerId) } catch { /* optional */ } }, 320) }
  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => { if (pointerId.current !== event.pointerId || draggingId === null) return; const rows = [...document.querySelectorAll<HTMLElement>('.rank-row[data-rank-id]')]; const y = event.clientY; let next = rows.findIndex(row => y < row.getBoundingClientRect().top + row.getBoundingClientRect().height / 2); if (next < 0) next = Math.max(0, rows.length - 1); setDropIndex(next) }
  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => { if (pointerId.current === event.pointerId) finishDrag() }
  const handlePointerCancel = () => { clearHold(); setDraggingId(null); setDropIndex(null); pointerId.current = null }
  return <section className="page-section">
    <div className="page-heading-row"><div><h1>Classements<span className="accent">.</span></h1><p className="muted">Compose ton Top 50 et déplace les œuvres au doigt.</p></div><Trophy className="heading-art" size={27}/></div>
    <div className="rank-tabs">{(['Film','Série','Animé'] as const).map(item=><button key={item} className={kind===item?'rank-tab active':'rank-tab'} onClick={()=>setKind(item)}>{item==='Animé'?'Animés':item+'s'}</button>)}</div>
    <div className="rank-feature"><span className="rank-crown"><Trophy size={18}/></span><div><h3>Top 50 {kind === 'Animé' ? 'animés' : kind === 'Série' ? 'séries' : 'films'}</h3><p>Ton classement, composé uniquement de tes favoris.</p></div><span className="top-count"><strong>{rankedItems.length}</strong><b>œuvres</b></span></div>
    <div className="rank-manage-bar"><div><strong>{rankedItems.length} / 50 sélectionnées</strong><small>{candidates.length} dans ta collection</small></div><button className="rank-manage-button" onClick={()=>setManaging(value=>!value)}>{managing ? 'Fermer' : 'Choisir mes œuvres'}</button></div>
    {managing && <div className="rank-picker"><div className="rank-picker-heading"><strong>Ajouter à mon Top 50</strong><span>{rankedItems.length} / 50</span></div>
      <label className="rank-picker-search"><Search size={16}/><input value={pickerQuery} onChange={event => setPickerQuery(event.target.value)} placeholder={`Rechercher dans tes ${kind === 'Animé' ? 'animés' : kind === 'Série' ? 'séries' : 'films'}…`} type="search" autoComplete="off"/><span>{searchableCandidates.length}</span></label>
      {candidates.length ? searchableCandidates.length ? searchableCandidates.map(work => <button key={work.id} className={ids.includes(work.id) ? 'rank-pick-row selected' : 'rank-pick-row'} onClick={()=>onToggleSelection(kind,work.id)}><SafeImage src={work.poster} alt="" onRepair={() => onRepairArtwork(work)}/><span><strong>{work.title}</strong><small>{work.year} · {work.kind}</small></span><i>{ids.includes(work.id) ? '✓' : '+'}</i></button>) : <p className="search-feedback">Aucun titre ne correspond à « {pickerQuery} ».</p> : <p className="search-feedback">Ajoute d’abord des œuvres à ta collection pour pouvoir les classer.</p>}
    </div>}
    {rankedItems.length ? <div className="rank-list">{rankedItems.map((work,index)=><div className={draggingId===work.id?'rank-row rank-row-editable rank-row-dragging':'rank-row rank-row-editable'} data-rank-id={work.id} key={work.id} onPointerDown={event=>handlePointerDown(event,work.id,index)} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerCancel={handlePointerCancel} onLostPointerCapture={()=>{ if(draggingId!==null) finishDrag() }}>
      {dropIndex===index && draggingId!==null && draggingId!==work.id && <span className="rank-drop-marker" aria-hidden="true"/>}
      <span className={index===0?'rank-number first':'rank-number'}>{String(index+1).padStart(2,'0')}</span><button className="rank-open" onClick={()=>{ if(!didDrag.current) onOpen(work) }}><SafeImage src={work.poster} alt="" onRepair={() => onRepairArtwork(work)}/><span className="rank-info"><strong>{work.title}</strong><small>{work.year} · {work.genre}</small></span></button><span className="rank-drag-grip" aria-hidden="true"><i/><i/><i/></span>
    </div>)}</div> : <div className="empty-state"><Trophy size={30}/><strong>Ton Top est encore vide</strong><p>Choisis les films, séries ou animés que tu aimes vraiment. Tu peux commencer avec seulement quelques œuvres.</p><button className="primary-button" onClick={()=>setManaging(true)}>Composer mon classement</button></div>}
  </section>
}
function SeriesTracker({ work, status, watchedEpisodes, onToggleEpisode }: { work: Work; status?: 'Terminé' | 'En cours'; watchedEpisodes: number[]; onToggleEpisode: (episodeIds: number[], runtimes: Record<number, number>, throughEpisodeId?: number) => void }) {
  const [guide, setGuide] = useState<SeriesGuide | null>(null)
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<number | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    fetchSeriesGuide(work.title, work.year, controller.signal, work.aliases || []).then(result => { if (!controller.signal.aborted) { setGuide(result); setExpanded(result?.seasons.filter(season => season.seasonNumber > 0)[0]?.seasonNumber ?? 0) } }).catch(() => undefined).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [work.id, work.title, work.year])
  const today = new Date().toISOString().slice(0, 10)
  const orderedEpisodes = guide?.seasons.flatMap(season => season.episodes).filter(episode => !episode.airDate || episode.airDate <= today) || []
  const allEpisodeIds = orderedEpisodes.map(episode => episode.id)
  const allEpisodeRuntimes = Object.fromEntries(orderedEpisodes.filter(episode => episode.runtime).map(episode => [episode.id, episode.runtime as number]))
  const allEpisodes = allEpisodeIds.length
  const watchedCount = orderedEpisodes.filter(episode => watchedEpisodes.includes(episode.id)).length
  useEffect(() => {
    if (status === 'Terminé' && allEpisodeIds.length && watchedCount < allEpisodeIds.length) onToggleEpisode(allEpisodeIds, allEpisodeRuntimes)
  }, [status, guide?.id, watchedCount, allEpisodes])
  if (loading) return <section className="series-tracker"><div className="series-section-heading"><Tv size={17}/> <h3>Saisons et épisodes</h3></div><p className="series-loading">Récupération des saisons et des épisodes…</p></section>
  if (!guide) return <section className="series-tracker"><div className="series-section-heading"><Tv size={17}/> <h3>Saisons et épisodes</h3></div><p className="series-loading">Le détail des épisodes n’est pas disponible pour cette série pour le moment.</p></section>
  return <section className="series-tracker">
    <div className="series-section-heading"><Tv size={17}/><h3>Saisons et épisodes</h3><span>{watchedCount}/{allEpisodes} vus</span></div>
    {guide.nextEpisode && <div className="next-episode-card"><span className="next-episode-label"><ClockIcon size={13}/> PROCHAINEMENT</span><strong>{guide.nextEpisode.name}</strong><small>Saison {guide.nextEpisode.seasonNumber} · Épisode {guide.nextEpisode.episodeNumber}{guide.nextEpisode.airDate ? ' · ' + new Date(guide.nextEpisode.airDate + 'T12:00:00').toLocaleDateString('fr-FR') : ''}</small></div>}
    <div className="series-season-list" aria-label="Liste des saisons">{guide.seasons.map(season => {
      const seasonWatched = season.episodes.filter(episode => watchedEpisodes.includes(episode.id)).length
      const isFuture = season.airDate && season.airDate > new Date().toISOString().slice(0,10)
      return <div className="series-season" key={season.id}>
        <button className="series-season-toggle" onClick={() => setExpanded(expanded === season.seasonNumber ? null : season.seasonNumber)}>
          {season.poster ? <SafeImage src={season.poster} alt="" className="season-thumb"/> : <span className="season-thumb season-thumb-empty"><Tv size={16}/></span>}
          <span className="season-copy"><strong>{season.name}</strong><small>{season.episodes.length ? seasonWatched + '/' + season.episodes.length + ' épisodes vus' : isFuture ? 'Disponible prochainement' : 'Épisodes non renseignés'}{season.airDate ? ' · ' + new Date(season.airDate + 'T12:00:00').toLocaleDateString('fr-FR',{month:'short',year:'numeric'}) : ''}</small></span>
          {isFuture && <span className="coming-pill">À venir</span>}<ChevronDown size={16} className={expanded === season.seasonNumber ? 'season-chevron open' : 'season-chevron'}/>
        </button>
        {expanded === season.seasonNumber && <div className="series-episodes">{season.episodes.length ? season.episodes.map(episode => {
          const done = watchedEpisodes.includes(episode.id)
          const future = episode.airDate && episode.airDate > new Date().toISOString().slice(0,10)
          return <div className={done ? 'episode-row watched' : 'episode-row'} key={episode.id}>
            {episode.still ? <SafeImage src={episode.still} alt="" className="episode-still"/> : <span className="episode-still episode-still-empty"><Play size={14}/></span>}
            <div className="episode-copy"><strong>{String(episode.episodeNumber).padStart(2,'0')} · {episode.name}</strong><small>{future ? 'Disponible le ' : ''}{episode.airDate ? new Date(episode.airDate + 'T12:00:00').toLocaleDateString('fr-FR') : 'Date inconnue'}{episode.runtime ? ' · ' + episode.runtime + ' min' : ''}</small>{episode.overview && <p>{episode.overview}</p>}</div>
            <button className={done ? 'episode-check done' : 'episode-check'} onClick={() => !future && onToggleEpisode(allEpisodeIds, allEpisodeRuntimes, episode.id)} disabled={Boolean(future)} aria-label={done ? 'Marquer comme non vu' : 'Marquer comme vu'}><Check size={14}/></button>
          </div>
        }) : <p className="series-loading">La liste des épisodes sera disponible dès que la source l’aura publiée.</p>}</div>}
      </div>
    })}</div>
    <p className="series-source-note">Informations de saisons et de diffusion issues de TMDB. Les dates peuvent évoluer.</p>
  </section>
}

function DetailModal({ work, status, inCollection, inWishlist, watchedEpisodes, onClose, onSetStatus, onRemove, onToggleWishlist, onToggleEpisode, onRepairArtwork }: { work: Work; status?: 'Terminé' | 'En cours'; inCollection: boolean; inWishlist: boolean; watchedEpisodes: number[]; onClose: () => void; onSetStatus: (status: 'Terminé' | 'En cours') => void; onRemove: () => void; onToggleWishlist: () => void; onToggleEpisode: (episodeIds: number[], runtimes: Record<number, number>, throughEpisodeId?: number) => void; onRepairArtwork: () => void }) {
  const detailTouch = useRef<{ x: number; y: number } | null>(null)
  const [dragY, setDragY] = useState(0)
  const [closing, setClosing] = useState(false)
  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => { const point = event.touches[0]; detailTouch.current = { x: point.clientX, y: point.clientY } }
  const handleTouchMove = (event: TouchEvent<HTMLDivElement>) => { if (!detailTouch.current || closing) return; const point = event.touches[0]; const dy = point.clientY - detailTouch.current.y; const dx = point.clientX - detailTouch.current.x; if (dy > 0 && dy > Math.abs(dx)) setDragY(dy) }
  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => { if (!detailTouch.current) return; const dy = event.changedTouches[0].clientY - detailTouch.current.y; const dx = event.changedTouches[0].clientX - detailTouch.current.x; detailTouch.current = null; if (dy > 85 && dy > Math.abs(dx) * 1.2) setClosing(true); else setDragY(0) }
  const beginClose = () => setClosing(true)
  return <div className={closing ? 'modal-backdrop closing' : 'modal-backdrop'} onClick={beginClose}><section className={closing ? 'detail-sheet closing' : dragY ? 'detail-sheet dragging' : 'detail-sheet'} style={{ transform: dragY && !closing ? 'translateY(' + dragY + 'px)' : undefined }} onAnimationEnd={event => { if (closing && event.currentTarget === event.target && event.animationName === 'sheetOut') onClose() }} onClick={event => event.stopPropagation()}>
    <button className="detail-close" onClick={beginClose} aria-label="Fermer la fiche"><X size={18}/></button>
    <div className="detail-backdrop" onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}><SafeImage key={`${work.id}-backdrop-${work.backdrop}`} src={work.backdrop} loading="eager" alt="" onRepair={onRepairArtwork}/><div/></div>
    <div className="detail-body">
      <div className="detail-main"><SafeImage key={`${work.id}-poster-${work.poster}`} className="detail-poster" src={work.poster} loading="eager" alt="" onRepair={onRepairArtwork}/><div className="detail-heading"><span className="eyebrow">{work.kind.toUpperCase()} · {work.year}</span><h2>{work.title}</h2><span className="detail-rating"><Star size={14} fill="currentColor"/>{work.rating.toFixed(1)} <small>/ 10</small></span></div></div>
      <div className="detail-tags"><span>{work.genre}</span><span>{work.duration}</span><span>Tout public</span></div>
      <h3>Synopsis</h3><p className="detail-synopsis">{work.synopsis}</p>
      <div className="detail-facts"><div><small>FORMAT</small><strong>{work.kind}</strong></div><div><small>ANNÉE</small><strong>{work.year}</strong></div><div><small>DURÉE</small><strong>{work.duration}</strong></div></div>
      <div className="detail-watch-controls"><span className="detail-control-label">MON SUIVI</span><div className="detail-status-actions"><button className={status === 'Terminé' ? 'detail-status completed active' : 'detail-status completed'} onClick={() => onSetStatus('Terminé')}><CheckCircle2 size={16}/> Terminé</button><button className={status === 'En cours' ? 'detail-status watching active' : 'detail-status watching'} onClick={() => onSetStatus('En cours')}><ClockIcon size={16}/> En cours</button></div>{inCollection && <button className="remove-collection-action" onClick={onRemove}>Retirer de ma collection</button>}<button className={inWishlist ? 'wishlist-action active' : 'wishlist-action'} onClick={onToggleWishlist}><BookmarkPlus size={15}/>{inWishlist ? 'Dans À découvrir' : 'Ajouter à À découvrir'}</button></div>
      {(work.kind === 'Série' || work.kind === 'Animé') && <SeriesTracker work={work} status={status} watchedEpisodes={watchedEpisodes} onToggleEpisode={onToggleEpisode}/>}
    </div>
  </section></div>
}

export default App
