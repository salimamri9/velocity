export const safeParseJSON = <T>(value: string | null, fallback: T): T => {
  if (!value || value === 'undefined' || value === 'null') {
    return fallback;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
};

export const getStoredUser = <T extends object = Record<string, unknown>>(): T =>
  safeParseJSON<T>(localStorage.getItem('user'), {} as T);
