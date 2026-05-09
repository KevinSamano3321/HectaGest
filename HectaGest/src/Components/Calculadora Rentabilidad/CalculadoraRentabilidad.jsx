import { useState, useEffect } from 'react';
import './Calculadora.css';

export default function CalculadoraRentabilidad() {
    // 1. Usamos EXACTAMENTE tu lógica que sí funciona
    const ID_USUARIO = localStorage.getItem('usuarioId') || 1;

    // Estados de modo
    const [modo, setModo] = useState('siembra'); // 'siembra' o 'manual'

    // Estados de datos
    const [siembras, setSiembras] = useState([]);
    const [siembraId, setSiembraId] = useState('');
    const [precioSimulado, setPrecioSimulado] = useState(15.50);
    const [datosSimulacion, setDatosSimulacion] = useState(null);
    const [loading, setLoading] = useState(false);

    // Estados Modo Cálculo Rápido (Manual)
    const [manual, setManual] = useState({
        hectareas: 1,
        rendimientoHa: 20,
        gastos: 0,
        imprevistos: 0
    });

    const [nuevoImprevisto, setNuevoImprevisto] = useState({
        tipo: 'Plaga',
        descripcion: '',
        monto: '',
        fecha: new Date().toISOString().split('T')[0]
    });

    // 2. CARGA DE SIEMBRAS (Idéntico a tu código funcional)
    useEffect(() => {
        fetch(`http://localhost:5000/api/siembras/${ID_USUARIO}`)
            .then(res => res.json())
            .then(data => {
                setSiembras(data);
                if (data.length > 0) setSiembraId(data[0].id);
            });
    }, []);

    // 3. SIMULACIÓN
    useEffect(() => {
        if (modo === 'siembra') {
            if (!siembraId) return;
            setLoading(true);
            fetch(`http://localhost:5000/api/calculadora/simulacion/${siembraId}?precioPorKg=${precioSimulado}`)
                .then(res => res.json())
                .then(data => {
                    setDatosSimulacion(data);
                    setLoading(false);
                })
                .catch(() => setLoading(false));
        } else {
            // MODO MANUAL: Matemática en tiempo real
            const volumenTon = (parseFloat(manual.hectareas) || 0) * (parseFloat(manual.rendimientoHa) || 0);
            const totalGastos = parseFloat(manual.gastos) || 0;
            const totalPerdidas = parseFloat(manual.imprevistos) || 0;
            const precio = parseFloat(precioSimulado) || 0;

            const ingresosBrutos = (volumenTon * 1000) * precio;
            const gananciaNeta = ingresosBrutos - totalGastos - totalPerdidas;
            const margen = ingresosBrutos > 0 ? (gananciaNeta / ingresosBrutos) * 100 : 0;

            setDatosSimulacion({
                produccionTon: volumenTon,
                ingresosEstimados: ingresosBrutos,
                gastosOperativos: totalGastos,
                perdidasImprevistos: totalPerdidas,
                gananciaNeta: gananciaNeta,
                margenUtilidad: margen,
                historialImprevistos: []
            });
        }
    }, [modo, siembraId, precioSimulado, manual]);

    const registrarImprevisto = async (e) => {
        e.preventDefault();
        if(modo === 'manual') return;

        const payload = {
            IdSiembra: parseInt(siembraId),
            TipoImprevisto: nuevoImprevisto.tipo,
            Descripcion: nuevoImprevisto.descripcion,
            PerdidaEstimadaDinero: parseFloat(nuevoImprevisto.monto),
            Fecha: nuevoImprevisto.fecha
        };

        const res = await fetch('http://localhost:5000/api/calculadora/imprevistos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            alert("Pérdida registrada");
            setNuevoImprevisto({ ...nuevoImprevisto, descripcion: '', monto: '' });
            setPrecioSimulado(prev => parseFloat(prev) + 0.0001);
        }
    };

    const formatoMXN = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });

    return (
        <div className="calculadora-container">
            <h2 className="view-title">Simulador de Ganancia Neta</h2>

            <div className="calc-top-bar">
                <div className="modo-tabs">
                    <button
                        className={`tab-btn ${modo === 'siembra' ? 'active' : ''}`}
                        onClick={() => setModo('siembra')}
                    >
                        🌱 Desde Siembra
                    </button>
                    <button
                        className={`tab-btn ${modo === 'manual' ? 'active' : ''}`}
                        onClick={() => setModo('manual')}
                    >
                        ⚡ Cálculo Rápido Libre
                    </button>
                </div>

                <div className="calc-inputs-container">
                    {modo === 'siembra' && (
                        <div className="input-group">
                            <label>Seleccionar Siembra Activa</label>
                            <select value={siembraId} onChange={(e) => setSiembraId(e.target.value)}>
                                <option value="">-- Elige una siembra --</option>
                                {siembras.map(s => <option key={s.id} value={s.id}>{s.cultivo} - {s.nombre_terreno}</option>)}
                            </select>
                        </div>
                    )}

                    {modo === 'manual' && (
                        <div className="manual-inputs-row">
                            <div className="input-group">
                                <label>Hectáreas</label>
                                <input
                                    type="number" step="0.1" value={manual.hectareas}
                                    onChange={(e) => setManual({...manual, hectareas: e.target.value})}
                                />
                            </div>
                            <div className="input-group">
                                <label>Rendimiento (Ton/Ha)</label>
                                <input
                                    type="number" step="0.5" value={manual.rendimientoHa}
                                    onChange={(e) => setManual({...manual, rendimientoHa: e.target.value})}
                                />
                            </div>
                        </div>
                    )}

                    <div className="input-group slider-group">
                        <label>Precio Venta Simulado ($/Kg)</label>
                        <div className="slider-container">
                            <input
                                type="range" min="1" max="150" step="0.5"
                                value={precioSimulado}
                                onChange={(e) => setPrecioSimulado(e.target.value)}
                            />
                            <span className="precio-badge">{formatoMXN.format(precioSimulado)}</span>
                        </div>
                    </div>
                </div>
            </div>

            {datosSimulacion && (
                <div className="calc-main-grid">
                    <div className="resumen-financiero">
                        <div className="card-principal-neta">
                            <span>{modo === 'manual' ? 'Ganancia Neta (Simulación Libre)' : 'Ganancia Neta Estimada'}</span>
                            <h1 className={(datosSimulacion.gananciaNetaFinal || datosSimulacion.gananciaNeta) < 0 ? 'negativo' : 'positivo'}>
                                {formatoMXN.format(datosSimulacion.gananciaNetaFinal || datosSimulacion.gananciaNeta)}
                            </h1>
                            <div className="margen-tag">Margen: {parseFloat(datosSimulacion.margenUtilidadPorcentaje || datosSimulacion.margenUtilidad).toFixed(2)}%</div>
                        </div>

                        <div className="mini-stats-grid">
                            <div className="mini-card">
                                <strong>Ingresos Brutos</strong>
                                <p>{formatoMXN.format(datosSimulacion.ingresosBrutosEstimados || datosSimulacion.ingresosEstimados)}</p>
                            </div>
                            <div className="mini-card">
                                <strong>Gastos Operativos</strong>
                                <p className="gasto-text">-{formatoMXN.format(datosSimulacion.totalGastosOperativos || datosSimulacion.gastosOperativos)}</p>
                            </div>
                            <div className="mini-card">
                                <strong>Total Imprevistos</strong>
                                <p className="error-text">-{formatoMXN.format(datosSimulacion.totalPerdidasImprevistos || datosSimulacion.perdidasImprevistos)}</p>
                            </div>
                            <div className="mini-card">
                                <strong>Producción Total</strong>
                                <p>{parseFloat(datosSimulacion.volumenEsperadoTon || datosSimulacion.produccionTon).toFixed(2)} Ton</p>
                            </div>
                        </div>
                    </div>

                    <div className="registro-imprevistos">
                        {modo === 'siembra' ? (
                            <>
                                <div className="form-card">
                                    <h4>Registrar Pérdida o Plaga</h4>
                                    <form onSubmit={registrarImprevisto}>
                                        <select value={nuevoImprevisto.tipo} onChange={(e) => setNuevoImprevisto({...nuevoImprevisto, tipo: e.target.value})}>
                                            <option value="Plaga">Plaga</option>
                                            <option value="Clima">Desastre Climático</option>
                                            <option value="Logistica">Problema Logístico</option>
                                            <option value="Otro">Otro</option>
                                        </select>
                                        <input
                                            type="text" placeholder="Descripción (ej. Pulgón)"
                                            value={nuevoImprevisto.descripcion} required
                                            onChange={(e) => setNuevoImprevisto({...nuevoImprevisto, descripcion: e.target.value})}
                                        />
                                        <input
                                            type="number" placeholder="Monto perdido ($)"
                                            value={nuevoImprevisto.monto} required
                                            onChange={(e) => setNuevoImprevisto({...nuevoImprevisto, monto: e.target.value})}
                                        />
                                        <button type="submit" className="btn-add-imprevisto">Guardar Registro</button>
                                    </form>
                                </div>

                                <div className="historial-imprevistos">
                                    <h5>Historial de Incidentes</h5>
                                    {datosSimulacion.historialImprevistos && datosSimulacion.historialImprevistos.map((imp, idx) => (
                                        <div key={imp.id || idx} className="imp-row">
                                            <div className="imp-info">
                                                <strong>{imp.tipo}</strong>
                                                <small>{imp.fecha}</small>
                                                <p>{imp.descripcion}</p>
                                            </div>
                                            {/* Manejo seguro por si el backend manda 'perdida' o 'monto' */}
                                            <div className="imp-monto">-{formatoMXN.format(imp.monto || imp.perdida || 0)}</div>
                                        </div>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <div className="form-card manual-form-card">
                                <h4>Costos (Cálculo Rápido)</h4>
                                <p style={{fontSize: '0.85rem', color: '#666', marginBottom: '15px'}}>Estos datos no se guardarán.</p>
                                <div className="input-group">
                                    <label>Gastos Operativos ($)</label>
                                    <input
                                        type="number"
                                        value={manual.gastos || ''}
                                        onChange={(e) => setManual({...manual, gastos: e.target.value})}
                                    />
                                </div>
                                <div className="input-group" style={{marginTop: '15px'}}>
                                    <label>Simular Imprevistos ($)</label>
                                    <input
                                        type="number"
                                        value={manual.imprevistos || ''}
                                        onChange={(e) => setManual({...manual, imprevistos: e.target.value})}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}