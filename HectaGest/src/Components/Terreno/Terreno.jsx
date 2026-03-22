import { useState } from 'react';
import './Terreno.css';

export default function Terreno() {
  const [terrenoSeleccionado, setTerrenoSeleccionado] = useState(null);

  const listaTerrenos = [
    { 
      id: 1, 
      nombre: 'Navolato', 
      hectareas: 18.6, 
      largo: 500, 
      ancho: 372,
      mapaUrl: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d57963.92341908615!2d-107.72979269999999!3d24.76991585!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x869631341ed052f7%3A0x6739958992e5414d!2sNavolato%2C%20Sin.!5e0!3m2!1ses-419!2smx!4v1711135000000!5m2!1ses-419!2smx"
    },
    { 
      id: 2, 
      nombre: 'Culiacán Sur', 
      hectareas: 25.4, 
      largo: 620, 
      ancho: 410,
      mapaUrl: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d116047.47285153205!2d-107.45892557342898!3d24.78135248559635!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x86bcd72776856037%3A0xc356f937217983c2!2sCuliac%C3%A1n%20Rosales%2C%20Sin.!5e0!3m2!1ses-419!2smx!4v1710500000000"
    }
  ];

  return (
    <div className="terrenos-container">
      <h2 className="view-title">Mis terrenos</h2>
      
      <div className="terrenos-content">
        <div className="terrenos-grid">
          {listaTerrenos.map((t) => (
            <div 
              key={t.id} 
              className={`terreno-card ${terrenoSeleccionado?.id === t.id ? 'active-card' : ''}`}
              onClick={() => setTerrenoSeleccionado(t)}
            >
              {t.nombre}
            </div>
          ))}
          <button className="add-card">+</button>
        </div>

        {terrenoSeleccionado && (
          <div className="detalles-box">
            <div className="detalles-header">{terrenoSeleccionado.nombre}</div>
            <div className="detalles-banner">ESPECIFICACIONES TÉCNICAS</div>
            
            <div className="detalles-body">
              <div className="data-group">
                <strong>TOTAL DE HECTÁREAS</strong>
                <p>{terrenoSeleccionado.hectareas} Hectareas</p>
              </div>

              <div className="detalles-row">
                <div className="detalle-item">
                  <strong>LARGO</strong>
                  <p>{terrenoSeleccionado.largo} m</p>
                </div>
                <div className="detalle-item">
                  <strong>ANCHO</strong>
                  <p>{terrenoSeleccionado.ancho} m</p>
                </div>
              </div>
              
              <div className="mapa-container">
                <strong>UBICACIÓN GEOGRÁFICA</strong>
                <div className="map-frame">
                  <iframe 
                    src={terrenoSeleccionado.mapaUrl}
                    width="100%" 
                    height="150" 
                    style={{ border: 0, borderRadius: '10px' }} 
                    allowFullScreen="" 
                    loading="lazy"
                  ></iframe>
                </div>
              </div>

              <div className="detalles-actions">
                <button className="btn-action">Agregar Imprevisto</button>
                <button className="btn-delete">Eliminar Terreno</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}