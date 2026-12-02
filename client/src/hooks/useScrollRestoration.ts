import { useEffect, useRef, type RefObject } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

const STORAGE_KEY = 'doeremi.scroll-positions.v1';

type Positions = Record<string, number>;

function readPositions(): Positions {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writePositions(positions: Positions) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(positions));
  } catch {
  }
}

function routeKeys(pathname: string, search: string, key: string): string[] {
  return [`key:${key}`, `path:${pathname}${search}`];
}

export function useScrollRestoration(containerRef: RefObject<HTMLElement | null>) {
  const location = useLocation();
  const navigationType = useNavigationType();
  const positionsRef = useRef<Positions>(readPositions());
  const activeKeyRef = useRef<string>(`key:${location.key}`);
  const restoreTokenRef = useRef(0);

  useEffect(() => {
    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
    }
  }, []);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    let frame = 0;
    const save = () => {
      frame = 0;
      const positions = positionsRef.current;
      positions[activeKeyRef.current] = element.scrollTop;
      positions[`path:${location.pathname}${location.search}`] = element.scrollTop;
      writePositions(positions);
    };
    const handleScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(save);
    };
    const persistNow = () => {
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      save();
    };

    element.addEventListener('scroll', handleScroll, { passive: true });
    element.addEventListener('pointerdown', persistNow, { capture: true, passive: true });
    element.addEventListener('touchstart', persistNow, { capture: true, passive: true });
    return () => {
      element.removeEventListener('scroll', handleScroll);
      element.removeEventListener('pointerdown', persistNow, true);
      element.removeEventListener('touchstart', persistNow, true);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [containerRef, location.pathname, location.search]);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    let timer = 0;
    let cancelled = false;

    const restoreFromPath = () => {
      if (cancelled) return;
      const path = `${window.location.pathname}${window.location.search}`;
      const saved = positionsRef.current[`path:${path}`];
      if (typeof saved !== 'number' || saved <= 0) return;

      let attempts = 0;
      const apply = () => {
        if (cancelled) return;
        const maxScroll = Math.max(0, element.scrollHeight - element.clientHeight);
        if (maxScroll >= saved || attempts >= 30) {
          element.scrollTop = Math.min(saved, maxScroll);
          return;
        }
        attempts += 1;
        timer = window.setTimeout(apply, 100);
      };
      apply();
    };

    const handlePopState = () => {
      window.clearTimeout(timer);
      window.setTimeout(restoreFromPath, 120);
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      cancelled = true;
      window.removeEventListener('popstate', handlePopState);
      window.clearTimeout(timer);
    };
  }, [containerRef]);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    activeKeyRef.current = `key:${location.key}`;
    const keys = routeKeys(location.pathname, location.search, location.key);
    let saved = 0;
    for (const key of keys) {
      if (typeof positionsRef.current[key] === 'number') {
        saved = positionsRef.current[key];
        break;
      }
    }
    const target = navigationType === 'POP' ? saved : 0;
    const token = ++restoreTokenRef.current;
    let attempts = 0;
    let timer = 0;
    let cancelled = false;

    const cancel = () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };

    const apply = () => {
      if (cancelled || token !== restoreTokenRef.current) return;

      if (target <= 0) {
        element.scrollTop = 0;
        return;
      }

      const maxScroll = Math.max(0, element.scrollHeight - element.clientHeight);
      if (maxScroll >= target || attempts >= 40) {
        element.scrollTop = Math.min(target, maxScroll);
        return;
      }

      attempts += 1;
      timer = window.setTimeout(apply, 100);
    };

    element.scrollTop = navigationType === 'POP' ? Math.min(saved, element.scrollTop) : 0;
    const raf = requestAnimationFrame(apply);

    const cancelOnUserScroll = () => cancel();
    element.addEventListener('wheel', cancelOnUserScroll, { passive: true, once: true });
    element.addEventListener('touchstart', cancelOnUserScroll, { passive: true, once: true });

    return () => {
      cancel();
      cancelAnimationFrame(raf);
      element.removeEventListener('wheel', cancelOnUserScroll);
      element.removeEventListener('touchstart', cancelOnUserScroll);
    };
  }, [containerRef, location.key, location.pathname, location.search, navigationType]);
}
