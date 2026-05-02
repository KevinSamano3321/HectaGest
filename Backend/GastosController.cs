using Microsoft.AspNetCore.Mvc;
using Npgsql;
using System;
using System.Collections.Generic;

[ApiController]
[Route("api/[controller]")]
public class GastosController : ControllerBase
{
    [HttpGet("{idSiembra}")]
    public IActionResult GetGastos(int idSiembra)
    {
        try {
            var lista = new List<object>();
            using (var conn = ConexionDB.CrearConexion()) {
                conn.Open();
                string sql = @"SELECT idgasto, concepto, monto, 
                               TO_CHAR(fecha_gasto, 'DD/MM/YYYY') as fechaTexto 
                               FROM gastos WHERE idsiembra = @sid 
                               ORDER BY fecha_gasto DESC, idgasto DESC";
                using (var cmd = new NpgsqlCommand(sql, conn)) {
                    cmd.Parameters.AddWithValue("sid", idSiembra);
                    using (var reader = cmd.ExecuteReader()) {
                        while (reader.Read()) {
                            lista.Add(new {
                                id = Convert.ToInt32(reader["idgasto"]),
                                concepto = reader["concepto"].ToString(),
                                monto = Convert.ToDouble(reader["monto"]),
                                fecha = reader["fechaTexto"].ToString()
                            });
                        }
                    }
                }
            }
            return Ok(lista);
        } catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }

    [HttpPost]
    public IActionResult CrearGasto([FromBody] GastoRequest datos)
    {
        try {
            using (var conn = ConexionDB.CrearConexion()) {
                conn.Open();
                string sqlId = "SELECT COALESCE(MAX(idgasto), 0) + 1 FROM gastos";
                int nuevoId;
                using (var cmdId = new NpgsqlCommand(sqlId, conn)) { nuevoId = Convert.ToInt32(cmdId.ExecuteScalar()); }

                string sql = @"INSERT INTO gastos (idgasto, idsiembra, idusuario, concepto, monto, fecha_gasto) 
                               VALUES (@id, @sid, @uid, @con, @mon, @fec)";
                using (var cmd = new NpgsqlCommand(sql, conn)) {
                    cmd.Parameters.AddWithValue("id", nuevoId);
                    cmd.Parameters.AddWithValue("sid", datos.IdSiembra);
                    cmd.Parameters.AddWithValue("uid", datos.IdUsuario);
                    cmd.Parameters.AddWithValue("con", datos.Concepto.Trim());
                    cmd.Parameters.AddWithValue("mon", datos.Monto);
                    cmd.Parameters.AddWithValue("fec", DateTime.Parse(datos.Fecha));
                    cmd.ExecuteNonQuery();
                }
            }
            return Ok(new { mensaje = "Gasto registrado." });
        } catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }
}

public class GastoRequest {
    public int IdSiembra { get; set; }
    public int IdUsuario { get; set; }
    public string Concepto { get; set; } = string.Empty;
    public decimal Monto { get; set; }
    public string Fecha { get; set; } = string.Empty;
}