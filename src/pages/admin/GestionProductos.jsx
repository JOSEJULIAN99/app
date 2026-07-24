import { useEffect, useRef, useState, useCallback } from 'react';
import { API_BASE } from '../../config.js';
import { fetchWithUser } from '../../utils/user.js';
import { fmtS } from './charts.jsx';

export default function GestionProductos() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [nuevo, setNuevo] = useState({ nombre: '', precio_base: '', stock: '', categoria: '', favorito: false });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchWithUser(`${API_BASE}/api/admin/productos`);
      const json = await res.json();
      setRows(json.data || []);
    } catch (e) { setMsg(e.message); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function crear() {
    if (!nuevo.nombre.trim()) { setMsg('El nombre es obligatorio'); return; }
    const res = await fetchWithUser(`${API_BASE}/api/admin/productos`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nuevo),
    });
    if (res.ok) { setNuevo({ nombre: '', precio_base: '', stock: '', categoria: '', favorito: false }); setMsg(''); load(); }
    else { const e = await res.json().catch(() => ({})); setMsg(e?.message || 'No se pudo crear'); }
  }

  async function patch(id, campo, valor) {
    const res = await fetchWithUser(`${API_BASE}/api/admin/productos/${id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [campo]: valor }),
    });
    if (res.ok) { const j = await res.json(); setRows((prev) => prev.map((p) => (p.id === id ? j.data : p))); }
  }

  async function eliminar(id) {
    if (!confirm('¿Inactivar este producto?')) return;
    const res = await fetchWithUser(`${API_BASE}/api/admin/productos/${id}`, { method: 'DELETE' });
    if (res.ok) load();
  }

  async function subirImagen(id, file) {
    if (!file) return;
    setMsg('Subiendo imagen…');
    const fd = new FormData();
    fd.append('imagen', file);
    const res = await fetchWithUser(`${API_BASE}/api/admin/productos/${id}/imagen`, { method: 'POST', body: fd });
    if (res.ok) { setMsg(''); load(); } else { const e = await res.json().catch(() => ({})); setMsg(e?.message || 'Error al subir'); }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="section-title"><h2 style={{ margin: 0 }}>📦 Gestión de productos</h2></div>
      {msg && <div className="notice">{msg}</div>}

      {/* Nuevo producto */}
      <section className="card">
        <div className="section-title"><h3 style={{ margin: 0 }}>Nuevo producto</h3></div>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 10, marginTop: 8 }}>
          <input placeholder="Nombre" value={nuevo.nombre} onChange={(e) => setNuevo((f) => ({ ...f, nombre: e.target.value }))} />
          <input type="number" min="0" step="0.01" placeholder="Precio" value={nuevo.precio_base} onChange={(e) => setNuevo((f) => ({ ...f, precio_base: e.target.value }))} />
          <input type="number" min="0" placeholder="Stock" value={nuevo.stock} onChange={(e) => setNuevo((f) => ({ ...f, stock: e.target.value }))} />
          <input placeholder="Categoría" value={nuevo.categoria} onChange={(e) => setNuevo((f) => ({ ...f, categoria: e.target.value }))} />
          <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <input type="checkbox" checked={nuevo.favorito} onChange={(e) => setNuevo((f) => ({ ...f, favorito: e.target.checked }))} /> Favorito
          </label>
          <button className="btn primary" onClick={crear}>Crear</button>
        </div>
      </section>

      {/* Tabla */}
      <section className="card" style={{ overflowX: 'auto' }}>
        {loading ? <div className="hint">Cargando…</div> : (
          <table>
            <thead>
              <tr><th>Imagen</th><th>Nombre</th><th style={{ textAlign: 'right' }}>Precio</th><th style={{ textAlign: 'right' }}>Stock</th><th>Categoría</th><th>Fav.</th><th>Activo</th><th></th></tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <FilaProducto key={p.id} p={p} onPatch={patch} onImagen={subirImagen} onEliminar={eliminar} />
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

function FilaProducto({ p, onPatch, onImagen, onEliminar }) {
  const fileRef = useRef(null);
  const [stockBajo] = useState(p.stock <= 5);
  return (
    <tr style={p.activo ? {} : { opacity: 0.5 }}>
      <td>
        <div className="catalog-thumb" onClick={() => fileRef.current?.click()} title="Subir imagen"
          style={{ cursor: 'pointer', width: 46, height: 46, borderRadius: 8, overflow: 'hidden', background: 'rgba(var(--fg-rgb),.06)', display: 'grid', placeItems: 'center' }}>
          {p.imagen_url ? <img src={p.imagen_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span className="section-sub">＋</span>}
        </div>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onImagen(p.id, e.target.files?.[0])} />
      </td>
      <td><input defaultValue={p.nombre} onBlur={(e) => e.target.value !== p.nombre && onPatch(p.id, 'nombre', e.target.value)} style={{ minWidth: 140 }} /></td>
      <td><input type="number" min="0" step="0.01" defaultValue={p.precio_base} onBlur={(e) => Number(e.target.value) !== Number(p.precio_base) && onPatch(p.id, 'precio_base', e.target.value)} style={{ width: 90, textAlign: 'right' }} /></td>
      <td>
        <input type="number" min="0" defaultValue={p.stock} onBlur={(e) => Number(e.target.value) !== Number(p.stock) && onPatch(p.id, 'stock', e.target.value)} style={{ width: 70, textAlign: 'right' }} />
        {stockBajo && <div className="badge can" style={{ marginTop: 2 }}>bajo</div>}
      </td>
      <td><input defaultValue={p.categoria || ''} onBlur={(e) => e.target.value !== (p.categoria || '') && onPatch(p.id, 'categoria', e.target.value)} style={{ width: 110 }} /></td>
      <td style={{ textAlign: 'center' }}><input type="checkbox" checked={!!p.favorito} onChange={(e) => onPatch(p.id, 'favorito', e.target.checked)} /></td>
      <td style={{ textAlign: 'center' }}><input type="checkbox" checked={!!p.activo} onChange={(e) => onPatch(p.id, 'activo', e.target.checked)} /></td>
      <td><button className="btn small danger" onClick={() => onEliminar(p.id)}>Inactivar</button></td>
    </tr>
  );
}
