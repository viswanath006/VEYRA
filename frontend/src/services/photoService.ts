const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

// API_BASE_URL ends with /api/v1 while proxyUrl begins with /api/v1/discovery/photos
const API_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, '');

export const photoService = {
  resolvePhotoUrl(proxyUrl?: string | null): string | null {
    if (!proxyUrl) return null;
    if (proxyUrl.startsWith('http://') || proxyUrl.startsWith('https://')) {
      return proxyUrl;
    }
    return `${API_ORIGIN}${proxyUrl}`;
  },
};
