import { useState, useEffect } from 'react';
import {
    PieChart, Pie, Cell,
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
    LineChart, Line
} from 'recharts';
import './Estadisticas.css';

export default function DashboardEstadisticas() {
    // Asumimos el ID del usuario actual (puedes cambiarlo a dinámico con props o Context)
    const ID_USUARIO = 1;

    const [loading, setLoading] = useState(true);
    const [operativas, setOperativas] = useState({ aprovechamiento: [], diversificacion: [], alertasClimaticas: [] });
    const [proyecciones, setProyecciones] = useState([]);
    const [mercado, setMercado] = useState([]);

    // Colores para las gráficas
    const COLORES_PIE = ['#2e7d32', '#e0e0e0']; // Verde para ocupado, Gris para libre

    // Formateador de moneda MXN
    const formatoDinero = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });

    useEffect(() => {
        // Hacemos las 3 peticiones al mismo tiempo para que cargue más rápido
        Promise.all([
            fetch(`http://localhost:5000/api/estadisticas/operativas/${ID_USUARIO}`).then(res => res.json()),
            fetch(`http://localhost:5000/api/estadisticas/proyecciones/${ID_USUARIO}`).then(res => res.json()),
            fetch(`http://localhost:5000/api/estadisticas/mercado/${ID_USUARIO}`).then(res => res.json())
        ])
            .then(([dataOperativas, dataProyecciones, dataMercado]) => {
                setOperativas(dataOperativas);
                setProyecciones(dataProyecciones);
                setMercado(dataMercado);
                setLoading(false);
            })
            .catch(err => console.error("Error cargando estadísticas:", err));
    }, []);

    if (loading) return <div className="loading-state">Calculando proyecciones de HectaGest...</div>;

    return (
        <div className="dashboard-container">
            <h2 className="view-title">Dashboard Analítico</h2>

            {/* ==========================================
                MÓDULO 1: ESTADÍSTICAS OPERATIVAS
            ========================================== */}
            <div className="section-block">
                <h3 className="section-title">1. Mi Finca (Operatividad)</h3>
                <div className="grid-3-cols">

                    {/* Gráfica de Dona: Aprovechamiento */}
                    <div className="stat-card">
                        <h4>Aprovechamiento de Tierra</h4>
                        <div style={{ height: '200px' }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={operativas.aprovechamiento}
                                        innerRadius={60} outerRadius={80}
                                        paddingAngle={5} dataKey="value"
                                    >
                                        {operativas.aprovechamiento.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORES_PIE[index % COLORES_PIE.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip formatter={(value) => `${value} Hectáreas`} />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Gráfica de Barras: Diversificación */}
                    <div className="stat-card">
                        <h4>Cultivos Activos</h4>
                        <div style={{ height: '200px' }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={operativas.diversificacion}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis dataKey="name" />
                                    <Tooltip formatter={(value) => `${value} Hectáreas`} />
                                    <Bar dataKey="value" fill="#2e7d32" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Alertas de Riesgo Climático */}
                    <div className="stat-card">
                        <h4>Riesgo Climático</h4>
                        <div className="alertas-list">
                            {operativas.alertasClimaticas.length === 0 && <p>No hay cultivos activos.</p>}
                            {operativas.alertasClimaticas.map((alerta, idx) => (
                                <div key={idx} className={`alerta-item riesgo-${alerta.riesgo.toLowerCase()}`}>
                                    <div className="alerta-info">
                                        <strong>{alerta.cultivo}</strong>
                                        <span>en {alerta.terreno}</span>
                                    </div>
                                    <div className="alerta-badge">{alerta.riesgo}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* ==========================================
                MÓDULO 2: PROYECCIÓN DE COSECHA
            ========================================== */}
            <div className="section-block">
                <h3 className="section-title">2. Proyección de Cosechas</h3>
                <div className="proyecciones-grid">
                    {proyecciones.map((proy) => (
                        <div key={proy.idSiembra} className="proyeccion-card">
                            <div className="proy-header">
                                <h4>{proy.cultivo} <span className="terreno-tag">{proy.terreno}</span></h4>
                                <div className="volumen-tag">{proy.volumenEsperadoTon} Toneladas</div>
                            </div>

                            <div className="proy-timeline">
                                <div className="timeline-labels">
                                    <span>Sembrado: {proy.fechaSiembra}</span>
                                    <span>Estimado: {proy.fechaEstimadaMin}</span>
                                </div>
                                <div className="progress-bar-bg">
                                    <div
                                        className="progress-bar-fill"
                                        style={{ width: `${proy.porcentajeProgreso}%` }}
                                    ></div>
                                </div>
                                <div className="timeline-status">
                                    Días transcurridos: <strong>{proy.diasTranscurridos}</strong> | Faltan aprox: <strong>{proy.diasFaltantes} días</strong>
                                </div>
                            </div>
                        </div>
                    ))}
                    {proyecciones.length === 0 && <p>No tienes siembras activas para proyectar.</p>}
                </div>
            </div>

            {/* ==========================================
                MÓDULO 3: INTELIGENCIA DE MERCADO
            ========================================== */}
            <div className="section-block">
                <h3 className="section-title">3. Inteligencia de Mercado (SNIIM)</h3>
                {mercado.map((mer, idx) => (
                    <div key={idx} className="mercado-card">
                        <div className="mercado-header">
                            <div className="mercado-main-info">
                                <h4>Proyección Financiera: {mer.cultivo}</h4>
                                <p>Ingreso Bruto Estimado Hoy</p>
                                <h2 className="ingreso-total">{formatoDinero.format(mer.ingresoBrutoEstimadoMXN)}</h2>
                            </div>
                            <div className="mercado-stats-mini">
                                <div>Volumen: <strong>{mer.volumenEstimadoTon} Ton</strong></div>
                                <div>Promedio Nacional: <strong>{formatoDinero.format(mer.precioPromedioMercadoKg)} / Kg</strong></div>
                            </div>
                        </div>

                        <div className="mercado-body grid-2-cols">
                            {/* Volatilidad */}
                            <div className="grafica-volatilidad">
                                <h5>Volatilidad del Precio (Últimos 15 días)</h5>
                                <div style={{ height: '200px' }}>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <LineChart data={mer.graficaVolatilidad}>
                                            <CartesianGrid strokeDasharray="3 3" />
                                            <XAxis dataKey="fecha" tick={{fontSize: 12}} />
                                            <YAxis domain={['auto', 'auto']} tickFormatter={(tick) => `$${tick}`} />
                                            <Tooltip formatter={(value) => formatoDinero.format(value)} />
                                            <Line type="monotone" dataKey="frec" name="Frecuente" stroke="#2e7d32" strokeWidth={3} dot={false} />
                                            <Line type="monotone" dataKey="min" name="Mínimo" stroke="#1976d2" dot={false} />
                                            <Line type="monotone" dataKey="max" name="Máximo" stroke="#d32f2f" dot={false} />
                                        </LineChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>

                            {/* Top Destinos */}
                            <div className="top-destinos">
                                <h5>Mejores Mercados (Hoy)</h5>
                                <ul>
                                    {mer.topMercados.map((destino, dIdx) => (
                                        <li key={dIdx}>
                                            <div className="destino-nombre">
                                                <strong>{destino.estado}</strong>
                                                <span>{destino.mercado}</span>
                                            </div>
                                            <div className="destino-precio">
                                                {formatoDinero.format(destino.precioKg)} <small>/kg</small>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </div>
                ))}
                {mercado.length === 0 && <p>Registra siembras para ver inteligencia de mercado.</p>}
            </div>

        </div>
    );
}