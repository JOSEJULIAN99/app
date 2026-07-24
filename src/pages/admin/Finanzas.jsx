import { useEffect, useState, useCallback } from 'react';
import { API_BASE } from '../../config.js';
import { fetchWithUser } from '../../utils/user.js';
import { fmtS } from './charts.jsx';

const CATEGORIAS = ['PUBLICIDAD', 'INSUMOS', 'ENVIOS', 'SUELDOS', 'OTROS'];
const hoy = () => new Date().toISOString().slice(0, 10);

export default function Finanzas() {
  const [resumen, setResumen] = useState(null);
  const [gastos, setGastos] = useState([]);
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [form, setForm] = useState({ fecha: hoy(), categoria: 'PUBLICIDAD', concepto: '', monto: '' });
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (desde) q.set('desde', desde);
      if (hasta) q.set('hasta', hasta);
      const [r1, r2] = await Promise.all([
        fetchWithUser(`${API_BASE}/api/admin/gastos/resumen?${q.toString()}`),
        fetchWithUser(`${API_BASE}/api/admin/gastos?${q.toString()}`),
      ]);
      const j1 = await r1.json(); const j2 = await r2.json();
      setResumen(j1.data || null);
      setGastos(j2.data || []);
    } catch (e) { setMsg(e.message); } finally { setLoading(false); }
  }, [desde, hasta]);
  useEffect(() => { load(); }, [load]);

  async function registrar() {
    const m = Number(form.monto);
    if (!Number.isFinite(m) || m <= 0) { setMsg('Ingresa un monto válido'); return; }
    const res = await fetchWithUser(`${API_BASE}/api/admin/gastos`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
    });
    if (res.ok) { setForm({ fecha: hoy(), categoria: 'PUBLICIDAD', concepto: '', monto: '' }); setMsg(''); load(); }
    else { const e = await res.json().catch(() => ({})); setMsg(e?.message || 'No se pudo registrar'); }
  }

  async function eliminar(id) {
    if (!confirm('¿Eliminar este gasto?')) return;
    const res = await fetchWithUser(`${API_BASE}/api/admin/gastos/${id}`, { method: 'DELETE' });
    if (res.ok) load();
  }

  const ingresos = Number(resumen?.ingresos || 0);
  const gastosT = Number(resumen?.gastos || 0);
  const utilidad = Number(resumen?.utilidad || 0);
  const roi = gastosT > 0 ? (ingresos / gastosT) : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="section-title">
        <h2 style={{ margin: 0 }}>💵 Finanzas y publicidad</h2>
        <div className="toolbar">
          <label className="section-sub">Desde <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} /></label>
          <label className="section-sub">Hasta <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} /></label>
        </div>
      </div>

      {msg && <div className="notice">{msg}</div>}

      {/* Resumen */}
      <section className="stat-grid">
        <div className="stat accent"><div className="stat-ico">📈</div><div className="stat-label">Ingresos</div><div className="stat-value">{fmtS(ingresos)}</div></div>
        <div className="stat"><div className="stat-ico">📣</div><div className="stat-label">Publicidad</div><div className="stat-value">{fmtS(resumen?.publicidad)}</div></div>
        <div className="stat"><div className="stat-ico">🧾</div><div className="stat-label">Gastos totales</div><div className="stat-value">{fmtS(gastosT)}</div></div>
        <div className="stat"><div className="stat-ico">{utilidad >= 0 ? '✅' : '⚠️'}</div><div className="stat-label">Utilidad</div><div className="stat-value" style={{ color: utilidad >= 0 ? 'var(--success)' : 'var(--danger)' }}>{fmtS(utilidad)}</div></div>
        <div className="stat"><div className="stat-ico">🎯</div><div className="stat-label">Retorno x S/ gastado</div><div className="stat-value">{roi ? `${roi.toFixed(1)}x` : '—'}</div></div>
      </section>

      {/* Registrar gasto */}
      <section className="card">
        <div className="section-title"><h3 style={{ margin: 0 }}>Registrar gasto</h3></div>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))', gap: 10, marginTop: 8 }}>
          <input type="date" value={form.fecha} onChange={(e) => setForm((f) => ({ ...f, fecha: e.target.value }))} />
          <select value={form.categoria} onChange={(e) => setForm((f) => ({ ...f, categoria: e.target.value }))}>
            {CATEGORIAS.map((c) => <option key={c}>{c}</option>)}
          </select>
          <input placeholder="Concepto (ej: Facebook Ads)" value={form.concepto} onChange={(e) => setForm((f) => ({ ...f, concepto: e.target.value }))} />
          <input type="number" min="0" step="0.01" placeholder="Monto S/" value={form.monto} onChange={(e) => setForm((f) => ({ ...f, monto: e.target.value }))} />
          <button className="btn primary" onClick={registrar}>Registrar</button>
        </div>
      </section>

      {/* Lista de gastos */}
      <section className="card" style={{ overflowX: 'auto' }}>
        <div className="section-title"><h3 style={{ margin: 0 }}>Gastos</h3></div>
        {loading ? <div className="hint">Cargando…</div> : (
          <table>
            <thead><tr><th>Fecha</th><th>Categoría</th><th>Concepto</th><th style={{ textAlign: 'right' }}>Monto</th><th></th></tr></thead>
            <tbody>
              {gastos.map((g) => (
                <tr key={g.id}>
                  <td>{g.fecha}</td>
                  <td><span className="badge">{g.categoria}</span></td>
                  <td>{g.concepto || <span className="section-sub">—</span>}</td>
                  <td style={{ textAlign: 'right' }}>{fmtS(g.monto)}</td>
                  <td><button className="btn small danger" onClick={() => eliminar(g.id)}>Eliminar</button></td>
                </tr>
              ))}
              {gastos.length === 0 && <tr><td colSpan={5} className="hint" style={{ textAlign: 'center', padding: 16 }}>Sin gastos registrados.</td></tr>}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
