import { useState, useEffect } from 'react';
import './Gastos.css';

export default function Gastos() {
    const [siembras, setSiembras] = useState([]);
    const [siembraSeleccionada, setSiembraSeleccionada] = useState(null);
    const [listaGastos, setListaGastos] = useState([]);
    const [nuevoGasto, setNuevoGasto] = useState({ concepto: '', monto: '', fecha: new Date().toISOString().split('T')[0] });
    
    // Estados financieros dinámicos
    const [precioMercado, setPrecioMercado] = useState(0);
    const [ingresoBruto, setIngresoBruto] = useState(0);

    const idUsuario = localStorage.getItem('usuarioId');

    useEffect(() => {
        fetch(`http://localhost:5000/api/siembras/${idUsuario}`)
            .then(res => res.json())
            .then(data => setSiembras(Array.isArray(data) ? data : []));
    }, [idUsuario]);

    const cargarDatosFinancieros = async (idSiembra) => {
    if (!idSiembra) return;
    const s = siembras.find(x => x.id === parseInt(idSiembra));
    setSiembraSeleccionada(s);

    try {
        // 1. Cargar la lista de gastos individuales
        const resG = await fetch(`http://localhost:5000/api/gastos/${idSiembra}`);
        const dataG = await resG.json();
        setListaGastos(Array.isArray(dataG) ? dataG : []);

        // 2. Obtener la inteligencia de mercado (donde viene el ingreso bruto real)
        const resM = await fetch(`http://localhost:5000/api/estadisticas/mercado/${idUsuario}`);
        const dataM = await resM.json();
        
        // Buscamos el cultivo comparando nombres sin espacios y en minúsculas
        const infoMercado = dataM.find(m => 
            m.cultivo.trim().toLowerCase() === s.cultivo.trim().toLowerCase()
        );
        
        if (infoMercado) {
            // Sincronizamos con los nuevos nombres del controlador
            setPrecioMercado(infoMercado.precioPromedioMercadoKg || 0);
            
            // Calculamos el Ingreso Bruto: (Volumen Ton * 1000 * Precio Kg)[cite: 6]
            // Nota: Usamos el cálculo directo para que la suma sea coherente con la tabla de abajo
            const ingresoCalculado = (infoMercado.volumenEstimadoTon * 1000) * infoMercado.precioPromedioMercadoKg;
            setIngresoBruto(ingresoCalculado || 0);
        } else {
            // Respaldo si no hay datos en el SNIIM[cite: 4]
            const rendimientoTon = parseFloat(s.rendimiento_estimado) || 0;
            const precioRespaldo = 15; 
            setPrecioMercado(precioRespaldo);
            setIngresoBruto(rendimientoTon * 1000 * precioRespaldo);
        }
    } catch (err) {
        console.error("Error al sincronizar datos financieros:", err);
    }
};

    const guardarGasto = async (e) => {
        e.preventDefault();
        const response = await fetch('http://localhost:5000/api/gastos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                IdSiembra: parseInt(siembraSeleccionada.id),
                IdUsuario: parseInt(idUsuario),
                Concepto: nuevoGasto.concepto,
                Monto: parseFloat(nuevoGasto.monto),
                Fecha: nuevoGasto.fecha
            })
        });

        if (response.ok) {
            setNuevoGasto({ concepto: '', monto: '', fecha: new Date().toISOString().split('T')[0] });
            cargarDatosFinancieros(siembraSeleccionada.id);
        }
    };

    // Validación para evitar NaN en el total[cite: 3]
    const totalGastos = listaGastos.reduce((acc, curr) => acc + (curr.monto || 0), 0);
    const utilidadReal = (ingresoBruto || 0) - totalGastos;

    return (
        <div className="gastos-view-container">
            <h2 className="view-title">Gastos y Utilidad</h2>
            
            <div className="siembra-selector-card">
                <label>Cultivo a Evaluar:</label>
                <select onChange={(e) => cargarDatosFinancieros(e.target.value)}>
                    <option value="">-- Seleccionar --</option>
                    {siembras.map(s => (
                        <option key={s.id} value={s.id}>{s.cultivo} ({s.nombre_terreno})</option>
                    ))}
                </select>
            </div>

            {siembraSeleccionada && (
                <div className="main-gastos-card">
                    <form onSubmit={guardarGasto} className="gasto-form-grid">
                        <input type="text" placeholder="Concepto de gasto" value={nuevoGasto.concepto} onChange={(e) => setNuevoGasto({...nuevoGasto, concepto: e.target.value})} required />
                        <input type="number" step="0.01" placeholder="Monto ($)" value={nuevoGasto.monto} onChange={(e) => setNuevoGasto({...nuevoGasto, monto: e.target.value})} required />
                        <input type="date" value={nuevoGasto.fecha} onChange={(e) => setNuevoGasto({...nuevoGasto, fecha: e.target.value})} required />
                        <button type="submit" className="btn-registrar-gasto">REGISTRAR GASTO</button>
                    </form>

                    <table className="tabla-gastos-hectagest">
                        <thead>
                            <tr>
                                <th>CONCEPTO</th>
                                <th style={{textAlign: 'center'}}>FECHA</th>
                                <th style={{textAlign: 'right'}}>MONTO</th>
                            </tr>
                        </thead>
                        <tbody>
                            {listaGastos.map(g => (
                                <tr key={g.id}>
                                    <td>{g.concepto}</td>
                                    <td style={{textAlign: 'center'}}>{g.fecha}</td>
                                    {/* Protección contra undefined para evitar pantalla en blanco[cite: 3] */}
                                    <td style={{textAlign: 'right', fontWeight: 'bold'}}>
                                        ${(g.monto || 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    <div className="resumen-utilidad-box">
                        <div className="resumen-linea">
                            <span>Ingreso Estimado (Venta a Mercado):</span>
                            <strong>${(ingresoBruto || 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })}</strong>
                        </div>
                        <div className="resumen-linea">
                            <span>Gastos Operativos Registrados:</span>
                            <strong style={{color: '#d32f2f'}}>- ${(totalGastos || 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })}</strong>
                        </div>
                        <div className="resumen-linea total-final-box">
                            <span>UTILIDAD NETA FINAL:</span>
                            <strong style={{color: utilidadReal >= 0 ? '#2e7d32' : '#b71c1c'}}>
                                ${(utilidadReal || 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                            </strong>
                        </div>
                        <div className="precio-referencia">
                            {/* Protección adicional para toFixed[cite: 3] */}
                             Basado en precio SNIIM: <strong>${(precioMercado || 0).toFixed(2)}/Kg</strong>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}