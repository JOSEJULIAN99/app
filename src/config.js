// Base del API.
// - En desarrollo (npm run dev) apunta al backend local.
// - En el build de producción usa tu backend de Render (fijo, no necesitas
//   configurar nada en Netlify).
// - Opcional: si defines VITE_API_BASE, ese valor manda sobre todo lo demás.
export const API_BASE =
  import.meta.env.VITE_API_BASE ||
  (import.meta.env.DEV
    ? 'http://localhost:4000'
    : 'https://backend-wombo.onrender.com');
