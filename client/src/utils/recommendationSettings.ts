import { getClientTimeZone } from './recommendations';

const EXCLUDE_EXPLICIT_KEY = 'recommendations.excludeExplicit';

export function getExcludeExplicit(): boolean {
  try {
    return localStorage.getItem(EXCLUDE_EXPLICIT_KEY) === '1';
  } catch {
    return false;
  }
}

export function setExcludeExplicit(value: boolean): void {
  try {
    localStorage.setItem(EXCLUDE_EXPLICIT_KEY, value ? '1' : '0');
  } catch {
  }
}

export function getRecommendationRequestParams(): { tz?: string; explicit: 0 | 1 } {
  return {
    tz: getClientTimeZone(),
    explicit: getExcludeExplicit() ? 0 : 1,
  };
}
