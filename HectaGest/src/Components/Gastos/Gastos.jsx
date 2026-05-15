import { useState, useEffect, useCallback } from 'react';
import './Gastos.css';

export default function Gastos() {
    const [siembras, setSiembras] = useState([]);
    const [siembraSeleccionada, setSiembraSeleccionada] = useState(null);
    const [listaGastos, setListaGastos] = useState([]);
    const [nuevoGasto, setNuevoGasto] = useState({ 
        concepto: '', 
        monto: '', 
        fecha: new Date().toISOString().split('T')[0] 
    });
    
    const [gastoEditando, setGastoEditando] = useState(null); 

    // Estados para la Ventana Emergente (Modal)
    const [mostrarModal, setMostrarModal] = useState(false);
    const [idGastoABorrar, setIdGastoABorrar] = useState(null);

    const [precioMercado, setPrecioMercado] = useState(0);
    const [ingresoBruto, setIngresoBruto] = useState(0);

    const idUsuario = localStorage.getItem('usuarioId');

    useEffect(() => {
        fetch(`http://localhost:5000/api/siembras/${idUsuario}`)
            .then(res => res.json())
            .then(data => setSiembras(Array.isArray(data) ? data : []));
    }, [idUsuario]);

    const cargarDatosFinancieros = useCallback(async (idSiembra) => {
        if (!idSiembra) return;
        const s = siembras.find(x => x.id === parseInt(idSiembra));
        setSiembraSeleccionada(s);

        try {
            // Se usa "Gastos" para coincidir con el GastosController en C#
            const resG = await fetch(`http://localhost:5000/api/Gastos/${idSiembra}`);
            const dataG = await resG.json();
            setListaGastos(Array.isArray(dataG) ? dataG : []);

            const resM = await fetch(`http://localhost:5000/api/estadisticas/mercado/${idUsuario}`);
            const dataM = await resM.json();
            
            const infoMercado = dataM.find(m => 
                m.cultivo.trim().toLowerCase() === s.cultivo.trim().toLowerCase()
            );
            
            if (infoMercado) {
                setPrecioMercado(infoMercado.precioPromedioMercadoKg || 0);
                const ingresoCalculado = (infoMercado.volumenEstimadoTon * 1000) * infoMercado.precioPromedioMercadoKg;
                setIngresoBruto(ingresoCalculado || 0);
            }
        } catch (err) {
            console.error("Error al sincronizar datos financieros:", err);
        }
    }, [idUsuario, siembras]);

    const guardarGasto = async (e) => {
        e.preventDefault();
        
        // El ID se pasa en la URL para PUT, evitando el error 405
        const url = gastoEditando 
            ? `http://localhost:5000/api/Gastos/${gastoEditando}` 
            : 'http://localhost:5000/api/Gastos';
            
        const method = gastoEditando ? 'PUT' : 'POST';

        const response = await fetch(url, {
            method: method,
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
            cancelarEdicion();
            cargarDatosFinancieros(siembraSeleccionada.id);
        }
    };

    const prepararEdicion = (gasto) => {
        const partes = gasto.fecha.split('/');
        const fechaISO = `${partes[2]}-${partes[1]}-${partes[0]}`;

        setNuevoGasto({
            concepto: gasto.concepto,
            monto: gasto.monto,
            fecha: fechaISO
        });
        setGastoEditando(gasto.id);
    };

    const cancelarEdicion = () => {
        setNuevoGasto({ concepto: '', monto: '', fecha: new Date().toISOString().split('T')[0] });
        setGastoEditando(null);
    };

    // Funciones para el Modal de confirmación
    const abrirModalConfirmacion = (id) => {
        setIdGastoABorrar(id);
        setMostrarModal(true);
    };

    const confirmarBorrado = async () => {
        try {
            const response = await fetch(`http://localhost:5000/api/Gastos/${idGastoABorrar}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                cargarDatosFinancieros(siembraSeleccionada.id);
                if (gastoEditando === idGastoABorrar) cancelarEdicion();
            }
        } catch (error) {
            console.error("Error al borrar registro:", error);
        }
        setMostrarModal(false);
    };

    const totalGastos = listaGastos.reduce((acc, curr) => acc + (curr.monto || 0), 0);
    const utilidadReal = (ingresoBruto || 0) - totalGastos;

    return (
        <div className="gastos-view-container">
            <h2 className="view-title">Gastos y Utilidad</h2>
            
            {mostrarModal && (
                <div className="modal-overlay-gastos">
                    <div className="modal-confirm-card">
                        <h3>¿Eliminar Gasto?</h3>
                        <p>Esta acción no se puede deshacer.</p>
                        <div className="modal-btns-row">
                            <button className="btn-modal-cancel" onClick={() => setMostrarModal(false)}>Cancelar</button>
                            <button className="btn-modal-confirm" onClick={confirmarBorrado}>Eliminar</button>
                        </div>
                    </div>
                </div>
            )}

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
                        
                        <div className="form-actions-container">
                            <button type="submit" className="btn-registrar-gasto">
                                {gastoEditando ? 'ACTUALIZAR' : 'REGISTRAR GASTO'}
                            </button>
                            {gastoEditando && (
                                <button type="button" className="btn-cancel-edit-x" onClick={cancelarEdicion}>✕</button>
                            )}
                        </div>
                    </form>

                    <table className="tabla-gastos-hectagest">
                        <thead>
                            <tr>
                                <th>CONCEPTO</th>
                                <th style={{textAlign: 'center'}}>FECHA</th>
                                <th style={{textAlign: 'right'}}>MONTO</th>
                                <th style={{width: '90px'}}></th>
                            </tr>
                        </thead>
                        <tbody>
                            {listaGastos.map(g => (
                                <tr key={g.id}>
                                    <td>{g.concepto}</td>
                                    <td style={{textAlign: 'center'}}>{g.fecha}</td>
                                    <td style={{textAlign: 'right', fontWeight: 'bold'}}>
                                        ${(g.monto || 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                                    </td>
                                    <td className="acciones-td">
                                        <button className="btn-accion btn-edit" onClick={() => prepararEdicion(g)}>✏️</button>
                                        <button className="btn-accion btn-delete" onClick={() => abrirModalConfirmacion(g.id)}>🗑️</button>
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
                             Basado en precio SNIIM: <strong>${(precioMercado || 0).toFixed(2)}/Kg</strong>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}