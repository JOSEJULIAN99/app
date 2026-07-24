import { useEffect, useMemo, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { API_BASE } from '../../config.js';
import { fetchWithUser } from '../../utils/user.js';
import { VentasPorDia } from './charts.jsx';

const MESES = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
const fmtS = (n) => 'S/ ' + Number(n || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const num = (n) => Number(n || 0).toLocaleString('es-PE');

async function getJson(url) {
  const res = await fetchWithUser(url);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.message || 'Error de red');
  return json.data;
}

export default function AdminDashboard() {
  const now = new Date();
  const anio = now.getFullYear();
  const mes = now.getMonth() + 1;
  const claveMesActual = `${anio}-${String(mes).padStart(2, '0')}`;

  const [kpis, setKpis] = useState(null);
  const [tops, setTops] = useState(null);
  const [mensual, setMensual] = useState([]);
  const [serie, setSerie] = useState([]);
  const [ciudades, setCiudades] = useState([]);
  const [productos, setProductos] = useState([]);
  const [meta, setMeta] = useState({ meta_ingresos: 0, meta_pedidos: 0 });
  const [metaEdit, setMetaEdit] = useState({ meta_ingresos: '', meta_pedidos: '' });
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [savingMeta, setSavingMeta] = useState(false);

  const cargar = useCallback(async () => {
    setLoading(true);
    setErr('');
    try {
      const [k, t, m, s, c, p, me] = await Promise.all([
        getJson(`${API_BASE}/api/reportes/kpis`),
        getJson(`${API_BASE}/api/reportes/tops`),
        getJson(`${API_BASE}/api/reportes/mensual?meses=12`),
        getJson(`${API_BASE}/api/reportes/serie-dia?dias=112`),
        getJson(`${API_BASE}/api/reportes/top-ciudades?tope=6`),
        getJson(`${API_BASE}/api/reportes/top-productos?tope=6`),
        getJson(`${API_BASE}/api/admin/metas?anio=${anio}&mes=${mes}`),
      ]);
      setKpis(k); setTops(t); setMensual(m || []); setSerie(s || []);
      setCiudades(c || []); setProductos(p || []);
      setMeta(me || { meta_ingresos: 0, meta_pedidos: 0 });
      setMetaEdit({ meta_ingresos: me?.meta_ingresos || '', meta_pedidos: me?.meta_pedidos || '' });
    } catch (e) {
      setErr(e.message || 'No se pudieron cargar los datos');
    } finally {
      setLoading(false);
    }
  }, [anio, mes]);

  useEffect(() => { cargar(); }, [cargar]);

  async function guardarMeta() {
    setSavingMeta(true);
    try {
      const res = await fetchWithUser(`${API_BASE}/api/admin/metas`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          anio, mes,
          meta_ingresos: Number(metaEdit.meta_ingresos) || 0,
          meta_pedidos: Number(metaEdit.meta_pedidos) || 0,
        }),
      });
      const json = await res.json();
      if (res.ok) setMeta(json.data);
    } finally {
      setSavingMeta(false);
    }
  }

  // Mes actual vs anterior
  const mesActual = useMemo(() => mensual.find((x) => x.mes === claveMesActual), [mensual, claveMesActual]);
  const mesAnterior = useMemo(() => {
    const idx = mensual.findIndex((x) => x.mes === claveMesActual);
    return idx > 0 ? mensual[idx - 1] : null;
  }, [mensual, claveMesActual]);

  const ingresosMes = Number(mesActual?.ingresos || 0);
  const pedidosMes = Number(mesActual?.pedidos || 0);
  const deltaIngresos = mesAnterior?.ingresos
    ? ((ingresosMes - mesAnterior.ingresos) / mesAnterior.ingresos) * 100
    : null;

  const pctMetaIng = meta.meta_ingresos > 0 ? Math.min(100, (ingresosMes / meta.meta_ingresos) * 100) : 0;
  const pctMetaPed = meta.meta_pedidos > 0 ? Math.min(100, (pedidosMes / meta.meta_pedidos) * 100) : 0;

  if (loading) return <div className="card">Cargando analítica…</div>;
  if (err) return <div className="card notice danger">{err}</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* KPIs */}
      <section className="stat-grid">
        <Stat accent ico="💰" label="Ingresado total" value={fmtS(kpis?.dinero_ingresado)} />
        <Stat ico="📦" label="Pedidos totales" value={num(sumEstados(kpis))} />
        <Stat ico="✅" label="Entregados" value={num(kpis?.pedidos_entregados)} />
        <Stat ico="🕓" label="En proceso" value={num((kpis?.counts_by_estado?.REGISTRADO || 0) + (kpis?.counts_by_estado?.EMBALADO || 0))} />
        <Stat ico="✖️" label="Cancelados" value={num(kpis?.pedidos_cancelados)} />
      </section>

      {/* Meta del mes + comparación */}
      <section className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))' }}>
        <div className="card">
          <div className="section-title">
            <h3>🎯 Meta de {MESES[mes - 1]} {anio}</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 8 }}>
            <Goal label="Ingresos" actual={ingresosMes} meta={meta.meta_ingresos} pct={pctMetaIng} fmt={fmtS} />
            <Goal label="Pedidos" actual={pedidosMes} meta={meta.meta_pedidos} pct={pctMetaPed} fmt={num} />
            <div className="toolbar" style={{ marginTop: 4 }}>
              <input className="grow" type="number" min="0" placeholder="Meta ingresos (S/)"
                value={metaEdit.meta_ingresos}
                onChange={(e) => setMetaEdit((f) => ({ ...f, meta_ingresos: e.target.value }))} />
              <input className="grow" type="number" min="0" placeholder="Meta pedidos"
                value={metaEdit.meta_pedidos}
                onChange={(e) => setMetaEdit((f) => ({ ...f, meta_pedidos: e.target.value }))} />
              <button className="btn primary" onClick={guardarMeta} disabled={savingMeta}>
                {savingMeta ? 'Guardando…' : 'Guardar meta'}
              </button>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="section-title">
            <Link to="/admin/mensual" style={{ textDecoration: 'none', color: 'inherit' }}><h3 style={{ margin: 0 }}>📈 Ingresos por mes</h3></Link>
            {deltaIngresos != null && (
              <span className={`stat-delta ${deltaIngresos >= 0 ? 'up' : 'down'}`}>
                {deltaIngresos >= 0 ? '▲' : '▼'} {Math.abs(deltaIngresos).toFixed(1)}% vs mes anterior
              </span>
            )}
          </div>
          <BarsMensual data={mensual} claveActual={claveMesActual} />
        </div>
      </section>

      {/* Ventas por día (barras + tendencia) */}
      <section className="card">
        <div className="section-title">
          <h3>📅 Ventas por día (últimos 30 días)</h3>
          <Link className="section-sub" to="/admin/ventas-diarias" style={{ textDecoration: 'none' }}>Ver detalle →</Link>
        </div>
        <VentasPorDia serie={serie} dias={30} metric="ingresos" altura={200} />
      </section>

      {/* Mapa de calor (otra forma de verlo) */}
      <section className="card">
        <div className="section-title">
          <h3>🗓️ Mapa de actividad (16 semanas)</h3>
          <span className="section-sub">intensidad de pedidos por día</span>
        </div>
        <Heatmap serie={serie} />
      </section>

      {/* Tops */}
      <div className="section-title">
        <h3 style={{ margin: 0 }}>🏆 Rankings</h3>
        <Link className="section-sub" to="/admin/rankings" style={{ textDecoration: 'none' }}>Ver todos →</Link>
      </div>
      <section className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))' }}>
        <TopCard title="🏙️ Ciudades con más envíos"
          items={ciudades.map((x) => ({ left: `${x.prov}`, sub: x.dpto, right: `${num(x.pedidos)} env.` }))} />
        <TopCard title="🔥 Productos más vendidos"
          items={productos.map((x) => ({ left: x.nombre_item, right: `${num(x.cantidad_total)} uds` }))} />
        <TopCard title="👤 Usuarios con más ventas"
          items={(tops?.usuarios_mas_ventas || []).map((x) => ({ left: x.usuario_crea, right: fmtS(x.total) }))} />
      </section>
    </div>
  );
}

function sumEstados(kpis) {
  const c = kpis?.counts_by_estado || {};
  return (c.REGISTRADO || 0) + (c.EMBALADO || 0) + (c.ENTREGADO || 0) + (c.CANCELADO || 0);
}

function Stat({ ico, label, value, accent }) {
  return (
    <div className={`stat ${accent ? 'accent' : ''}`}>
      <div className="stat-ico">{ico}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
    </div>
  );
}

function Goal({ label, actual, meta, pct, fmt }) {
  const done = meta > 0 && actual >= meta;
  return (
    <div className="goal">
      <div className="goal-head">
        <strong>{label}</strong>
        <span>{fmt(actual)} {meta > 0 ? `/ ${fmt(meta)}` : ''}</span>
      </div>
      <div className="goal-bar">
        <div className={`goal-fill ${done ? 'done' : ''}`} style={{ width: `${meta > 0 ? pct : 0}%` }} />
      </div>
      {meta > 0 && <div className="section-sub">{pct.toFixed(0)}% de la meta {done ? '· ¡cumplida! 🎉' : ''}</div>}
      {meta <= 0 && <div className="section-sub">Sin meta definida</div>}
    </div>
  );
}

function BarsMensual({ data, claveActual }) {
  const max = Math.max(1, ...data.map((d) => Number(d.ingresos || 0)));
  if (!data.length) return <div className="hint">Sin datos.</div>;
  return (
    <div className="bars">
      {data.map((d) => {
        const [y, m] = d.mes.split('-');
        const h = (Number(d.ingresos || 0) / max) * 100;
        return (
          <div key={d.mes} className={`bar-col ${d.mes === claveActual ? 'current' : ''}`}>
            <div className="bar-track">
              <div className="bar-fill" style={{ height: `${h}%` }} title={fmtS(d.ingresos)} />
            </div>
            <div className="bar-label">{MESES[Number(m) - 1]}</div>
          </div>
        );
      })}
    </div>
  );
}

function Heatmap({ serie }) {
  const mapa = new Map((serie || []).map((d) => [d.dia, Number(d.pedidos || 0)]));
  const max = Math.max(1, ...Array.from(mapa.values()));

  // Alinear el inicio al lunes, cubrir 16 semanas.
  const hoy = new Date();
  const inicio = new Date(hoy);
  inicio.setDate(inicio.getDate() - 111);
  const dow = (inicio.getDay() + 6) % 7; // 0 = lunes
  inicio.setDate(inicio.getDate() - dow);

  const cells = [];
  const cur = new Date(inicio);
  while (cur <= hoy) {
    const key = cur.toISOString().slice(0, 10);
    const val = mapa.get(key) || 0;
    const lvl = val === 0 ? 0 : Math.min(4, Math.ceil((val / max) * 4));
    cells.push({ key, val, lvl });
    cur.setDate(cur.getDate() + 1);
  }

  return (
    <>
      <div className="heatmap">
        {cells.map((c) => (
          <div key={c.key} className={`heat-cell ${c.lvl ? 'l' + c.lvl : ''}`} title={`${c.key}: ${c.val} pedidos`} />
        ))}
      </div>
      <div className="heat-legend">
        <span>menos</span>
        <span className="heat-cell" /><span className="heat-cell l1" /><span className="heat-cell l2" />
        <span className="heat-cell l3" /><span className="heat-cell l4" />
        <span>más</span>
      </div>
    </>
  );
}

function TopCard({ title, items }) {
  return (
    <div className="card">
      <div className="section-title"><h3>{title}</h3></div>
      {(!items || items.length === 0) ? <div className="hint">Sin datos</div> : (
        <ul className="toplist">
          {items.map((it, i) => (
            <li key={i}>
              <span className={`rank ${i === 0 ? 'top' : ''}`}>{i + 1}</span>
              <span className="grow">
                {it.left}
                {it.sub && <span className="section-sub"> · {it.sub}</span>}
              </span>
              <span className="val">{it.right}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
