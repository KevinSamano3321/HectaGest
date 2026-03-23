import { useState } from 'react';
import './Siembra.css';

export default function Siembra() {
  const [siembraSeleccionada, setSiembraSeleccionada] = useState(null);


  const listaSiembras = [
    { 
      id: 1, 
      cultivo: 'Maíz Blanco', 
      terreno: 'Navolato', 
      hectareas: 10, 
      fechaInicio: '10/05/2026', 
      estado: 'Crecimiento',
      rendimientoEstimado: '12 Toneladas' 
    },
    { 
      id: 2, 
      cultivo: 'Tomate', 
      terreno: 'Culiacán Sur', 
      hectareas: 5, 
      fechaInicio: '05/05/2026', 
      estado: 'Floración',
      rendimientoEstimado: '40 Toneladas' 
    }
  ];

  return (
    <div className="siembras-container">
      <h2 className="view-title">Monitoreo de Siembras</h2>
      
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
          <button className="add-card">+</button>
        </div>

        {siembraSeleccionada && (
          <div className="detalles-box">
            <div className="detalles-header">
              {siembraSeleccionada.terreno} - {siembraSeleccionada.cultivo}
            </div>
            <div className="detalles-banner">ESTADO ACTUAL</div>
            <div className="detalles-body">
              <div className="detalles-row">
                <div className="detalle-item">
                  <strong>Área</strong>
                  <p>{siembraSeleccionada.hectareas} Hectareas</p>
                </div>
                <div className="detalle-item">
                  <strong>Inicio</strong>
                  <p>{siembraSeleccionada.fechaInicio}</p>
                </div>
              </div>
              
              <div className="info-seccion">
                <strong>Rendimiento Estimado</strong>
                <p className="info-dato">{siembraSeleccionada.rendimientoEstimado}</p>
                <span className="badge-estado">{siembraSeleccionada.estado}</span>
              </div>

              <div className="detalles-actions">
                <button className="btn-action">Registrar Imprevisto</button>
                <button className="btn-delete">Finalizar Siembra</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}