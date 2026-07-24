import { useEffect, useMemo, useState } from 'react';
import { apiGet } from '../../utils/user.js';
import { VentasPorDia, serieContinua, fmtS, num } from './charts.jsx';

export default function VentasDiarias() {
  const [dias, setDias] = useState(30);
  const [metric, setMetric] = useState('ingresos');
  const [serie, setSerie] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true);
    apiGet(`/api/reportes/serie-dia?dias=${dias}`)
      .then((d) => alive && setSerie(d || []))
      .catch((e) => alive && setErr(e.message))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [dias]);

  const datos = useMemo(() => serieContinua(serie, dias), [serie, dias]);
  const totalIng = datos.reduce((a, d) => a + d.ingresos, 0);
  const totalPed = datos.reduce((a, d) => a + d.pedidos, 0);
  const prom = datos.length ? totalIng / datos.length : 0;
  const mejor = datos.reduce((m, d) => (d.ingresos > (m?.ingresos || 0) ? d : m), null);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="section-title">
        <h2 style={{ margin: 0 }}>📅 Ventas por día</h2>
        <div className="toolbar">
          <div className="admin-subnav" role="group">
            {[30, 60, 90].map((d) => (
              <a key={d} className={dias === d ? 'active' : ''} onClick={() => setDias(d)} style={{ cursor: 'pointer' }}>{d}d</a>
            ))}
          </div>
          <div className="admin-subnav" role="group">
            <a className={metric === 'ingresos' ? 'active' : ''} onClick={() => setMetric('ingresos')} style={{ cursor: 'pointer' }}>S/</a>
            <a className={metric === 'pedidos' ? 'active' : ''} onClick={() => setMetric('pedidos')} style={{ cursor: 'pointer' }}>Pedidos</a>
          </div>
        </div>
      </div>

      {err && <div className="notice danger">{err}</div>}

      <section className="stat-grid">
        <Stat ico="💰" label={`Ingresos ${dias}d`} value={fmtS(totalIng)} accent />
        <Stat ico="📦" label="Pedidos" value={num(totalPed)} />
        <Stat ico="📈" label="Promedio/día" value={fmtS(prom)} />
        <Stat ico="🏆" label="Mejor día" value={mejor ? fmtS(mejor.ingresos) : '—'} sub={mejor?.key} />
      </section>

      <section className="card">
        {loading ? <div className="hint">Cargando…</div> : <VentasPorDia serie={serie} dias={dias} metric={metric} altura={260} />}
      </section>

      <section className="card" style={{ overflowX: 'auto' }}>
        <div className="section-title"><h3>Detalle diario</h3></div>
        <table>
          <thead>
            <tr><th>Fecha</th><th style={{ textAlign: 'right' }}>Pedidos</th><th style={{ textAlign: 'right' }}>Entregados</th><th style={{ textAlign: 'right' }}>Ingresos</th></tr>
          </thead>
          <tbody>
            {[...datos].reverse().map((d) => (
              <tr key={d.key}>
                <td>{d.key}{d.finde && <span className="section-sub"> · fin de semana</span>}</td>
                <td style={{ textAlign: 'right' }}>{num(d.pedidos)}</td>
                <td style={{ textAlign: 'right' }}>{num(d.entregados)}</td>
                <td style={{ textAlign: 'right' }}>{fmtS(d.ingresos)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function Stat({ ico, label, value, sub, accent }) {
  return (
    <div className={`stat ${accent ? 'accent' : ''}`}>
      <div className="stat-ico">{ico}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="section-sub">{sub}</div>}
    </div>
  );
}
