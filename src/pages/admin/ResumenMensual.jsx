import { useEffect, useState } from 'react';
import { apiGet } from '../../utils/user.js';
import { BarrasMensuales, fmtS, num } from './charts.jsx';

export default function ResumenMensual() {
  const [data, setData] = useState([]);
  const [metric, setMetric] = useState('ingresos');
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const now = new Date();
  const claveActual = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  useEffect(() => {
    let alive = true;
    apiGet('/api/reportes/mensual?meses=12')
      .then((d) => alive && setData(d || []))
      .catch((e) => alive && setErr(e.message))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="section-title">
        <h2 style={{ margin: 0 }}>📈 Resumen mensual</h2>
        <div className="admin-subnav" role="group">
          <a className={metric === 'ingresos' ? 'active' : ''} onClick={() => setMetric('ingresos')} style={{ cursor: 'pointer' }}>S/</a>
          <a className={metric === 'pedidos' ? 'active' : ''} onClick={() => setMetric('pedidos')} style={{ cursor: 'pointer' }}>Pedidos</a>
        </div>
      </div>

      {err && <div className="notice danger">{err}</div>}

      <section className="card">
        {loading ? <div className="hint">Cargando…</div> : <BarrasMensuales data={data} claveActual={claveActual} metric={metric} altura={260} />}
      </section>

      <section className="card" style={{ overflowX: 'auto' }}>
        <div className="section-title"><h3>Detalle por mes</h3></div>
        <table>
          <thead>
            <tr><th>Mes</th><th style={{ textAlign: 'right' }}>Pedidos</th><th style={{ textAlign: 'right' }}>Entregados</th><th style={{ textAlign: 'right' }}>Ingresos</th></tr>
          </thead>
          <tbody>
            {[...data].reverse().map((d) => (
              <tr key={d.mes} style={d.mes === claveActual ? { fontWeight: 700 } : {}}>
                <td>{d.mes}{d.mes === claveActual && <span className="section-sub"> · actual</span>}</td>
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
