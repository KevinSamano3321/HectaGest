import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import './ConsultarPrecios.css';

export default function ConsultarPrecios() {
    const [productos, setProductos] = useState([]);
    const [productoSeleccionado, setProductoSeleccionado] = useState('');
    const [preciosRecientes, setPreciosRecientes] = useState([]);

    // Estados para los Filtros en Cascada
    const [filtroPresentacion, setFiltroPresentacion] = useState('');
    const [filtroOrigen, setFiltroOrigen] = useState('');
    const [filtroDestino, setFiltroDestino] = useState('');

    // Estados para el Modal de Historial
    const [mostrarHistorial, setMostrarHistorial] = useState(false);
    const [datosHistorial, setDatosHistorial] = useState([]);
    const [filtrosHistorial, setFiltrosHistorial] = useState({
        origen: '',
        destino: '',
        fechaInicio: '',
        fechaFin: ''
    });

    // 1. Cargar lista de productos al montar el componente
    useEffect(() => {
        fetch('http://localhost:5000/api/precios/productos')
            .then(res => res.json())
            .then(data => setProductos(data))
            .catch(err => console.error("Error cargando productos:", err));
    }, []);

    // 2. Buscar últimos registros al seleccionar un producto
    const buscarPreciosRecientes = (productoId) => {
        setProductoSeleccionado(productoId);
        // Limpiamos los filtros secundarios al cambiar de producto
        setFiltroPresentacion('');
        setFiltroOrigen('');
        setFiltroDestino('');

        fetch(`http://localhost:5000/api/precios/resumen-semanal/${productoId}`)
            .then(res => res.json())
            .then(data => setPreciosRecientes(data))
            .catch(err => console.error("Error cargando resumen:", err));
    };

    // 3. Extraer opciones dinámicas basadas en los otros filtros activos (Cross-Filtering)
    const presentacionesDisponibles = [...new Set(preciosRecientes
        .filter(p => (filtroOrigen === '' || p.origen === filtroOrigen) &&
            (filtroDestino === '' || p.destino === filtroDestino))
        .map(p => p.presentacion)
    )].sort();

    const origenesDisponibles = [...new Set(preciosRecientes
        .filter(p => (filtroPresentacion === '' || p.presentacion === filtroPresentacion) &&
            (filtroDestino === '' || p.destino === filtroDestino))
        .map(p => p.origen)
    )].sort();

    const destinosDisponibles = [...new Set(preciosRecientes
        .filter(p => (filtroPresentacion === '' || p.presentacion === filtroPresentacion) &&
            (filtroOrigen === '' || p.origen === filtroOrigen))
        .map(p => p.destino)
    )].sort();

    // 3.5 Limpieza automática de "callejones sin salida"
    useEffect(() => {
        // Si el filtro actual ya no está en la lista de disponibles, lo reseteamos
        const presValidas = preciosRecientes.filter(p => (filtroOrigen === '' || p.origen === filtroOrigen) && (filtroDestino === '' || p.destino === filtroDestino)).map(p => p.presentacion);
        if (filtroPresentacion && !presValidas.includes(filtroPresentacion)) setFiltroPresentacion('');

        const origValidos = preciosRecientes.filter(p => (filtroPresentacion === '' || p.presentacion === filtroPresentacion) && (filtroDestino === '' || p.destino === filtroDestino)).map(p => p.origen);
        if (filtroOrigen && !origValidos.includes(filtroOrigen)) setFiltroOrigen('');

        const destValidos = preciosRecientes.filter(p => (filtroPresentacion === '' || p.presentacion === filtroPresentacion) && (filtroOrigen === '' || p.origen === filtroOrigen)).map(p => p.destino);
        if (filtroDestino && !destValidos.includes(filtroDestino)) setFiltroDestino('');
    }, [filtroPresentacion, filtroOrigen, filtroDestino, preciosRecientes]);

    // 4. Filtrar las tarjetas finales que se muestran en pantalla
    const datosFiltrados = preciosRecientes.filter(precio => {
        return (filtroPresentacion === '' || precio.presentacion === filtroPresentacion) &&
            (filtroOrigen === '' || precio.origen === filtroOrigen) &&
            (filtroDestino === '' || precio.destino === filtroDestino);
    });

    // 5. Abrir Modal y cargar datos del historial completo
    const abrirHistorial = (precioBase) => {
        setFiltrosHistorial({
            origen: precioBase.origen,
            destino: precioBase.destino,
            fechaInicio: '',
            fechaFin: ''
        });

        const url = `http://localhost:5000/api/precios/historial/${productoSeleccionado}?origen=${encodeURIComponent(precioBase.origen)}&destino=${encodeURIComponent(precioBase.destino)}`;

        fetch(url)
            .then(res => res.json())
            .then(data => {
                setDatosHistorial(data);
                setMostrarHistorial(true);
            })
            .catch(err => console.error("Error cargando historial:", err));
    };

    // Filtrado de fechas dentro del modal
    const datosHistorialFiltrados = datosHistorial.filter(dato => {
        if (!filtrosHistorial.fechaInicio && !filtrosHistorial.fechaFin) return true;

        // Convertimos "DD/MM/YYYY" a formato Date de JS para comparar
        const [dia, mes, anio] = dato.fecha.split('/');
        const fechaDato = new Date(anio, mes - 1, dia);

        const fechaIni = filtrosHistorial.fechaInicio ? new Date(filtrosHistorial.fechaInicio) : new Date('2000-01-01');
        const fechaFin = filtrosHistorial.fechaFin ? new Date(filtrosHistorial.fechaFin) : new Date('2100-01-01');

        return fechaDato >= fechaIni && fechaDato <= fechaFin;
    });

    return (
        <div className="precios-container">
            <h2 className="view-title">Mercado y Precios SNIIM</h2>

            {/* BARRA DE FILTROS INTELIGENTE */}
            <div className="filtros-top" style={{ flexWrap: 'wrap' }}>
                <div className="input-group" style={{ minWidth: '250px' }}>
                    <label>Seleccionar Cultivo</label>
                    <select
                        value={productoSeleccionado}
                        onChange={(e) => buscarPreciosRecientes(e.target.value)}
                    >
                        <option value="">-- Elige un producto --</option>
                        {productos.map(p => (
                            <option key={p.id} value={p.id}>{p.nombre}</option>
                        ))}
                    </select>
                </div>

                {productoSeleccionado && preciosRecientes.length > 0 && (
                    <>
                        <div className="input-group">
                            <label>Presentación</label>
                            <select value={filtroPresentacion} onChange={(e) => setFiltroPresentacion(e.target.value)}>
                                <option value="">Todas</option>
                                {presentacionesDisponibles.map(pres => (
                                    <option key={pres} value={pres}>{pres}</option>
                                ))}
                            </select>
                        </div>
                        <div className="input-group">
                            <label>Estado Origen</label>
                            <select value={filtroOrigen} onChange={(e) => setFiltroOrigen(e.target.value)}>
                                <option value="">Todos</option>
                                {origenesDisponibles.map(ori => (
                                    <option key={ori} value={ori}>{ori}</option>
                                ))}
                            </select>
                        </div>
                        <div className="input-group">
                            <label>Mercado Destino</label>
                            <select value={filtroDestino} onChange={(e) => setFiltroDestino(e.target.value)}>
                                <option value="">Todos</option>
                                {destinosDisponibles.map(dest => (
                                    <option key={dest} value={dest}>{dest}</option>
                                ))}
                            </select>
                        </div>
                    </>
                )}
            </div>

            {/* TARJETAS DE RESULTADOS */}
            {productoSeleccionado && (
                <>
                    <h3 style={{ color: '#2e7d32', marginBottom: '15px' }}>
                        Resultados encontrados: {datosFiltrados.length}
                    </h3>

                    {datosFiltrados.length === 0 ? (
                        <div className="empty-state-card">
                            <div className="icon-placeholder">📊</div>
                            <p>No hay datos recientes para los filtros seleccionados.</p>
                        </div>
                    ) : (
                        <div className="precios-grid">
                            {datosFiltrados.map(precio => (
                                <div className="precio-card" key={precio.id}>
                                    <div className="precio-header">
                                        <h4 className="precio-titulo">{precio.presentacion}</h4>
                                        <span className="precio-fecha">{precio.fecha}</span>
                                    </div>

                                    <div className="precio-ruta">
                                        <div>Origen: <strong>{precio.origen}</strong></div>
                                        <div>Destino: <strong>{precio.destino}</strong></div>
                                    </div>

                                    <div className="precio-valor">
                                        ${precio.precio_frec.toFixed(2)}
                                    </div>

                                    <button
                                        className="btn-historial"
                                        onClick={() => abrirHistorial(precio)}
                                    >
                                        Ver Historial Completo
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}

            {/* MODAL HISTORIAL COMPLETO */}
            {mostrarHistorial && (
                <div className="modal-overlay" style={{ zIndex: 4000 }}>
                    <div className="modal-content modal-historial">
                        <h3 style={{ color: '#2e7d32' }}>Historial de Precios</h3>
                        <p style={{ color: '#666', marginTop: '-15px', marginBottom: '20px' }}>
                            De <strong>{filtrosHistorial.origen}</strong> a <strong>{filtrosHistorial.destino}</strong>
                        </p>

                        <div className="filtros-top" style={{ padding: '10px', marginTop: '0', boxShadow: 'none', border: '1px solid #eee' }}>
                            <div className="input-group">
                                <label>Desde</label>
                                <input
                                    type="date"
                                    value={filtrosHistorial.fechaInicio}
                                    onChange={(e) => setFiltrosHistorial({...filtrosHistorial, fechaInicio: e.target.value})}
                                />
                            </div>
                            <div className="input-group">
                                <label>Hasta</label>
                                <input
                                    type="date"
                                    value={filtrosHistorial.fechaFin}
                                    onChange={(e) => setFiltrosHistorial({...filtrosHistorial, fechaFin: e.target.value})}
                                />
                            </div>
                            <button
                                className="btn-modal-cancel"
                                style={{ padding: '12px 20px', width: 'auto' }}
                                onClick={() => setFiltrosHistorial({...filtrosHistorial, fechaInicio: '', fechaFin: ''})}
                            >
                                Limpiar Fechas
                            </button>
                        </div>

                        {/* GRÁFICA DE RECHARTS */}
                        <div style={{ width: '100%', height: '300px', marginTop: '20px', marginBottom: '20px' }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={datosHistorialFiltrados} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="fecha" />
                                    <YAxis domain={['auto', 'auto']} />
                                    <Tooltip formatter={(value) => `$${value}`} />
                                    <Legend />
                                    <Line type="monotone" dataKey="frec" name="Precio Frecuente" stroke="#2e7d32" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 8 }} />
                                    <Line type="monotone" dataKey="min" name="Precio Mínimo" stroke="#1976d2" strokeWidth={2} />
                                    <Line type="monotone" dataKey="max" name="Precio Máximo" stroke="#d32f2f" strokeWidth={2} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>

                        {/* TABLA DE DATOS */}
                        <div style={{ maxHeight: '250px', overflowY: 'auto' }}>
                            <table className="tabla-historial">
                                <thead>
                                <tr>
                                    <th>Fecha</th>
                                    <th>Precio Mínimo</th>
                                    <th>Precio Máximo</th>
                                    <th>Precio Frecuente</th>
                                </tr>
                                </thead>
                                <tbody>
                                {datosHistorialFiltrados.map((dato, index) => (
                                    <tr key={index}>
                                        <td>{dato.fecha}</td>
                                        <td>${dato.min.toFixed(2)}</td>
                                        <td>${dato.max.toFixed(2)}</td>
                                        <td style={{fontWeight: 'bold', color: '#2e7d32'}}>${dato.frec.toFixed(2)}</td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>

                        <button
                            className="btn-modal-ok"
                            onClick={() => setMostrarHistorial(false)}
                            style={{ marginTop: '20px', width: '100%' }}
                        >
                            Cerrar Historial
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}