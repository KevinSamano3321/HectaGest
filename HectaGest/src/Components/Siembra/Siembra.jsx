import { useState, useEffect } from 'react';
import './Siembra.css';

export default function Siembra() {
  const [listaSiembras, setListaSiembras] = useState([]);
  const [listaTerrenos, setListaTerrenos] = useState([]);
  const [siembraSeleccionada, setSiembraSeleccionada] = useState(null);
  const [cargando, setCargando] = useState(true);

  // Estados para los Modales
  const [mostrarModal, setMostrarModal] = useState(false);
  const [mensajeModal, setMensajeModal] = useState({ titulo: '', cuerpo: '', esError: false });
  const [mostrarModalAgregar, setMostrarModalAgregar] = useState(false);
  const [preguntarFinalizar, setPreguntarFinalizar] = useState(false);

  const [nuevaSiembra, setNuevaSiembra] = useState({
    cultivo: '',
    id_terreno: '',
    fecha_inicio: '',
    rendimiento_estimado: '',
    estado: 'Crecimiento'
  });

  const fetchData = async () => {
    const idUsuario = localStorage.getItem('usuarioId');
    if (!idUsuario) { setCargando(false); return; }
    try {
      const resS = await fetch(`http://localhost:5000/api/siembras/${idUsuario}`);
      const resT = await fetch(`http://localhost:5000/api/terrenos/${idUsuario}`);
      
      if (resS.ok) setListaSiembras(await resS.json());
      if (resT.ok) setListaTerrenos(await resT.json());
    } catch (err) {
      console.error("Error al cargar datos:", err);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const abrirModalInfo = (titulo, cuerpo, esError = false) => {
    setMensajeModal({ titulo, cuerpo, esError });
    setMostrarModal(true);
  };

  const guardarSiembra = async (e) => {
  e.preventDefault();
  
  // Validamos que haya un terreno seleccionado
  if (!nuevaSiembra.id_terreno) {
    abrirModalInfo("Atención", "Por favor selecciona un terreno", true);
    return;
  }

  const datosAEnviar = {
    IdTerreno: parseInt(nuevaSiembra.id_terreno),
    nombre_semilla: nuevaSiembra.cultivo,
    fecha_siembra: nuevaSiembra.fecha_inicio
  };

  try {
    const response = await fetch('http://localhost:5000/api/siembras', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datosAEnviar)
    });

    // IMPORTANTE: Primero revisamos si la respuesta es OK antes de pedir el JSON
    if (response.ok) {
      abrirModalInfo("Éxito", "Siembra iniciada correctamente");
      setMostrarModalAgregar(false);
      fetchData(); // Recargamos la lista
    } else {
      // Si el error es 404 o 500, aquí lo atrapamos
      console.error("Error del servidor status:", response.status);
      abrirModalInfo("Error", `Servidor respondió con error ${response.status}`, true);
    }
  } catch (err) {
    console.error("Error en el fetch:", err);
    abrirModalInfo("Error", "No se pudo conectar con el servidor", true);
  }
};

  const ejecutarFinalizar = async () => {
  setPreguntarFinalizar(false);
  try {
    // Asegúrate de que siembraSeleccionada.id tenga el valor correcto
    const response = await fetch(`http://localhost:5000/api/siembras/${siembraSeleccionada.id}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' }
    });

    if (response.ok) {
      abrirModalInfo("Finalizada", "Ciclo de siembra terminado y terreno liberado");
      fetchData(); // Esto recargará siembras y terrenos (actualizando el estado ocupado)
      setSiembraSeleccionada(null);
    } else {
      const errData = await response.json();
      console.error("Detalle del error:", errData);
      abrirModalInfo("Error", "No se pudo finalizar la siembra", true);
    }
  } catch (err) {
    console.error("Error de conexión:", err);
    abrirModalInfo("Error", "Sin conexión con el servidor", true);
  }
};

  if (cargando) return <div className="loading">Cargando siembras...</div>;

  return (
    <div className="siembras-container">
      <h2 className="view-title">Mis siembras</h2>
      
      <div className="siembras-content">
        <div className="siembras-grid">
          {listaSiembras.map((s) => (
            <div 
              key={s.id} 
              className={`siembra-card ${siembraSeleccionada?.id === s.id ? 'active-card' : ''}`}
              onClick={() => setSiembraSeleccionada(s)}
            >
              <div className="card-icon">🌱</div>
              <span>{s.cultivo}</span>
            </div>
          ))}
          <div className="add-card" onClick={() => setMostrarModalAgregar(true)}>+</div>
        </div>

        {siembraSeleccionada && (
          <div className="detalles-box">
  <div className="detalles-header">
    {siembraSeleccionada.nombre_terreno} - {siembraSeleccionada.cultivo}
  </div>
  <div className="detalles-banner">ESTADO ACTUAL</div>
  
          <div className="detalles-body">
            <div className="detalles-row">
              <div className="detalle-item">
                <strong>Área</strong>
                <p>{siembraSeleccionada.hectareas} Ha</p>
              </div>
              <div className="detalle-item">
                <strong>Inicio</strong>
                <p>{new Date(siembraSeleccionada.fecha_inicio).toLocaleDateString()}</p>
              </div>
            </div>
            
            <div className="info-seccion">
              <div className="info-item">
                <strong>Rendimiento Estimado</strong>
                <p className="info-dato">Calculando...</p>
              </div>
              <div className="info-item">
                <strong>Fecha Tentativa de Cosecha</strong>
                <p className="info-dato">Pendiente</p>
              </div>
              <span className="badge-estado">{siembraSeleccionada.estado}</span>
            </div>

            <div className="detalles-actions">
              <button className="btn-update">Registrar Imprevisto</button>
              <button className="btn-delete" onClick={() => setPreguntarFinalizar(true)}>
                Finalizar Siembra
              </button>
            </div>
          </div>
        </div>
        )}
      </div>

      {/* MODAL PARA AGREGAR SIEMBRA */}
      {mostrarModalAgregar && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Iniciar Nueva Siembra</h3>
            <form onSubmit={guardarSiembra} className="form-agregar">
              <input 
                type="text" 
                placeholder="Cultivo (ej. Maíz)" 
                required 
                onChange={(e) => setNuevaSiembra({...nuevaSiembra, cultivo: e.target.value})} 
              />
              
              <select 
                className="select-terreno" 
                required 
                onChange={(e) => setNuevaSiembra({...nuevaSiembra, id_terreno: e.target.value})}
              >
                <option value="">Selecciona un terreno...</option>
                {/* Filtramos para que solo aparezcan los terrenos donde ocupado sea false */}
                {listaTerrenos
                  .filter(t => t.ocupado === false) 
                  .map(t => (
                    <option key={t.id} value={t.id}>{t.nombre} ({t.hectareas} Ha)</option>
                  ))
                }
              </select>

              <input 
                type="date" 
                required 
                onChange={(e) => setNuevaSiembra({...nuevaSiembra, fecha_inicio: e.target.value})} 
              />

              <div className="modal-buttons-row">
                <button type="button" className="btn-modal-cancel" onClick={() => setMostrarModalAgregar(false)}>Cancelar</button>
                <button type="submit" className="btn-modal-ok">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL INFORMATIVO Y DE CONFIRMACIÓN (Aquí se usan las variables que daban error) */}
      {(mostrarModal || preguntarFinalizar) && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>{preguntarFinalizar ? "¿Finalizar Siembra?" : mensajeModal.titulo}</h3>
            <p>{preguntarFinalizar ? `¿Deseas terminar el ciclo de ${siembraSeleccionada?.cultivo}?` : mensajeModal.cuerpo}</p>
            <div className="modal-buttons-row">
              {preguntarFinalizar ? (
                <>
                  <button className="btn-modal-cancel" onClick={() => setPreguntarFinalizar(false)}>No</button>
                  <button className="btn-modal-ok" onClick={ejecutarFinalizar}>Sí, finalizar</button>
                </>
              ) : (
                <button className="btn-modal-ok" style={{width: '100%'}} onClick={() => setMostrarModal(false)}>Aceptar</button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}