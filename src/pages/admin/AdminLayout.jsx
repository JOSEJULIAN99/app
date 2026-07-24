// C:\Users\Jose-Julian\Desktop\wombo\web\src\pages\admin\AdminLayout.jsx
import { Link, Outlet, useLocation } from 'react-router-dom';
import { getSession } from '../../utils/user.js';

export default function AdminLayout() {
  // defensivo: puede venir null
  const sess = getSession() || {};
  const isAdmin = sess.rol === 'ADMIN';
  const location = useLocation();

  // ojo: en App.jsx ya tienes <RequireAdmin> alrededor del /admin,
  // pero dejamos este check por si alguien entra directo al componente
  if (!sess.usuario) {
    return (
      <main className="container">
        <div className="notice">Inicia sesión para acceder a /admin.</div>
      </main>
    );
  }
  if (!isAdmin) {
    return (
      <main className="container">
        <div className="notice">Acceso restringido. Solo ADMIN.</div>
      </main>
    );
  }

  const isActive = (path) =>
    location.pathname === path ||
    location.pathname.startsWith(path + '/');

  const exact = location.pathname === '/admin';

  return (
    <main className="container">
      <div className="section-title">
        <h1 style={{ margin: 0 }}>Panel de administración</h1>
        <span className="section-sub">Hola, {sess.usuario}</span>
      </div>
      <nav className="admin-subnav">
        <Link className={exact ? 'active' : ''} to="/admin">Dashboard</Link>
        <Link className={isActive('/admin/ventas-diarias') ? 'active' : ''} to="/admin/ventas-diarias">Ventas/día</Link>
        <Link className={isActive('/admin/mensual') ? 'active' : ''} to="/admin/mensual">Mensual</Link>
        <Link className={isActive('/admin/rankings') ? 'active' : ''} to="/admin/rankings">Rankings</Link>
        <Link className={isActive('/admin/pedidos') ? 'active' : ''} to="/admin/pedidos">Pedidos/día</Link>
        <Link className={isActive('/admin/actividad') ? 'active' : ''} to="/admin/actividad">Actividad</Link>
        <Link className={isActive('/admin/productos') ? 'active' : ''} to="/admin/productos">Productos</Link>
        <Link className={isActive('/admin/finanzas') ? 'active' : ''} to="/admin/finanzas">Finanzas</Link>
        <Link className={isActive('/admin/usuarios') ? 'active' : ''} to="/admin/usuarios">Usuarios</Link>
        <Link className={isActive('/admin/agencias') ? 'active' : ''} to="/admin/agencias">Agencias</Link>
      </nav>

      <Outlet />
    </main>
  );
}
