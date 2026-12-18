// Vite serves HTTPS and proxies /api to the local Spring Boot server.
// Avoid sending the browser directly to HTTP localhost (CORS / origin mismatch).
const configuredBase = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
export const BASE = import.meta.env.DEV && /^http:\/\/(localhost|127\.0\.0\.1):8085\/api$/i.test(configuredBase)
  ? '/api'
  : configuredBase;
