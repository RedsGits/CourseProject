import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../store/auth';
import BrandLogo from '../components/BrandLogo';
import { api } from '../api/client';
import LabelTrackRow from '../components/label/LabelTrackRow';
import AlbumsTab from '../components/label/AlbumsTab';
import ArtistsTab from '../components/label/ArtistsTab';
import AdminTab from '../components/label/AdminTab';
import EditTrackModal from '../components/label/EditTrackModal';
import KaraokeEditorModal from '../components/label/KaraokeEditorModal';
import { GENRE_ORDER, genreLabel } from '../utils/genres';
import type { Track } from '../types';

type Tab = 'tracks' | 'albums' | 'artists' | 'admin';

function TracksTab() {
  const { user } = useAuth();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fetchingId, setFetchingId] = useState<number | null>(null);
  const [editingTrack, setEditingTrack] = useState<Track | null>(null);
  const [karaokeTrack, setKaraokeTrack] = useState<Track | null>(null);
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'title' | 'artist' | 'plays-desc' | 'plays-asc'>('title');
  const [lyricsFilter, setLyricsFilter] = useState<'all' | 'with' | 'without'>('all');
  const [karaokeFilter, setKaraokeFilter] = useState<'all' | 'with' | 'without'>('all');
  const [genreFilter, setGenreFilter] = useState('all');

  const loadTracks = async () => {
    setLoading(true);
    setError(null);
    try {
      const url = user?.role === 'LABEL' ? `/tracks?labelId=${user.id}` : '/tracks';
      const { data } = await api.get<Track[]>(url);
      setTracks(data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Ошибка загрузки треков');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTracks();
  }, [user]);

  const primaryArtistName = (track: Track) =>
    track.artists?.find((artist) => artist.role === 'PRIMARY')?.name ??
    track.artists?.[0]?.name ??
    '';

  const genres = useMemo(() => {
    const found = new Set(tracks.map((track) => track.genre));
    return [...found].sort(
      (a, b) => GENRE_ORDER.indexOf(a as any) - GENRE_ORDER.indexOf(b as any),
    );
  }, [tracks]);

  const filteredTracks = useMemo(() => {
    const search = query.trim().toLowerCase();
    const filtered = tracks.filter((track) => {
      const matchesSearch = !search ||
        track.title.toLowerCase().includes(search) ||
        primaryArtistName(track).toLowerCase().includes(search) ||
        (track.album?.title ?? '').toLowerCase().includes(search);
      const hasLyrics = Boolean(track.lyrics?.trim());
      const hasKaraoke = Boolean(track.syncedLyrics?.trim());
      const matchesLyrics = lyricsFilter === 'all' ||
        (lyricsFilter === 'with' && hasLyrics) ||
        (lyricsFilter === 'without' && !hasLyrics);
      const matchesKaraoke = karaokeFilter === 'all' ||
        (karaokeFilter === 'with' && hasKaraoke) ||
        (karaokeFilter === 'without' && !hasKaraoke);
      const matchesGenre = genreFilter === 'all' || track.genre === genreFilter;
      return matchesSearch && matchesLyrics && matchesKaraoke && matchesGenre;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'plays-desc') return b.playCount - a.playCount || a.title.localeCompare(b.title, 'ru');
      if (sortBy === 'plays-asc') return a.playCount - b.playCount || a.title.localeCompare(b.title, 'ru');
      if (sortBy === 'artist') {
        return primaryArtistName(a).localeCompare(primaryArtistName(b), 'ru') ||
          a.title.localeCompare(b.title, 'ru');
      }
      return a.title.localeCompare(b.title, 'ru');
    });
  }, [tracks, query, sortBy, lyricsFilter, karaokeFilter, genreFilter]);

  const hasActiveFilters = Boolean(query) || sortBy !== 'title' ||
    lyricsFilter !== 'all' || karaokeFilter !== 'all' || genreFilter !== 'all';

  const resetFilters = () => {
    setQuery('');
    setSortBy('title');
    setLyricsFilter('all');
    setKaraokeFilter('all');
    setGenreFilter('all');
  };

  const handleFetch = async (trackId: number) => {
    setFetchingId(trackId);
    try {
      const { data } = await api.post(`/tracks/${trackId}/lyrics/fetch`);
      setTracks((prev) =>
        prev.map((t) =>
          t.id === trackId
            ? { ...t, lyrics: data.lyrics, syncedLyrics: data.syncedLyrics }
            : t
        )
      );
      if (!data.found) alert('lrclib не нашёл текст для этого трека');
    } catch (err: any) {
      alert(err.response?.data?.error || 'Не удалось получить текст');
    } finally {
      setFetchingId(null);
    }
  };

  const handleDelete = async (trackId: number) => {
    if (!confirm('Удалить трек? Файл будет удалён с диска. Это нельзя отменить.')) return;
    try {
      await api.delete(`/tracks/${trackId}`);
      setTracks((prev) => prev.filter((t) => t.id !== trackId));
    } catch (err: any) {
      alert(err.response?.data?.error || 'Не удалось удалить трек');
    }
  };

  if (loading) return <p className="muted">Загрузка треков...</p>;
  if (error) return <p className="muted">{error}</p>;

  return (
    <div>
      <div className="label-tab-header">
        <h2 className="label-tab-title">
          {user?.role === 'LABEL' ? 'Мои треки' : 'Все треки'} ({filteredTracks.length}
          {filteredTracks.length !== tracks.length ? ` из ${tracks.length}` : ''})
        </h2>
        <p className="muted" style={{ margin: 0, fontSize: '13px' }}>
          Загрузка треков — во вкладке «Альбомы»
        </p>
      </div>

      <div className="label-toolbar">
        <input
          type="search"
          className="label-search-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Поиск по трекам и исполнителям"
          aria-label="Поиск по трекам и исполнителям"
        />
        <select
          className="label-select"
          value={sortBy}
          onChange={(event) => setSortBy(event.target.value as typeof sortBy)}
          aria-label="Сортировка треков"
        >
          <option value="title">По названию (А–Я)</option>
          <option value="artist">По основному исполнителю (А–Я)</option>
          <option value="plays-desc">По прослушиваниям (больше)</option>
          <option value="plays-asc">По прослушиваниям (меньше)</option>
        </select>
        <select
          className="label-select"
          value={lyricsFilter}
          onChange={(event) => setLyricsFilter(event.target.value as typeof lyricsFilter)}
          aria-label="Фильтр по тексту"
        >
          <option value="all">Текст: все</option>
          <option value="with">С текстом</option>
          <option value="without">Без текста</option>
        </select>
        <select
          className="label-select"
          value={karaokeFilter}
          onChange={(event) => setKaraokeFilter(event.target.value as typeof karaokeFilter)}
          aria-label="Фильтр по караоке"
        >
          <option value="all">Караоке: все</option>
          <option value="with">С караоке</option>
          <option value="without">Без караоке</option>
        </select>
        <select
          className="label-select"
          value={genreFilter}
          onChange={(event) => setGenreFilter(event.target.value)}
          aria-label="Фильтр по жанру"
        >
          <option value="all">Все жанры</option>
          {genres.map((genre) => (
            <option key={genre} value={genre}>{genreLabel(genre)}</option>
          ))}
        </select>
        {hasActiveFilters && (
          <button type="button" className="label-toolbar-reset" onClick={resetFilters}>
            Сбросить
          </button>
        )}
      </div>

      {tracks.length === 0 ? (
        <p className="muted">Пока нет треков. Загрузите первый.</p>
      ) : filteredTracks.length === 0 ? (
        <p className="muted">По выбранным условиям треки не найдены.</p>
      ) : (
        <div className="label-tracks-list">
          {filteredTracks.map((track) => (
            <LabelTrackRow
              key={track.id}
              track={track}
              onFetchLyrics={() => handleFetch(track.id)}
              isFetching={fetchingId === track.id}
              onEdit={() => setEditingTrack(track)}
              onKaraoke={() => setKaraokeTrack(track)}
              onDelete={() => handleDelete(track.id)}
            />
          ))}
        </div>
      )}

      {editingTrack && (
        <EditTrackModal
          track={editingTrack}
          onClose={() => setEditingTrack(null)}
          onSuccess={() => { setEditingTrack(null); loadTracks(); }}
        />
      )}
      
      {karaokeTrack && (
        <KaraokeEditorModal
          track={karaokeTrack}
          onClose={() => setKaraokeTrack(null)}
          onSuccess={() => { setKaraokeTrack(null); loadTracks(); }}
        />
      )}
    </div>
  );
}

export default function LabelDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('tracks');

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    if (user.role === 'USER') navigate('/');
  }, [user, navigate]);

  if (!user || user.role === 'USER') return null;

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div className="label-dashboard">
      <header className="label-dashboard-header">
        <Link to="/label" className="label-dashboard-logo">
          <BrandLogo variant="icon" className="logo-icon" />
          <span className="logo-text" style={{ opacity: 1, transform: 'none' }}>DoeReMi</span>
          <span className="label-dashboard-badge">{user.role}</span>
        </Link>
        <div className="label-dashboard-user">
          {user.role === 'ADMIN' && <Link to="/" className="label-back-link">← К пользовательскому интерфейсу</Link>}
          <span className="label-dashboard-username">{user.name ?? user.email}</span>
          <button className="btn-pill" onClick={handleLogout}>Выйти</button>
        </div>
      </header>

      <main className="label-dashboard-content">
        <div className="label-dashboard-tabs">
          <button className={`label-tab ${activeTab === 'tracks' ? 'active' : ''}`} onClick={() => setActiveTab('tracks')}>Треки</button>
          <button className={`label-tab ${activeTab === 'albums' ? 'active' : ''}`} onClick={() => setActiveTab('albums')}>Альбомы</button>
          <button className={`label-tab ${activeTab === 'artists' ? 'active' : ''}`} onClick={() => setActiveTab('artists')}>Артисты</button>
          
          {user.role === 'ADMIN' && (
            <button className={`label-tab ${activeTab === 'admin' ? 'active' : ''}`} onClick={() => setActiveTab('admin')}>
              Админ
            </button>
          )}
        </div>

        <div className="label-tab-content">
          {activeTab === 'tracks' && <TracksTab />}
          {activeTab === 'albums' && <AlbumsTab />}
          {activeTab === 'artists' && <ArtistsTab />}
          
          {activeTab === 'admin' && <AdminTab />}
        </div>
      </main>
    </div>
  );
}