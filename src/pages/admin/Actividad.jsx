import { useEffect, useState, useCallback } from 'react';
import { API_BASE } from '../../config.js';
import { fetchWithUser } from '../../utils/user.js';

const TIPOS = ['(Todos)', 'REGISTRADO', 'MODIFICACION', 'EMBALADO', 'ENTREGADO', 'CANCELACION', 'ELIMINACION', 'REGRESO A EMBALAR'];

function badgeClase(t) {
  const s = String(t || '').toUpperCase();
  if (s === 'REGISTRADO') return 'reg';
  if (s === 'EMBALADO') return 'emb';
  if (s === 'ENTREGADO') return 'ent';
  if (s.startsWith('CANCEL')) return 'can';
  if (s.startsWith('ELIMIN')) return 'eli';
  return '';
}
const fecha = (s) => { try { return new Date(s).toLocaleString('es-PE'); } catch { return s; } };

export default function Actividad() {
  const [rows, setRows] = useState([]);
  const [tipo, setTipo] = useState('(Todos)');
  const [usuario, setUsuario] = useState('');
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setErr('');
    try {
      const qs = new URLSearchParams({ limit: '200' });
      if (tipo !== '(Todos)') qs.set('tipo', tipo);
      if (usuario.trim()) qs.set('usuario', usuario.trim());
      const res = await fetchWithUser(`${API_BASE}/api/admin/registros?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || 'Error');
      setRows(json.data || []);
    } catch (e) { setErr(e.message); } finally { setLoading(false); }
  }, [tipo, usuario]);

  useEffect(() => { load(); }, [load]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="section-title"><h2 style={{ margin: 0 }}>🕓 Historial de actividad</h2></div>
      <section className="card">
        <div className="toolbar">
          <select value={tipo} onChange={(e) => setTipo(e.target.value)} style={{ maxWidth: 220 }}>
            {TIPOS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <input className="grow" placeholder="Filtrar por usuario…" value={usuario} onChange={(e) => setUsuario(e.target.value)} />
        </div>
      </section>

      {err && <div className="notice danger">{err}</div>}

      <section className="card" style={{ overflowX: 'auto' }}>
        {loading ? <div className="hint">Cargando…</div> : (
          <table>
            <thead>
              <tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Pedido</th><th>Detalle / motivo</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{fecha(r.creado_en)}</td>
                  <td><strong>{r.usuario}</strong></td>
                  <td><span className={`badge ${badgeClase(r.tipo)}`}>{r.tipo}</span></td>
                  <td>#{r.pedido_id}</td>
                  <td>{r.mensaje || <span className="section-sub">—</span>}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', padding: 16 }} className="hint">Sin actividad para el filtro.</td></tr>}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
