import { useEffect, useMemo, useState, useCallback } from 'react';
import { API_BASE } from '../../config.js';
import { fetchWithUser } from '../../utils/user.js';
import { fmtS } from './charts.jsx';

const ESTADOS = ['(Todos)', 'REGISTRADO', 'EMBALADO', 'ENTREGADO', 'CANCELADO', 'ELIMINADO'];
function badgeEstado(e) {
  const s = String(e || '').toUpperCase();
  if (s === 'REGISTRADO') return 'reg';
  if (s === 'EMBALADO') return 'emb';
  if (s === 'ENTREGADO') return 'ent';
  if (s === 'CANCELADO') return 'can';
  return 'eli';
}
const soloFecha = (s) => (s ? new Date(s).toISOString().slice(0, 10) : '—');
const hora = (s) => { try { return new Date(s).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };

export default function PedidosDia() {
  const [rows, setRows] = useState([]);
  const [estado, setEstado] = useState('(Todos)');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [abierto, setAbierto] = useState(null); // pedido_id expandido
  const [detalle, setDetalle] = useState({});   // cache id -> data

  const load = useCallback(async () => {
    setLoading(true); setErr('');
    try {
      const qs = new URLSearchParams({ limit: '200' });
      if (estado !== '(Todos)') qs.set('estado', estado);
      if (desde) qs.set('fecha_from', desde);
      if (hasta) qs.set('fecha_to', hasta);
      const res = await fetchWithUser(`${API_BASE}/api/reportes/todo?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || 'Error');
      setRows(json.data || []);
    } catch (e) { setErr(e.message); } finally { setLoading(false); }
  }, [estado, desde, hasta]);

  useEffect(() => { load(); }, [load]);

  // Agrupar por día
  const porDia = useMemo(() => {
    const map = new Map();
    for (const r of rows) {
      const d = soloFecha(r.creado_en);
      if (!map.has(d)) map.set(d, []);
      map.get(d).push(r);
    }
    return Array.from(map.entries()); // [ [fecha, pedidos[]], ... ] (ya viene ordenado desc)
  }, [rows]);

  async function toggle(id) {
    if (abierto === id) { setAbierto(null); return; }
    setAbierto(id);
    if (!detalle[id]) {
      try {
        const res = await fetchWithUser(`${API_BASE}/api/pedidos/${id}`);
        const json = await res.json();
        if (res.ok) setDetalle((prev) => ({ ...prev, [id]: json.data }));
      } catch { /* noop */ }
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="section-title">
        <h2 style={{ margin: 0 }}>📆 Pedidos por día</h2>
        <span className="section-sub">solo lectura</span>
      </div>

      <section className="card">
        <div className="toolbar">
          <select value={estado} onChange={(e) => setEstado(e.target.value)}>{ESTADOS.map((s) => <option key={s}>{s}</option>)}</select>
          <label className="section-sub">Desde <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} /></label>
          <label className="section-sub">Hasta <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} /></label>
        </div>
      </section>

      {err && <div className="notice danger">{err}</div>}
      {loading ? <div className="card">Cargando…</div> : porDia.length === 0 ? (
        <div className="card hint">Sin pedidos para el filtro.</div>
      ) : porDia.map(([dia, peds]) => {
        const totalDia = peds.reduce((a, p) => a + Number(p.total || 0), 0);
        return (
          <section className="card" key={dia}>
            <div className="section-title">
              <h3 style={{ margin: 0 }}>{dia}</h3>
              <span className="section-sub">{peds.length} pedidos · {fmtS(totalDia)}</span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr><th>Hora</th><th>#</th><th>Cliente</th><th>Destino</th><th>Estado</th><th style={{ textAlign: 'right' }}>Total</th><th style={{ textAlign: 'right' }}>Pend.</th><th></th></tr>
                </thead>
                <tbody>
                  {peds.map((p) => (
                    <FilaPedido key={p.id} p={p} abierto={abierto === p.id} detalle={detalle[p.id]} onToggle={() => toggle(p.id)} />
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </div>
  );
}

function FilaPedido({ p, abierto, detalle, onToggle }) {
  return (
    <>
      <tr>
        <td>{hora(p.creado_en)}</td>
        <td>#{p.id}</td>
        <td>
          <div><strong>{p.clientes?.nombre_completo || '—'}</strong></div>
          <div className="section-sub">{p.clientes?.telefono || ''}</div>
        </td>
        <td>
          <div>{p.agencia_tipo}</div>
          <div className="section-sub">{[p.dpto, p.prov, p.dist].filter(Boolean).join(' / ')}</div>
        </td>
        <td><span className={`badge ${badgeEstado(p.estado)}`}>{p.estado}</span></td>
        <td style={{ textAlign: 'right' }}>{fmtS(p.total)}</td>
        <td style={{ textAlign: 'right' }}>{fmtS(p.pendiente)}</td>
        <td><button className="btn small" type="button" onClick={onToggle}>{abierto ? 'Ocultar' : 'Detalle'}</button></td>
      </tr>
      {abierto && (
        <tr>
          <td colSpan={8} style={{ background: 'rgba(var(--fg-rgb),.03)' }}>
            {!detalle ? <div className="hint" style={{ padding: 8 }}>Cargando detalle…</div> : (
              <div style={{ padding: '6px 4px' }}>
                <strong>Ítems</strong>
                <table style={{ marginTop: 4 }}>
                  <thead><tr><th>Producto</th><th style={{ textAlign: 'right' }}>Cant.</th><th style={{ textAlign: 'right' }}>P. Unit</th><th style={{ textAlign: 'right' }}>Importe</th></tr></thead>
                  <tbody>
                    {(detalle.detalles || []).filter((d) => d.valido !== false).map((d) => (
                      <tr key={d.id}>
                        <td>{d.nombre_item}</td>
                        <td style={{ textAlign: 'right' }}>{d.cantidad}</td>
                        <td style={{ textAlign: 'right' }}>{fmtS(d.precio_unitario)}</td>
                        <td style={{ textAlign: 'right' }}>{fmtS(d.cantidad * d.precio_unitario)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {(detalle.pagos || []).length > 0 && (
                  <div style={{ marginTop: 8 }}>
                    <strong>Pagos</strong>
                    <ul className="section-sub" style={{ margin: '4px 0 0', paddingLeft: 18 }}>
                      {detalle.pagos.map((pg) => (
                        <li key={pg.id}>{pg.tipo} · {fmtS(pg.monto)}{pg.nota ? ` · ${pg.nota}` : ''} — {new Date(pg.creado_en).toLocaleString('es-PE')}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {(detalle.registros || []).length > 0 && (
                  <div style={{ marginTop: 8 }}>
                    <strong>Historial</strong>
                    <ul className="section-sub" style={{ margin: '4px 0 0', paddingLeft: 18 }}>
                      {detalle.registros.map((r) => (
                        <li key={r.id}>{r.registro}{r.mensaje ? ` · ${r.mensaje}` : ''} — {new Date(r.creado_en).toLocaleString('es-PE')}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </td>
        </tr>
      )}
    </>
  );
}
