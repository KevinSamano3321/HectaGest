import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import './Principal.css';
import logoHectagest from '../../assets/Logo.png';
import Terreno from '../Terreno/Terreno';
import Siembra from '../Siembra/Siembra';
import ConsultarPrecios from "../Consultar precios/ConsultarPrecios.jsx";
import DashboardEstadisticas from '../Estadisticas/DashboardEstadisticas.jsx'; // <-- Nueva importación

export default function Principal() {
  const navigate = useNavigate();
  const [seccionActiva, setSeccionActiva] = useState('inicio');

  const [nombreUsuario, setNombreUsuario] = useState(localStorage.getItem('usuarioNombre') || 'Kevin');
  const [mostrarModalPerfil, setMostrarModalPerfil] = useState(false);
  const [mensajePerfil, setMensajePerfil] = useState({ titulo: '', cuerpo: '', esError: false });
  const [mostrarAviso, setMostrarAviso] = useState(false);

  const [perfil, setPerfil] = useState({
    nombre: '',
    apellidos: '',
    numero_celular: '',
    sexo: '',
    fecha_nacimiento: '',
    correo: ''
  });

  const inicial = nombreUsuario.charAt(0).toUpperCase();

  const abrirModalPerfil = () => {
    setPerfil({
      ...perfil,
      nombre: nombreUsuario,
      correo: localStorage.getItem('usuarioCorreo') || ''
    });
    setMostrarModalPerfil(true);
  };

  const guardarPerfil = async (e) => {
    e.preventDefault();
    const idUsuario = localStorage.getItem('usuarioId');

    try {
      const response = await fetch(`http://localhost:5000/api/usuarios/${idUsuario}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(perfil)
      });

      if (response.ok) {
        localStorage.setItem('usuarioNombre', perfil.nombre);
        setNombreUsuario(perfil.nombre);

        setMensajePerfil({ titulo: "Éxito", cuerpo: "Perfil actualizado correctamente", esError: false });
        setMostrarAviso(true);
        setMostrarModalPerfil(false);
      } else {
        setMensajePerfil({ titulo: "Error", cuerpo: "No se pudo actualizar el perfil", esError: true });
        setMostrarAviso(true);
      }
    } catch (err) {
      setMensajePerfil({ titulo: "Error", cuerpo: "Sin conexión con el servidor", esError: err });
      setMostrarAviso(true);
    }
  };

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
            <button className={`menu-item ${seccionActiva === 'inicio' ? 'active' : ''}`} onClick={() => setSeccionActiva('inicio')}>Inicio</button>
            <button className={`menu-item ${seccionActiva === 'terreno' ? 'active' : ''}`} onClick={() => setSeccionActiva('terreno')}>Terrenos</button>
            <button className={`menu-item ${seccionActiva === 'siembra' ? 'active' : ''}`} onClick={() => setSeccionActiva('siembra')}>Siembras</button>

            {/* <-- Botón de Estadísticas actualizado --> */}
            <button className={`menu-item ${seccionActiva === 'estadisticas' ? 'active' : ''}`} onClick={() => setSeccionActiva('estadisticas')}>Estadísticas</button>

            <button className={`menu-item ${seccionActiva === 'precios' ? 'active' : ''}`} onClick={() => setSeccionActiva('precios')}>Consultar precios</button>
          </nav>

          <button className="logout-btn" onClick={() => navigate('/')}>Cerrar Sesión</button>
        </aside>

        <main className="main-content">
          <header className="content-header">
            <div className="welcome-box">
              <h1>Bienvenido, <span>{nombreUsuario}</span></h1>
            </div>
            <div className="user-profile">
              <button className="profile-avatar-btn" onClick={abrirModalPerfil}>
                {inicial}
              </button>
            </div>
          </header>

          <div className="dashboard-body">
            {seccionActiva === 'inicio' && (
                <div className="empty-state-card">
                  <div className="icon-placeholder">🌿</div>
                </div>
            )}

            {seccionActiva === 'terreno' && <Terreno />}
            {seccionActiva === 'siembra' && <Siembra />}

            {/* <-- Nuevo componente renderizado --> */}
            {seccionActiva === 'estadisticas' && <DashboardEstadisticas />}

            {seccionActiva === 'precios' && <ConsultarPrecios />}
          </div>
        </main>

        {/* --- MODAL EDITAR PERFIL --- */}
        {mostrarModalPerfil && (
            <div className="modal-overlay">
              <div className="modal-content modal-registro-terreno">
                <h3>Editar Mi Perfil</h3>
                <form onSubmit={guardarPerfil} className="form-agregar" autoComplete="off">
                  <input type="text" placeholder="Nombre" value={perfil.nombre} required onChange={(e) => setPerfil({...perfil, nombre: e.target.value})} />
                  <input type="text" placeholder="Apellidos" value={perfil.apellidos} required onChange={(e) => setPerfil({...perfil, apellidos: e.target.value})} />
                  <input type="email" placeholder="Correo Electrónico" value={perfil.correo} required onChange={(e) => setPerfil({...perfil, correo: e.target.value})} />
                  <input type="text" placeholder="Número Celular" value={perfil.numero_celular} onChange={(e) => setPerfil({...perfil, numero_celular: e.target.value})} />

                  <div className="modal-buttons-row">
                    <button type="button" className="btn-modal-cancel" onClick={() => setMostrarModalPerfil(false)}>Cancelar</button>
                    <button type="submit" className="btn-modal-ok">Guardar Cambios</button>
                  </div>
                </form>
              </div>
            </div>
        )}

        {mostrarAviso && (
            <div className="modal-overlay" style={{zIndex: 5000}}>
              <div className={`modal-content ${mensajePerfil.esError ? 'modal-error-style' : 'modal-success-style'}`}>
                <h3>{mensajePerfil.titulo}</h3>
                <p>{mensajePerfil.cuerpo}</p>
                <button className="btn-modal-ok" onClick={() => setMostrarAviso(false)}>Aceptar</button>
              </div>
            </div>
        )}
      </div>
  );
}