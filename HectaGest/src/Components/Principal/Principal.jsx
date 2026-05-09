import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import './Principal.css';
import logoHectagest from '../../assets/Logo.png';
import Terreno from '../Terreno/Terreno';
import Siembra from '../Siembra/Siembra';
import ConsultarPrecios from "../Consultar precios/ConsultarPrecios.jsx";
import DashboardEstadisticas from '../Estadisticas/DashboardEstadisticas.jsx';
import Gastos from '../Gastos/Gastos.jsx';
import CalculadoraRentabilidad from "../Calculadora Rentabilidad/CalculadoraRentabilidad.jsx";

export default function Principal() {
  const navigate = useNavigate();
  const [seccionActiva, setSeccionActiva] = useState('estadisticas');

  // Estado inicial del nombre (se apoya en el LocalStorage)
  const [nombreUsuario, setNombreUsuario] = useState(localStorage.getItem('usuarioNombre') || 'Usuario');

  const [mostrarModalPerfil, setMostrarModalPerfil] = useState(false);
  const [mensajePerfil, setMensajePerfil] = useState({ titulo: '', cuerpo: '', esError: false });
  const [mostrarAviso, setMostrarAviso] = useState(false);

  const [perfil, setPerfil] = useState({
    nombre: '',
    apellidos: '',
    numero_celular: '',
    correo: ''
  });

  // 1. Sincronización Automática: Al cargar la pantalla, busca los datos reales en el servidor
  useEffect(() => {
    const sincronizarUsuario = async () => {
      const id = localStorage.getItem('usuarioId');
      if (!id) return;

      try {
        const res = await fetch(`http://localhost:5000/api/usuarios/${id}`);
        if (res.ok) {
          const data = await res.json();
          setNombreUsuario(data.nombre);
          localStorage.setItem('usuarioNombre', data.nombre);
        }
      } catch (err) {
        console.error("Error de sincronización inicial:", err);
      }
    };
    sincronizarUsuario();
  }, []);

  const inicial = nombreUsuario.charAt(0).toUpperCase();

  // Función para cargar los datos completos en el modal
  const abrirModalPerfil = async () => {
    setMostrarModalPerfil(true);
    const idUsuario = localStorage.getItem('usuarioId');

    try {
      const res = await fetch(`http://localhost:5000/api/usuarios/${idUsuario}`);
      if (res.ok) {
        const data = await res.json();
        setPerfil({
          nombre: data.nombre,
          apellidos: data.apellidos,
          numero_celular: data.numero_celular,
          correo: data.correo
        });
      }
    } catch (err) {
      console.error("Error al cargar datos del perfil:", err);
    }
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
        // Actualizamos LocalStorage y Estado para reflejar el cambio de inmediato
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
      setMensajePerfil({ titulo: "Error", cuerpo: "Sin conexión con el servidor", esError: true });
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
            <button className={`menu-item ${seccionActiva === 'terreno' ? 'active' : ''}`} onClick={() => setSeccionActiva('terreno')}>Terrenos</button>
            <button className={`menu-item ${seccionActiva === 'siembra' ? 'active' : ''}`} onClick={() => setSeccionActiva('siembra')}>Siembras</button>
            <button className={`menu-item ${seccionActiva === 'gastos' ? 'active' : ''}`} onClick={() => setSeccionActiva('gastos')}>Gastos Operativos</button>
            <button className={`menu-item ${seccionActiva === 'calculadora' ? 'active' : ''}`} onClick={() => setSeccionActiva('calculadora')}>Simulador de Ganancia</button>
            <button className={`menu-item ${seccionActiva === 'estadisticas' ? 'active' : ''}`} onClick={() => setSeccionActiva('estadisticas')}>Estadísticas</button>
            <button className={`menu-item ${seccionActiva === 'precios' ? 'active' : ''}`} onClick={() => setSeccionActiva('precios')}>Consultar precios</button>
          </nav>

          <button className="logout-btn" onClick={() => { localStorage.clear(); navigate('/'); }}>Cerrar Sesión</button>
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
            {seccionActiva === 'terreno' && <Terreno />}
            {seccionActiva === 'siembra' && <Siembra />}
            {seccionActiva === 'gastos' && <Gastos />}
            {seccionActiva === 'calculadora' && <CalculadoraRentabilidad />}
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