// Gráficos SVG reutilizables (sin librerías externas, theme-aware por CSS vars).
import { useMemo, useState } from 'react';

export const fmtS = (n) => 'S/ ' + Number(n || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const num = (n) => Number(n || 0).toLocaleString('es-PE');
const DOW = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

// Convierte la serie (con huecos) en un arreglo continuo de N días.
export function serieContinua(serie, dias) {
  const map = new Map((serie || []).map((d) => [d.dia, d]));
  const hoy = new Date();
  const out = [];
  for (let i = dias - 1; i >= 0; i--) {
    const d = new Date(hoy);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const rec = map.get(key) || {};
    out.push({
      key,
      date: d,
      ingresos: Number(rec.ingresos || 0),
      pedidos: Number(rec.pedidos || 0),
      entregados: Number(rec.entregados || 0),
      finde: d.getDay() === 0 || d.getDay() === 6,
    });
  }
  return out;
}

/**
 * Ventas por día: barras (métrica ingresos|pedidos) + línea de tendencia (media móvil 7d).
 * Interactivo: al pasar el mouse resalta el día.
 */
export function VentasPorDia({ serie, dias = 30, metric = 'ingresos', altura = 220 }) {
  const [hover, setHover] = useState(null);
  const datos = useMemo(() => serieContinua(serie, dias), [serie, dias]);

  const valores = datos.map((d) => (metric === 'ingresos' ? d.ingresos : d.pedidos));
  const max = Math.max(1, ...valores);
  const fmt = metric === 'ingresos' ? fmtS : num;

  // media móvil de 7 días
  const media = valores.map((_, i) => {
    const ini = Math.max(0, i - 6);
    const trozo = valores.slice(ini, i + 1);
    return trozo.reduce((a, b) => a + b, 0) / trozo.length;
  });

  const W = 760, H = altura, padX = 8, padY = 18, base = H - padY;
  const bw = (W - padX * 2) / datos.length;
  const y = (v) => padY + (1 - v / max) * (base - padY);
  const linea = media.map((v, i) => `${padX + i * bw + bw / 2},${y(v)}`).join(' ');

  const sel = hover != null ? datos[hover] : null;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', minHeight: 22, marginBottom: 4 }}>
        <span className="section-sub">
          {sel ? `${DOW[sel.date.getDay()]} ${sel.key} · ${fmt(metric === 'ingresos' ? sel.ingresos : sel.pedidos)}${metric === 'ingresos' ? ` · ${num(sel.pedidos)} ped.` : ''}` : `Últimos ${dias} días`}
        </span>
        <span className="section-sub">máx {fmt(max)}</span>
      </div>
      <div style={{ width: '100%', overflow: 'hidden' }}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={altura} preserveAspectRatio="none" role="img"
          onMouseLeave={() => setHover(null)}>
          {/* línea base */}
          <line x1={padX} y1={base} x2={W - padX} y2={base} stroke="var(--border)" strokeWidth="1" />
          {/* barras */}
          {datos.map((d, i) => {
            const v = metric === 'ingresos' ? d.ingresos : d.pedidos;
            const h = v > 0 ? Math.max(2, (v / max) * (base - padY)) : 0;
            const activo = hover === i;
            return (
              <rect key={d.key} x={padX + i * bw + bw * 0.14} y={base - h}
                width={bw * 0.72} height={h} rx="2"
                fill={activo ? 'var(--accent)' : (d.finde ? 'rgba(var(--primary-rgb),.45)' : 'rgba(var(--primary-rgb),.85)')}
                onMouseEnter={() => setHover(i)}>
                <title>{`${d.key}: ${fmt(v)}`}</title>
              </rect>
            );
          })}
          {/* tendencia */}
          <polyline points={linea} fill="none" stroke="var(--accent)" strokeWidth="2" opacity="0.9" />
        </svg>
      </div>
    </div>
  );
}

// Barras de comparación mensual (SVG), resalta el mes actual.
export function BarrasMensuales({ data, claveActual, metric = 'ingresos', altura = 220 }) {
  const [hover, setHover] = useState(null);
  const fmt = metric === 'ingresos' ? fmtS : num;
  const valores = (data || []).map((d) => Number(d[metric] || 0));
  const max = Math.max(1, ...valores);
  const W = 760, H = altura, padX = 10, padY = 24, base = H - padY;
  const step = (W - padX * 2) / Math.max(1, data.length);
  const [Y, M] = (hover != null ? data[hover].mes : '').split('-');

  return (
    <div>
      <div style={{ minHeight: 22, marginBottom: 4 }} className="section-sub">
        {hover != null ? `${M}/${Y} · ${fmt(valores[hover])}` : 'Comparación de meses'}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={altura} preserveAspectRatio="none"
        onMouseLeave={() => setHover(null)}>
        <line x1={padX} y1={base} x2={W - padX} y2={base} stroke="var(--border)" />
        {(data || []).map((d, i) => {
          const v = Number(d[metric] || 0);
          const h = v > 0 ? Math.max(2, (v / max) * (base - padY)) : 0;
          const actual = d.mes === claveActual;
          const activo = hover === i;
          const x = padX + i * step + step * 0.2;
          return (
            <g key={d.mes} onMouseEnter={() => setHover(i)}>
              <rect x={x} y={base - h} width={step * 0.6} height={h} rx="4"
                fill={activo ? 'var(--accent)' : 'rgba(var(--primary-rgb),.85)'}
                stroke={actual ? 'var(--accent)' : 'none'} strokeWidth={actual ? 2 : 0}>
                <title>{`${d.mes}: ${fmt(v)}`}</title>
              </rect>
              <text x={x + step * 0.3} y={H - 6} textAnchor="middle" fontSize="11" fill="var(--fg)" opacity="0.6">
                {d.mes.slice(5)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// Lista tipo ranking.
export function Ranking({ items }) {
  if (!items || items.length === 0) return <div className="hint">Sin datos</div>;
  return (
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
  );
}
