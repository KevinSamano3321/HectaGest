import { useState, useEffect } from 'react';
import './Siembra.css';

export default function Siembra() {
  const [listaSiembras, setListaSiembras] = useState([]);
  const [listaTerrenos, setListaTerrenos] = useState([]);
  const [cultivosBase, setCultivosBase] = useState([]); // NUEVO ESTADO
  const [siembraSeleccionada, setSiembraSeleccionada] = useState(null);
  const [cargando, setCargando] = useState(true);

  const [mostrarModal, setMostrarModal] = useState(false);
  const [mensajeModal, setMensajeModal] = useState({ titulo: '', cuerpo: '', esError: false });
  const [mostrarModalAgregar, setMostrarModalAgregar] = useState(false);
  const [preguntarFinalizar, setPreguntarFinalizar] = useState(false);

  const [nuevaSiembra, setNuevaSiembra] = useState({ id_cultivo_base: '', id_terreno: '', fecha_inicio: '' });

  const fetchData = async () => {
    const idUsuario = localStorage.getItem('usuarioId');
    if (!idUsuario) { setCargando(false); return; }
    try {
      const [resS, resT, resCB] = await Promise.all([
        fetch(`http://localhost:5000/api/siembras/${idUsuario}`),
        fetch(`http://localhost:5000/api/terrenos/${idUsuario}`),
        fetch(`http://localhost:5000/api/catalogos/cultivos-base`)
      ]);

      if (resS.ok) {
        const data = await resS.json();
        setListaSiembras(data);
        // Mantenemos seleccionada la actual si existe
        if (siembraSeleccionada) {
          const actualizada = data.find(s => s.id === siembraSeleccionada.id);
          if (actualizada) setSiembraSeleccionada(actualizada);
        }
      }
      if (resT.ok) setListaTerrenos(await resT.json());
      if (resCB.ok) setCultivosBase(await resCB.json());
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
    if (!nuevaSiembra.id_terreno) { abrirModalInfo("Atención", "Por favor selecciona un terreno", true); return; }

    const datosAEnviar = {
      IdTerreno: parseInt(nuevaSiembra.id_terreno),
      CultivoBaseId: parseInt(nuevaSiembra.id_cultivo_base),
      fecha_siembra: nuevaSiembra.fecha_inicio
    };

    try {
      const response = await fetch('http://localhost:5000/api/siembras', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datosAEnviar)
      });

      if (response.ok) {
        abrirModalInfo("Éxito", "Siembra iniciada y calculando proyecciones...");
        setMostrarModalAgregar(false);
        setNuevaSiembra({ id_cultivo_base: '', id_terreno: '', fecha_inicio: '' });
        fetchData();
      } else {
        abrirModalInfo("Error", `Servidor respondió con error`, true);
      }
    } catch (err) {
      abrirModalInfo("Error", "No se pudo conectar con el servidor", true);
    }
  };

  const ejecutarFinalizar = async () => {
    setPreguntarFinalizar(false);
    try {
      const response = await fetch(`http://localhost:5000/api/siembras/${siembraSeleccionada.id}`, { method: 'DELETE' });
      if (response.ok) {
        abrirModalInfo("Finalizada", "Ciclo de siembra terminado y terreno liberado");
        setSiembraSeleccionada(null);
        fetchData();
      } else {
        abrirModalInfo("Error", "No se pudo finalizar la siembra", true);
      }
    } catch (err) {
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
                <div key={s.id} className={`siembra-card ${siembraSeleccionada?.id === s.id ? 'active-card' : ''}`} onClick={() => setSiembraSeleccionada(s)}>
                  <div className="card-icon">🌱</div>
                  <span>{s.cultivo}</span>
                </div>
            ))}
            <div className="add-card" onClick={() => setMostrarModalAgregar(true)}>+</div>
          </div>

          {siembraSeleccionada && (
              <div className="detalles-box">
                <div className="detalles-header">{siembraSeleccionada.nombre_terreno} - {siembraSeleccionada.cultivo}</div>
                <div className="detalles-banner">ESTADO ACTUAL</div>
                <div className="detalles-body">
                  <div className="detalles-row">
                    <div className="detalle-item"><strong>Área</strong><p>{siembraSeleccionada.hectareas} Ha</p></div>
                    <div className="detalle-item"><strong>Inicio</strong><p>{new Date(siembraSeleccionada.fecha_inicio).toLocaleDateString()}</p></div>
                  </div>

                  <div className="info-seccion">
                    <div className="info-item">
                      <strong>Rendimiento Estimado</strong>
                      {/* SE MUESTRA EL DATO REAL CALCULADO POR EL BACKEND */}
                      <p className="info-dato">{siembraSeleccionada.rendimiento_estimado !== "N/A" ? `${siembraSeleccionada.rendimiento_estimado} Ton` : 'N/A'}</p>
                    </div>
                    <div className="info-item">
                      <strong>Fecha Tentativa de Cosecha</strong>
                      {/* SE MUESTRA LA FECHA REAL */}
                      <p className="info-dato">{siembraSeleccionada.fecha_cosecha}</p>
                    </div>
                    <span className="badge-estado">{siembraSeleccionada.estado}</span>
                  </div>

                  <div className="detalles-actions">
                    <button className="btn-update">Registrar Imprevisto</button>
                    <button className="btn-delete" onClick={() => setPreguntarFinalizar(true)}>Finalizar Siembra</button>
                  </div>
                </div>
              </div>
          )}
        </div>

        {mostrarModalAgregar && (
            <div className="modal-overlay">
              <div className="modal-content">
                <h3>Iniciar Nueva Siembra</h3>
                <form onSubmit={guardarSiembra} className="form-agregar">

                  {/* SELECTOR DE CULTIVOS BASE */}
                  <select className="select-terreno" required onChange={(e) => setNuevaSiembra({...nuevaSiembra, id_cultivo_base: e.target.value})}>
                    <option value="">¿Qué vas a sembrar?</option>
                    {cultivosBase.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                  </select>

                  <select className="select-terreno" required onChange={(e) => setNuevaSiembra({...nuevaSiembra, id_terreno: e.target.value})}>
                    <option value="">Selecciona un terreno...</option>
                    {listaTerrenos.filter(t => t.ocupado === false).map(t => (
                        <option key={t.id} value={t.id}>{t.nombre} ({t.hectareas} Ha)</option>
                    ))}
                  </select>

                  <input type="date" required onChange={(e) => setNuevaSiembra({...nuevaSiembra, fecha_inicio: e.target.value})} />

                  <div className="modal-buttons-row">
                    <button type="button" className="btn-modal-cancel" onClick={() => setMostrarModalAgregar(false)}>Cancelar</button>
                    <button type="submit" className="btn-modal-ok">Guardar</button>
                  </div>
                </form>
              </div>
            </div>
        )}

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