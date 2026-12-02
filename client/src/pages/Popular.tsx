import { useEffect, useRef, useState } from 'react';
import { api } from '../api/client';
import { getExcludeExplicit } from '../utils/recommendationSettings';
import { usePlayer } from '../store/player';
import TrackList from '../components/TrackList';
import type { Track } from '../types';

const PAGE_SIZE = 30;
const POPULAR_CONTEXT = 'popular-page';

export default function Popular() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const offsetRef = useRef(0);
  const appendQueueTracks = usePlayer((state) => state.appendQueueTracks);

  useEffect(() => {
    let cancelled = false;

    api.get<Track[]>('/tracks', {
      params: {
        explicit: getExcludeExplicit() ? 0 : 1,
        limit: PAGE_SIZE,
        offset: 0,
        sort: 'popular',
      },
    })
      .then((res) => {
        if (cancelled) return;
        setTracks(res.data);
        offsetRef.current = res.data.length;
        setHasMore(res.data.length === PAGE_SIZE);
      })
      .catch(console.error)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;

    setLoadingMore(true);
    try {
      const { data } = await api.get<Track[]>('/tracks', {
        params: {
          explicit: getExcludeExplicit() ? 0 : 1,
          limit: PAGE_SIZE,
          offset: offsetRef.current,
          sort: 'popular',
        },
      });

      if (data.length === 0) {
        setHasMore(false);
        return;
      }

      const existingIds = new Set(tracks.map((track) => track.id));
      const additions = data.filter((track) => !existingIds.has(track.id));

      offsetRef.current += data.length;
      setTracks((prev) => [...prev, ...additions]);
      setHasMore(data.length === PAGE_SIZE);

      if (additions.length > 0) {
        appendQueueTracks(additions, POPULAR_CONTEXT);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="home-page">
      <header className="home-header">
        <h1>Популярно сейчас</h1>
      </header>

      {loading ? (
        <p className="muted">Загрузка...</p>
      ) : tracks.length === 0 ? (
        <p className="muted">Пока нет опубликованных треков.</p>
      ) : (
        <>
          <TrackList tracks={tracks} contextId={POPULAR_CONTEXT} columns={1} />
          {hasMore && (
            <div className="popular-load-more">
              <button
                type="button"
                className="btn-pill btn-pill-ghost"
                onClick={loadMore}
                disabled={loadingMore}
              >
                {loadingMore ? 'Загружаем...' : 'Загрузить ещё 30'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
