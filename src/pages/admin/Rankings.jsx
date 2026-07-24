import { useEffect, useState, useCallback } from 'react';
import { apiGet } from '../../utils/user.js';
import { Ranking, fmtS, num } from './charts.jsx';

const primeroDeMes = () => {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-01`;
};
const hoyISO = () => new Date().toISOString().slice(0, 10);

export default function Rankings() {
  const [rango, setRango] = useState('todo'); // 'mes' | 'todo'
  const [ciudades, setCiudades] = useState([]);
  const [productos, setProductos] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const cargar = useCallback(async () => {
    setLoading(true);
    setErr('');
    try {
      const q = rango === 'mes' ? `?desde=${primeroDeMes()}&hasta=${hoyISO()}&tope=10` : '?tope=10';
      const [c, p, tops] = await Promise.all([
        apiGet(`/api/reportes/top-ciudades${q}`),
        apiGet(`/api/reportes/top-productos${q}`),
        apiGet('/api/reportes/tops'),
      ]);
      setCiudades(c || []);
      setProductos(p || []);
      setUsuarios(tops?.usuarios_mas_ventas || []);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }, [rango]);

  useEffect(() => { cargar(); }, [cargar]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="section-title">
        <h2 style={{ margin: 0 }}>🏆 Rankings</h2>
        <div className="admin-subnav" role="group">
          <a className={rango === 'mes' ? 'active' : ''} onClick={() => setRango('mes')} style={{ cursor: 'pointer' }}>Este mes</a>
          <a className={rango === 'todo' ? 'active' : ''} onClick={() => setRango('todo')} style={{ cursor: 'pointer' }}>Histórico</a>
        </div>
      </div>

      {err && <div className="notice danger">{err}</div>}
      {loading ? <div className="card">Cargando…</div> : (
        <section className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))' }}>
          <div className="card">
            <div className="section-title"><h3>🏙️ Ciudades con más envíos</h3></div>
            <Ranking items={ciudades.map((x) => ({ left: x.prov, sub: x.dpto, right: `${num(x.pedidos)} env.` }))} />
          </div>
          <div className="card">
            <div className="section-title"><h3>🔥 Productos más vendidos</h3></div>
            <Ranking items={productos.map((x) => ({ left: x.nombre_item, right: `${num(x.cantidad_total)} uds` }))} />
          </div>
          <div className="card">
            <div className="section-title"><h3>👤 Usuarios con más ventas</h3></div>
            <Ranking items={usuarios.map((x) => ({ left: x.usuario_crea, right: fmtS(x.total) }))} />
          </div>
        </section>
      )}
    </div>
  );
}
