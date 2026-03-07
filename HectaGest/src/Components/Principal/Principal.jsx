import { useNavigate } from 'react-router-dom';
import './Principal.css';
import logoHectagest from '../../assets/Logo.png';

export default function Principal() {
  const navigate = useNavigate();
  
  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="logo-container">
            <img src={logoHectagest} alt="Logo HectaGest" className="main-logo" />
          </div>
          <h2 className="brand-title">HECTAGEST</h2>
        </div>
        
        <nav className="sidebar-menu">
          <button className="menu-item">Terrenos</button>
          <button className="menu-item">Siembras</button>
          <button className="menu-item">Estadisticas</button>
          <button className="menu-item">Consultar precios</button>
        </nav>

        <button className="logout-btn" onClick={() => navigate('/')}>
          Cerrar Sesión
        </button>
      </aside>

      {/* Contenido Principal */}
      <main className="main-content">
        <header className="content-header">
          <div className="welcome-box">
            <h1>Bienvenido, Kevin</h1>
          </div>
          <div className="user-profile">
            <div className="profile-avatar">K</div>
          </div>
        </header>
        
        <div className="dashboard-body">
          <div className="empty-state-card">
            <div className="icon-placeholder">🌿</div>
          </div>
        </div>
      </main>
    </div>
  );
}