import { create } from 'zustand';
import type { Track } from '../types';

export type RepeatMode = 'off' | 'all' | 'one';

interface PlayerState {
  current: Track | null;
  queue: Track[];
  originalQueue: Track[];
  currentIndex: number;
  fadeIn: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  isPlaying: boolean;
  isLyricsOpen: boolean;

  playbackContext: string | null;
  setTrack: (track: Track, queue?: Track[], context?: string) => void;
  playAtIndex: (index: number) => void;
  next: () => void;
  prev: () => void;
  stop: () => void;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
  setIsPlaying: (val: boolean) => void;
  togglePlay: () => void;
  updateQueue: (newQueue: Track[]) => void;
  appendQueueTracks: (tracks: Track[], context?: string) => void;
  removeTrackFromQueue: (trackId: number) => void;
  toggleLyrics: () => void;
  setLyricsOpen: (v: boolean) => void;
}

function shuffleArray<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export const usePlayer = create<PlayerState>((set, get) => ({
  current: null,
  queue: [],
  originalQueue: [],
  currentIndex: -1,
  fadeIn: false,
  shuffle: false,
  repeat: 'off',
  isPlaying: false,
  playbackContext: null,
  isLyricsOpen: false,

  toggleLyrics: () => set((s) => ({ isLyricsOpen: !s.isLyricsOpen })),
  setLyricsOpen: (v) => set({ isLyricsOpen: v }),

  setTrack: (track, queue, context) => {
    const q = queue ?? get().queue;
    const { shuffle } = get();

    if (shuffle) {
      const others = q.filter((t) => t.id !== track.id);
      set({
        current: track,
        queue: [track, ...shuffleArray(others)],
        originalQueue: q,
        currentIndex: 0,
        fadeIn: false,
        isPlaying: true,
        playbackContext: context || null,
      });
    } else {
      const idx = q.findIndex((t) => t.id === track.id);
      set({
        current: track,
        queue: q,
        originalQueue: q,
        currentIndex: idx >= 0 ? idx : 0,
        fadeIn: false,
        isPlaying: true,
        playbackContext: context || null,
      });
    }
  },

  playAtIndex: (index) => {
    const { queue } = get();
    if (index < 0 || index >= queue.length) return;
    set({
      current: queue[index],
      currentIndex: index,
      fadeIn: true,
      isPlaying: true,
    });
  },

  next: () => {
    const { queue, currentIndex, repeat } = get();
    if (queue.length === 0) return;
    const nextIdx = currentIndex + 1;
    if (nextIdx >= queue.length) {
      if (repeat === 'all') {
        set({ current: queue[0], currentIndex: 0, fadeIn: true, isPlaying: true });
      }
      return;
    }
    set({ current: queue[nextIdx], currentIndex: nextIdx, fadeIn: true, isPlaying: true });
  },

  prev: () => {
    const { queue, currentIndex } = get();
    if (queue.length === 0) return;
    const prevIdx = (currentIndex - 1 + queue.length) % queue.length;
    set({ current: queue[prevIdx], currentIndex: prevIdx, fadeIn: true, isPlaying: true });
  },

  stop: () =>
    set({
      current: null,
      queue: [],
      originalQueue: [],
      currentIndex: -1,
      fadeIn: false,
      isPlaying: false,
    }),

  toggleShuffle: () => {
    const { shuffle, queue, current } = get();
    if (!current) {
      set({ shuffle: !shuffle });
      return;
    }
    if (!shuffle) {
      const others = queue.filter((t) => t.id !== current.id);
      set({ shuffle: true, queue: [current, ...shuffleArray(others)], currentIndex: 0 });
    } else {
      const { originalQueue } = get();
      const restored = originalQueue.length > 0 ? originalQueue : queue;
      const idx = restored.findIndex((t) => t.id === current.id);
      set({ shuffle: false, queue: restored, currentIndex: idx >= 0 ? idx : 0 });
    }
  },

  toggleRepeat: () => {
    const order: RepeatMode[] = ['off', 'all', 'one'];
    const idx = order.indexOf(get().repeat);
    set({ repeat: order[(idx + 1) % order.length] });
  },

  setIsPlaying: (val) => set({ isPlaying: val }),
  togglePlay: () => set((state) => ({ isPlaying: !state.isPlaying })),

  updateQueue: (newQueue) => {
    const { current, shuffle } = get();
    if (!current) return;

    const newIdx = newQueue.findIndex(t => t.id === current.id);
    
    if (newIdx === -1) return; 

    if (shuffle) {
      set({ originalQueue: newQueue });
    } else {
      set({ 
        queue: newQueue, 
        originalQueue: newQueue,
        currentIndex: newIdx 
      });
    }
  },

  appendQueueTracks: (tracks, context) => {
    const { current, queue, originalQueue, shuffle, playbackContext } = get();
    if (!current) return;
    if (context && playbackContext !== context) return;

    const existingIds = new Set(queue.map((track) => track.id));
    const additions = tracks.filter((track) => !existingIds.has(track.id));
    if (additions.length === 0) return;

    const originalAdditions = [...additions];
    const queueAdditions = shuffle ? shuffleArray(additions) : additions;

    set({
      queue: [...queue, ...queueAdditions],
      originalQueue: [...originalQueue, ...originalAdditions],
    });
  },

  removeTrackFromQueue: (trackId) => {
    const { queue, originalQueue, current, currentIndex } = get();

    const newQueue = queue.filter(t => t.id !== trackId);
    const newOriginalQueue = originalQueue.filter(t => t.id !== trackId);

    if (newQueue.length === 0) {
      get().stop();
      return;
    }

    if (current?.id === trackId) {
      let nextIndex = currentIndex;
      
      if (nextIndex >= newQueue.length) {
        nextIndex = newQueue.length - 1;
      }

      set({
        queue: newQueue,
        originalQueue: newOriginalQueue,
        current: newQueue[nextIndex],
        currentIndex: nextIndex,
        isPlaying: true,
        fadeIn: true,
      });
    } else {
      const newCurrentIndex = newQueue.findIndex(t => t.id === current?.id);
      set({
        queue: newQueue,
        originalQueue: newOriginalQueue,
        currentIndex: newCurrentIndex >= 0 ? newCurrentIndex : 0
      });
    }
  },
}));