import { useNavigate } from 'react-router-dom';
import { useState } from 'react'; // Hook para controlar qué pestaña se ve
import './Principal.css';
import logoHectagest from '../../assets/Logo.png';
import Terreno from '../Terreno/Terreno';
import Siembra from '../Siembra/Siembra';


export default function Principal() {
  const navigate = useNavigate();
  const [seccionActiva, setSeccionActiva] = useState('inicio');

  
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
          <button 
            className={`menu-item ${seccionActiva === 'terreno' ? 'active' : ''}`}
            onClick={() => setSeccionActiva('terreno')}
          >
            Terrenos
          </button>
          
          <button 
            className={`menu-item ${seccionActiva === 'siembra' ? 'active' : ''}`}
            onClick={() => setSeccionActiva('siembra')}
          >
            Siembras
          </button>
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
          {/* RENDERIZADO CONDICIONAL: Aquí se intercambian los componentes */}
          
          {/* Vista inicial de bienvenida */}
          {seccionActiva === 'inicio' && (
            <div className="empty-state-card">
              <div className="icon-placeholder">🌿</div>
              <h3>Panel de Control</h3>
              <p>Selecciona una opción del menú lateral para gestionar tus datos de Taller de Investigación 2.</p>
            </div>
          )}

          {/* Vista de Terrenos (Navolato, etc.) */}
          {seccionActiva === 'terreno' && <Terreno />}
          
          {/* Vista de Siembras */}
          {seccionActiva === 'siembra' && <Siembra />}

          {/* Vistas temporales para botones adicionales */}
          {(seccionActiva === 'estadisticas' || seccionActiva === 'precios') && (
            <div className="empty-state-card">
              <h3>Sección en desarrollo</h3>
              <p>Próximamente podrás visualizar {seccionActiva} aquí.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}