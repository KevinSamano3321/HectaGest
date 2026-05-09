namespace Backend;

using Microsoft.AspNetCore.Mvc;
using Npgsql;
using System;
using System.Collections.Generic;

// --- CONTROLADOR DE CALCULADORA DE RENTABILIDAD ---
[ApiController]
[Route("api/[controller]")]
public class CalculadoraController : ControllerBase
{
    // 1. REGISTRAR UN IMPREVISTO O PÉRDIDA (Plagas, Clima, etc.)
    [HttpPost("imprevistos")]
    public IActionResult RegistrarImprevisto([FromBody] ImprevistoRequest datos)
    {
        try {
            using (var conn = ConexionDB.CrearConexion()) {
                conn.Open();
                string sqlId = "SELECT COALESCE(MAX(idimprevisto), 0) + 1 FROM imprevistos";
                int nuevoId;
                using (var cmdId = new NpgsqlCommand(sqlId, conn)) { nuevoId = Convert.ToInt32(cmdId.ExecuteScalar()); }

                string sql = @"INSERT INTO imprevistos (idimprevisto, idsiembra, tipo_imprevisto, descripcion, perdida_estimada_dinero, fecha_registro) 
                               VALUES (@id, @sid, @tipo, @desc, @perdida, @fec)";
                using (var cmd = new NpgsqlCommand(sql, conn)) {
                    cmd.Parameters.AddWithValue("id", nuevoId);
                    cmd.Parameters.AddWithValue("sid", datos.IdSiembra);
                    cmd.Parameters.AddWithValue("tipo", datos.TipoImprevisto.Trim()); 
                    cmd.Parameters.AddWithValue("desc", datos.Descripcion.Trim());
                    cmd.Parameters.AddWithValue("perdida", datos.PerdidaEstimadaDinero);
                    cmd.Parameters.AddWithValue("fec", DateTime.Parse(datos.Fecha));
                    cmd.ExecuteNonQuery();
                }
            }
            return Ok(new { mensaje = "Imprevisto/Pérdida registrada correctamente." });
        } catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }

    // 2. SIMULADOR DE RENTABILIDAD (Motor Matemático Principal)
    [HttpGet("simulacion/{idSiembra}")]
    public IActionResult SimularGananciaNeta(int idSiembra, [FromQuery] double precioPorKg)
    {
        try {
            using (var conn = ConexionDB.CrearConexion()) {
                conn.Open();

                // A. Obtener Volumen Esperado (Toneladas) desde tu Motor Predictivo
                double volumenTon = 0;
                string sqlVol = @"
                    SELECT t.total_hectareas, 
                           COALESCE(cc.rendimiento_esperado_ha, (SELECT AVG(rendimiento_esperado_ha) FROM comportamiento_cultivo WHERE cultivo_base_id = cb.id_cultivo_base)) as rendimiento
                    FROM siembras s
                    JOIN terrenos t ON s.idterreno = t.idterreno
                    JOIN cultivos_base cb ON s.cultivo_base_id = cb.id_cultivo_base
                    LEFT JOIN comportamiento_cultivo cc ON cc.cultivo_base_id = s.cultivo_base_id AND cc.clima_id = t.clima_id
                    WHERE s.idsiembra = @sid";

                using (var cmdVol = new NpgsqlCommand(sqlVol, conn)) {
                    cmdVol.Parameters.AddWithValue("sid", idSiembra);
                    using (var reader = cmdVol.ExecuteReader()) {
                        if (reader.Read()) {
                            double hectareas = Convert.ToDouble(reader["total_hectareas"]);
                            double rendimiento = reader["rendimiento"] != DBNull.Value ? Convert.ToDouble(reader["rendimiento"]) : 0;
                            volumenTon = hectareas * rendimiento;
                        }
                    }
                }

                // B. Sumar Gastos Operativos Normales (Fertilizantes, Mano de Obra, etc.)
                double totalGastos = 0;
                string sqlGastos = "SELECT COALESCE(SUM(monto), 0) FROM gastos WHERE idsiembra = @sid";
                using (var cmdG = new NpgsqlCommand(sqlGastos, conn)) {
                    cmdG.Parameters.AddWithValue("sid", idSiembra);
                    totalGastos = Convert.ToDouble(cmdG.ExecuteScalar());
                }

                // C. Sumar Pérdidas por Plagas o Imprevistos
                double totalPerdidas = 0;
                var listaImprevistos = new List<object>();
                string sqlImp = "SELECT idimprevisto, tipo_imprevisto, descripcion, perdida_estimada_dinero, TO_CHAR(fecha_registro, 'DD/MM/YYYY') as fecha FROM imprevistos WHERE idsiembra = @sid ORDER BY fecha_registro DESC";
                using (var cmdImp = new NpgsqlCommand(sqlImp, conn)) {
                    cmdImp.Parameters.AddWithValue("sid", idSiembra);
                    using (var readerImp = cmdImp.ExecuteReader()) {
                        while (readerImp.Read()) {
                            double perdida = Convert.ToDouble(readerImp["perdida_estimada_dinero"]);
                            totalPerdidas += perdida;
                            listaImprevistos.Add(new {
                                id = readerImp["idimprevisto"],
                                tipo = readerImp["tipo_imprevisto"].ToString(),
                                descripcion = readerImp["descripcion"].ToString(),
                                perdida = perdida,
                                fecha = readerImp["fecha"].ToString()
                            });
                        }
                    }
                }

                // D. Matemática Financiera Final (El escenario "What-If" del usuario)
                double ingresosBrutos = (volumenTon * 1000) * precioPorKg; // Pasamos Toneladas a Kilos y multiplicamos por el precio del usuario
                double gananciaNeta = ingresosBrutos - totalGastos - totalPerdidas;
                
                // Calculamos el Margen de Utilidad (%)
                double margen = ingresosBrutos > 0 ? (gananciaNeta / ingresosBrutos) * 100 : 0;

                return Ok(new {
                    volumenEsperadoTon = Math.Round(volumenTon, 2),
                    precioPorKgSimulado = precioPorKg,
                    ingresosBrutosEstimados = Math.Round(ingresosBrutos, 2),
                    totalGastosOperativos = Math.Round(totalGastos, 2),
                    totalPerdidasImprevistos = Math.Round(totalPerdidas, 2),
                    gananciaNetaFinal = Math.Round(gananciaNeta, 2),
                    margenUtilidadPorcentaje = Math.Round(margen, 2),
                    historialImprevistos = listaImprevistos // Para que los listes en una tablita roja en React
                });
            }
        } catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }
}

// MODELO DE REQUEST (Puedes ponerlo al final del mismo archivo)
public class ImprevistoRequest {
    public int IdSiembra { get; set; }
    public string TipoImprevisto { get; set; } = string.Empty; 
    public string Descripcion { get; set; } = string.Empty;
    public double PerdidaEstimadaDinero { get; set; }
    public string Fecha { get; set; } = string.Empty;
}