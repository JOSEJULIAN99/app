// Base del API.
// - En desarrollo usa el backend local por defecto.
// - En producción define VITE_API_BASE (p. ej. en Netlify) con la URL de Render.
export const API_BASE =
  import.meta.env.VITE_API_BASE || 'http://localhost:4000';
