import { useEffect, useMemo, useState } from "react";
import { API_BASE } from "../../../../../config.js";
import { fetchWithUser } from "../../../../../utils/user.js";
import {
  parseTermQty,
  getNombre,
  getCategoria,
  getPrecioBase,
} from "../lib/formUtils.js";

export default function PedidoItems({
  items,
  setItems,
  setItemAt,
  removeItem,
  addManual,
  subTotal,
  descTipo,
  setDescTipo,
  descValor,
  setDescValor,
  descAplicado,
  total,
  fmtS,
}) {
  const [catalogo, setCatalogo] = useState([]);
  const [search, setSearch] = useState("");
  const [favoritosOnly, setFavoritosOnly] = useState(false);

  // ======== Cargar catálogo ========
  useEffect(() => {
    (async () => {
      try {
        const url = `${API_BASE}/api/productos?activos=true&favoritos=${favoritosOnly}`;
        const res = await fetchWithUser(url);
        const data = await res.json();
        const arr = Array.isArray(data) ? data : Array.isArray(data.data) ? data.data : [];
        setCatalogo(arr);
      } catch {
        setCatalogo([]);
      }
    })();
  }, [favoritosOnly]);

  // ======== Sugerencias (cálculo puro, sin efectos) ========
  const { term, qty } = parseTermQty(search);
  const filtered = useMemo(() => {
    if (!term) return [];
    const t = term.toLowerCase();
    return catalogo.filter((p) => getNombre(p).toLowerCase().includes(t)).slice(0, 6);
  }, [term, catalogo]);

  // ======== Validación (puro, para mostrar aviso) ========
  const primerError = useMemo(() => {
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!String(it.nombre || "").trim()) return `Ítem #${i + 1}: falta el nombre`;
      if (Number(it.cantidad) <= 0) return `Ítem #${i + 1}: cantidad inválida`;
      if (Number(it.precio_unitario) < 0) return `Ítem #${i + 1}: precio negativo`;
    }
    return null;
  }, [items]);

  // ======== Agregar desde catálogo ========
  function addItem(p, cantidad = 1) {
    const pid = p.id ?? p.codigo ?? null;
    const base = getPrecioBase(p);
    const nombre = getNombre(p);
    setItems((prev) => {
      const idx = prev.findIndex((x) => x.id === pid && !x.es_manual);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], cantidad: Number(copy[idx].cantidad) + cantidad };
        return copy;
      }
      return [...prev, { id: pid, nombre, cantidad, precio_unitario: base, es_manual: false }];
    });
    setSearch("");
  }

  function onSearchKey(e) {
    if (e.key === "Enter" && filtered.length > 0) {
      e.preventDefault();
      addItem(filtered[0], Math.max(1, qty || 1));
    }
  }

  function cambiarCantidad(idx, delta) {
    const actual = Number(items[idx]?.cantidad || 1);
    setItemAt(idx, { cantidad: Math.max(1, actual + delta) });
  }

  return (
    <section className="card form">
      <h2 style={{ marginTop: 0 }}>3) Detalle del pedido</h2>
      {primerError && <div className="notice danger">{primerError}</div>}

      {/* Buscador */}
      <div className="toolbar" style={{ marginBottom: 10 }}>
        <input
          className="grow"
          type="search"
          placeholder='Buscar producto… (ej: "polo x3" añade 3)'
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={onSearchKey}
        />
        <label style={{ display: "flex", alignItems: "center", gap: 6, whiteSpace: "nowrap" }}>
          <input type="checkbox" checked={favoritosOnly} onChange={(e) => setFavoritosOnly(e.target.checked)} />
          Solo favoritos
        </label>
      </div>

      {/* Sugerencias */}
      {filtered.length > 0 && (
        <div className="card" style={{ marginBottom: 12, maxHeight: 240, overflowY: "auto", padding: 4 }}>
          {filtered.map((p, i) => (
            <div
              key={i}
              onClick={() => addItem(p, Math.max(1, qty || 1))}
              className="catalog-card"
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "10px 12px",
                cursor: "pointer",
                borderBottom: "1px solid var(--border)",
                borderRadius: 8,
              }}
            >
              <span>
                <strong>{getNombre(p)}</strong>
                {getCategoria(p) && <span className="section-sub"> · {getCategoria(p)}</span>}
              </span>
              <strong>{fmtS(getPrecioBase(p))}</strong>
            </div>
          ))}
        </div>
      )}

      {/* Tabla de ítems */}
      <div className="card" style={{ overflowX: "auto" }}>
        {items.length === 0 ? (
          <div className="hint" style={{ padding: 16, textAlign: "center" }}>
            Aún no hay productos. Busca arriba o agrega uno manual.
          </div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th>Producto</th>
                <th style={{ textAlign: "center" }}>Cantidad</th>
                <th style={{ textAlign: "right" }}>Precio unit.</th>
                <th style={{ textAlign: "right" }}>Importe</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((it, idx) => {
                const imp = Number(it.cantidad) * Number(it.precio_unitario);
                return (
                  <tr key={idx}>
                    <td>
                      {it.es_manual ? (
                        <input
                          value={it.nombre}
                          onChange={(e) => setItemAt(idx, { nombre: e.target.value })}
                          placeholder="Producto manual"
                          style={{ width: "100%" }}
                        />
                      ) : (
                        <span style={{ fontWeight: 600 }}>
                          {it.nombre}
                          {it.es_manual && <span className="badge eli" style={{ marginLeft: 6 }}>manual</span>}
                        </span>
                      )}
                    </td>
                    <td>
                      <div className="qty-stepper">
                        <button type="button" className="btn-icon" onClick={() => cambiarCantidad(idx, -1)} aria-label="Menos">−</button>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={it.cantidad}
                          onChange={(e) => setItemAt(idx, { cantidad: Math.max(1, Number(e.target.value || 1)) })}
                        />
                        <button type="button" className="btn-icon" onClick={() => cambiarCantidad(idx, 1)} aria-label="Más">+</button>
                      </div>
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={it.precio_unitario}
                        onChange={(e) => setItemAt(idx, { precio_unitario: Math.max(0, Number(e.target.value || 0)) })}
                        style={{ width: 100, textAlign: "right" }}
                      />
                    </td>
                    <td style={{ textAlign: "right", fontWeight: 600 }}>{fmtS(imp)}</td>
                    <td>
                      <button className="btn small danger" type="button" onClick={() => removeItem(idx)}>Quitar</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        <div style={{ marginTop: 10 }}>
          <button className="btn" type="button" onClick={addManual}>+ Agregar ítem manual</button>
        </div>
      </div>

      {/* Descuento y totales */}
      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12, marginTop: 14 }}>
        <div>
          <label>Descuento</label>
          <div className="segmented">
            <button type="button" className={`segmented-item ${descTipo === "monto" ? "active" : ""}`} onClick={() => setDescTipo("monto")}>Monto</button>
            <button type="button" className={`segmented-item ${descTipo === "porc" ? "active" : ""}`} onClick={() => setDescTipo("porc")}>%</button>
          </div>
        </div>
        <div>
          <label>Valor</label>
          <input type="number" min="0" step={descTipo === "porc" ? "0.1" : "0.01"} value={descValor}
            onChange={(e) => setDescValor(Math.max(0, Number(e.target.value || 0)))} />
        </div>
        <div>
          <label>Subtotal</label>
          <input value={fmtS(subTotal)} readOnly />
        </div>
        <div>
          <label>Descuento aplicado</label>
          <input value={fmtS(descAplicado)} readOnly />
        </div>
        <div>
          <label>Total</label>
          <input value={fmtS(total)} readOnly style={{ fontWeight: 800, fontSize: "1.05rem" }} />
        </div>
      </div>
    </section>
  );
}
