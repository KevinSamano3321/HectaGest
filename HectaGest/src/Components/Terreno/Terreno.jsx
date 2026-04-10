import { useState, useEffect } from 'react';
import './Terreno.css';

export default function Terreno() {
  const [listaTerrenos, setListaTerrenos] = useState([]);
  const [climas, setClimas] = useState([]); // NUEVO ESTADO
  const [terrenoSeleccionado, setTerrenoSeleccionado] = useState(null);
  const [cargando, setCargando] = useState(true);

  const [mostrarModal, setMostrarModal] = useState(false);
  const [mensajeModal, setMensajeModal] = useState({ titulo: '', cuerpo: '', esError: false });
  const [preguntarBorrado, setPreguntarBorrado] = useState(false);
  const [mostrarModalAgregar, setMostrarModalAgregar] = useState(false);
  const [editando, setEditando] = useState(false);

  const [nuevoTerreno, setNuevoTerreno] = useState({
    nombre_terreno: '',
    total_hectareas: '',
    metros_largo: '',
    metros_ancho: '',
    ubicacion: '',
    clima_id: '' // NUEVO CAMPO
  });

  const fetchData = async () => {
    const idUsuario = localStorage.getItem('usuarioId');
    if (!idUsuario) { setCargando(false); return; }
    try {
      // Cargamos terrenos y climas
      const [resTerrenos, resClimas] = await Promise.all([
        fetch(`http://localhost:5000/api/terrenos/${idUsuario}`),
        fetch(`http://localhost:5000/api/catalogos/climas`)
      ]);

      if (resTerrenos.ok) {
        const data = await resTerrenos.json();
        setListaTerrenos(data);
        if (data.length > 0 && !terrenoSeleccionado) setTerrenoSeleccionado(data[0]);
      }
      if (resClimas.ok) setClimas(await resClimas.json());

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

  const cerrarModalAgregar = () => {
    setNuevoTerreno({ nombre_terreno: '', total_hectareas: '', metros_largo: '', metros_ancho: '', ubicacion: '', clima_id: '' });
    setEditando(false);
    setMostrarModalAgregar(false);
  };

  const solicitarActualizacion = () => {
    if (!terrenoSeleccionado) return;
    // Asumimos que el backend no trae el clima_id en el GET de terrenos aún, se pedirá de nuevo
    setNuevoTerreno({
      nombre_terreno: terrenoSeleccionado.nombre,
      total_hectareas: terrenoSeleccionado.hectareas,
      metros_largo: terrenoSeleccionado.largo,
      metros_ancho: terrenoSeleccionado.ancho,
      ubicacion: terrenoSeleccionado.mapaUrl,
      clima_id: '' // El usuario deberá reasignarlo si actualiza
    });
    setEditando(true);
    setMostrarModalAgregar(true);
  };

  const handleInputChange = (e) => {
    setNuevoTerreno({ ...nuevoTerreno, [e.target.name]: e.target.value });
  };

  const guardarTerreno = async (e) => {
    e.preventDefault();
    const idUsuario = localStorage.getItem('usuarioId');

    const datosAEnviar = {
      IdUsuario: parseInt(idUsuario),
      Nombre_terreno: nuevoTerreno.nombre_terreno,
      Total_hectareas: parseFloat(nuevoTerreno.total_hectareas) || 0,
      Metros_largo: parseFloat(nuevoTerreno.metros_largo) || 0,
      Metros_ancho: parseFloat(nuevoTerreno.metros_ancho) || 0,
      Ubicacion: nuevoTerreno.ubicacion || "",
      ClimaId: nuevoTerreno.clima_id ? parseInt(nuevoTerreno.clima_id) : null // ENVIAMOS EL CLIMA
    };

    try {
      const url = editando ? `http://localhost:5000/api/terrenos/${terrenoSeleccionado.id}` : 'http://localhost:5000/api/terrenos';
      const response = await fetch(url, {
        method: editando ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datosAEnviar)
      });

      if (response.ok) {
        abrirModalInfo("Éxito", editando ? "Terreno actualizado con éxito" : "Terreno registrado correctamente");
        cerrarModalAgregar();
        fetchData();
      } else {
        abrirModalInfo("Error", "El servidor rechazó los datos", true);
      }
    } catch {
      abrirModalInfo("Error", "Sin conexión con el servidor", true);
    }
  };

  const solicitarEliminacion = () => { if (terrenoSeleccionado) setPreguntarBorrado(true); };

  const ejecutarBorrado = async () => {
    setPreguntarBorrado(false);
    try {
      const response = await fetch(`http://localhost:5000/api/terrenos/${terrenoSeleccionado.id}`, { method: 'DELETE' });
      const data = await response.json();
      if (response.ok) {
        abrirModalInfo("Éxito", data.mensaje);
        const nuevaLista = listaTerrenos.filter(t => t.id !== terrenoSeleccionado.id);
        setListaTerrenos(nuevaLista);
        setTerrenoSeleccionado(nuevaLista.length > 0 ? nuevaLista[0] : null);
      } else {
        abrirModalInfo("Atención", data.mensaje || "Error del servidor", true);
      }
    } catch {
      abrirModalInfo("Error", "No hay conexión con el servidor.", true);
    }
  };

  if (cargando) return <div className="loading">Cargando terrenos...</div>;

  return (
      <div className="terrenos-container">
        <h2 className="view-title">Mis terrenos</h2>

        <div className="terrenos-content">
          <div className="terrenos-grid">
            {listaTerrenos.map((t) => (
                <div key={t.id} className={`terreno-card ${terrenoSeleccionado?.id === t.id ? 'active-card' : ''}`} onClick={() => setTerrenoSeleccionado(t)}>
                  {t.nombre}
                </div>
            ))}
            <div className="add-card" onClick={() => { setEditando(false); setMostrarModalAgregar(true); }}>+</div>
          </div>

          {terrenoSeleccionado && (
              <div className="detalles-box">
                <div className="detalles-header">{terrenoSeleccionado.nombre}</div>
                <div className="detalles-banner">ESPECIFICACIONES TÉCNICAS</div>
                <div className="detalles-body">
                  <div className="data-group"><strong>TOTAL DE HECTÁREAS</strong><p>{terrenoSeleccionado.hectareas} Hectáreas</p></div>
                  <div className="detalles-row">
                    <div className="detalle-item"><strong>LARGO</strong><p>{terrenoSeleccionado.largo} m</p></div>
                    <div className="detalle-item"><strong>ANCHO</strong><p>{terrenoSeleccionado.ancho} m</p></div>
                  </div>
                  <div className="mapa-container">
                    <strong>UBICACIÓN GEOGRÁFICA</strong>
                    <div className="map-frame">
                      {terrenoSeleccionado.mapaUrl && terrenoSeleccionado.mapaUrl.includes("http") ? (
                          <iframe src={terrenoSeleccionado.mapaUrl} width="100%" height="100%" style={{ border: 0 }}></iframe>
                      ) : (<div className="no-map-msg" style={{display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#666'}}>Ubicación no disponible</div>)}
                    </div>
                  </div>
                  <div className="detalles-actions">
                    <button className="btn-update" onClick={solicitarActualizacion}>Actualizar Terreno</button>
                    <button className="btn-delete" onClick={solicitarEliminacion}>Eliminar Terreno</button>
                  </div>
                </div>
              </div>
          )}
        </div>

        {preguntarBorrado && (
            <div className="modal-overlay">
              <div className="modal-content">
                <h3>¿Eliminar terreno?</h3>
                <p>¿Estás seguro de que deseas eliminar <strong>{terrenoSeleccionado?.nombre}</strong>? Esta acción no se puede deshacer.</p>
                <div className="modal-buttons-row">
                  <button className="btn-modal-cancel" onClick={() => setPreguntarBorrado(false)}>Cancelar</button>
                  <button className="btn-modal-ok btn-danger-ok" onClick={ejecutarBorrado}>Eliminar</button>
                </div>
              </div>
            </div>
        )}

        {mostrarModalAgregar && (
            <div className="modal-overlay">
              <div className="modal-content modal-registro-terreno">
                <h3>{editando ? 'Actualizar Terreno' : 'Registrar Nuevo Terreno'}</h3>
                <form onSubmit={guardarTerreno} className="form-agregar" autoComplete="off">
                  <input type="text" name="nombre_terreno" placeholder="Nombre del Terreno" required onChange={handleInputChange} value={nuevoTerreno.nombre_terreno} />
                  <input type="number" step="0.01" name="total_hectareas" placeholder="Total Hectáreas" required onChange={handleInputChange} value={nuevoTerreno.total_hectareas} />

                  {/* SELECTOR DE CLIMA */}
                  <select name="clima_id" required className="select-terreno" onChange={handleInputChange} value={nuevoTerreno.clima_id}>
                    <option value="">-- Selecciona el Clima --</option>
                    {climas.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                  </select>

                  <div className="form-row">
                    <input type="number" step="0.01" name="metros_largo" placeholder="Largo (m)" required onChange={handleInputChange} value={nuevoTerreno.metros_largo} />
                    <input type="number" step="0.01" name="metros_ancho" placeholder="Ancho (m)" required onChange={handleInputChange} value={nuevoTerreno.metros_ancho} />
                  </div>
                  <input type="text" name="ubicacion" placeholder="Link 'src' de Google Maps (Iframe)" onChange={handleInputChange} value={nuevoTerreno.ubicacion} />

                  <div className="modal-buttons-row">
                    <button type="button" className="btn-modal-cancel" onClick={cerrarModalAgregar}>Cancelar</button>
                    <button type="submit" className="btn-modal-ok">{editando ? 'Actualizar' : 'Guardar Terreno'}</button>
                  </div>
                </form>
              </div>
            </div>
        )}

        {mostrarModal && (
            <div className="modal-overlay" style={{ zIndex: 3000 }}>
              <div className={`modal-content ${mensajeModal.esError ? 'modal-error-style' : 'modal-success-style'}`}>
                <h3>{mensajeModal.titulo}</h3>
                <p>{mensajeModal.cuerpo}</p>
                <button className="btn-modal-ok" onClick={() => setMostrarModal(false)} style={{ width: '100%', marginTop: '20px' }}>Aceptar</button>
              </div>
            </div>
        )}
      </div>
  );
}