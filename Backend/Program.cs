using Microsoft.AspNetCore.Mvc;
using Npgsql;
using System.Text.Json.Serialization;
using System;
using System.Collections.Generic;

var builder = WebApplication.CreateBuilder(args);

// Configuracion de CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy("PermitirReact", policy =>
    {
        policy.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod();
    });
});

builder.Services.AddControllers().AddJsonOptions(options => 
{
    options.JsonSerializerOptions.PropertyNameCaseInsensitive = true;
});

var app = builder.Build();

app.UseCors("PermitirReact");
app.MapControllers();

Console.WriteLine("Servidor HectaGest API Online | Puerto 5000");

app.Run();

// --- CONTROLADOR DE LOGIN ---
[ApiController]
[Route("api/[controller]")]
public class LoginController : ControllerBase
{
    [HttpPost]
    public IActionResult Post([FromBody] LoginRequest datos)
    {
        try
        {
            using (var conn = ConexionDB.CrearConexion())
            {
                conn.Open();
                string sql = @"SELECT idusuario, nombre FROM usuarios 
                               WHERE LOWER(correo) = LOWER(@correo) AND contrasena = @pass";
                
                using (var cmd = new NpgsqlCommand(sql, conn))
                {
                    cmd.Parameters.AddWithValue("correo", datos.Correo.Trim());
                    cmd.Parameters.AddWithValue("pass", datos.Password.Trim());

                    using (var reader = cmd.ExecuteReader())
                    {
                        if (reader.Read())
                        {
                            return Ok(new { 
                                id = reader["idusuario"].ToString(), 
                                nombre = reader["nombre"].ToString() 
                            });
                        }
                    }
                }
            }
            return Unauthorized(new { mensaje = "Credenciales incorrectas" });
        }
        catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }
}

// --- CONTROLADOR DE REGISTRO ---
[ApiController]
[Route("api/[controller]")]
public class RegistroController : ControllerBase
{
    [HttpPost]
    public IActionResult Post([FromBody] UsuarioRequest datos)
    {
        try
        {
            using (var conn = ConexionDB.CrearConexion())
            {
                conn.Open();
                string sqlId = "SELECT COALESCE(MAX(idusuario), 0) + 1 FROM usuarios";
                int nuevoId;
                using (var cmdId = new NpgsqlCommand(sqlId, conn)) {
                    nuevoId = Convert.ToInt32(cmdId.ExecuteScalar());
                }

                string sql = @"INSERT INTO usuarios (idusuario, nombre, apellidos, numero_celular, sexo, fecha_nacimiento, correo, contrasena) 
                               VALUES (@id, @nom, @ape, @cel, @sex, @fecha, @correo, @pass)";

                using (var cmd = new NpgsqlCommand(sql, conn))
                {
                    cmd.Parameters.AddWithValue("id", nuevoId);
                    cmd.Parameters.AddWithValue("nom", datos.Nombre.Trim());
                    cmd.Parameters.AddWithValue("ape", datos.Apellidos.Trim());
                    cmd.Parameters.AddWithValue("cel", datos.Numero_celular.Trim());
                    cmd.Parameters.AddWithValue("sex", datos.Sexo.Trim());
                    cmd.Parameters.AddWithValue("fecha", DateTime.Parse(datos.Fecha_nacimiento));
                    cmd.Parameters.AddWithValue("correo", datos.Correo.Trim().ToLower());
                    cmd.Parameters.AddWithValue("pass", datos.Contrasena.Trim());
                    cmd.ExecuteNonQuery();
                }
            }
            return Ok(new { mensaje = "Registro exitoso" });
        }
        catch (Exception) { return BadRequest(new { error = "Error en el registro." }); }
    }
}


// --- CONTROLADOR DE TERRENOS ---
[ApiController]
[Route("api/[controller]")]
public class TerrenosController : ControllerBase 
{
    [HttpGet("{idUsuario}")]
    public IActionResult GetTerrenos(int idUsuario)
    {
        try {
            var lista = new List<object>();
            using (var conn = ConexionDB.CrearConexion()) {
                conn.Open();
                // SE AGREGA clima_id A LA CONSULTA
                string sql = "SELECT idterreno, nombre_terreno, total_hectareas, metros_largo, metros_ancho, ubicacion, ocupado, clima_id FROM terrenos WHERE idusuario = @uid ORDER BY idterreno DESC";
                using (var cmd = new NpgsqlCommand(sql, conn)) {
                    cmd.Parameters.AddWithValue("uid", idUsuario);
                    using (var reader = cmd.ExecuteReader()) {
                        while (reader.Read()) {
                            lista.Add(new {
                                id = Convert.ToInt32(reader["idterreno"]),
                                nombre = reader["nombre_terreno"].ToString(),
                                hectareas = Convert.ToDouble(reader["total_hectareas"]),
                                largo = Convert.ToDouble(reader["metros_largo"]),
                                ancho = Convert.ToDouble(reader["metros_ancho"]),
                                mapaUrl = reader["ubicacion"]?.ToString() ?? "",
                                ocupado = Convert.ToBoolean(reader["ocupado"]),
                                clima_id = reader["clima_id"] != DBNull.Value ? Convert.ToInt32(reader["clima_id"]) : (int?)null
                            });
                        }
                    }
                }
            }
            return Ok(lista);
        } catch (Exception ex) { return BadRequest(ex.Message); }
    }

    [HttpPost]
    public IActionResult CrearTerreno([FromBody] TerrenoRequest datos)
    {
        try {
            using (var conn = ConexionDB.CrearConexion()) {
                conn.Open();
                string sqlId = "SELECT COALESCE(MAX(idterreno), 0) + 1 FROM terrenos";
                int nuevoId;
                using (var cmdId = new NpgsqlCommand(sqlId, conn)) { nuevoId = Convert.ToInt32(cmdId.ExecuteScalar()); }

                // SE AGREGA clima_id AL INSERT
                string sql = @"INSERT INTO terrenos (idterreno, idusuario, nombre_terreno, total_hectareas, metros_largo, metros_ancho, ubicacion, ocupado, clima_id) 
                               VALUES (@id, @uid, @nom, @hect, @largo, @ancho, @ubi, FALSE, @clima)";
                using (var cmd = new NpgsqlCommand(sql, conn)) {
                    cmd.Parameters.AddWithValue("id", nuevoId);
                    cmd.Parameters.AddWithValue("uid", datos.IdUsuario);
                    cmd.Parameters.AddWithValue("nom", datos.Nombre_terreno.Trim());
                    cmd.Parameters.AddWithValue("hect", datos.Total_hectareas);
                    cmd.Parameters.AddWithValue("largo", datos.Metros_largo);
                    cmd.Parameters.AddWithValue("ancho", datos.Metros_ancho);
                    cmd.Parameters.AddWithValue("ubi", datos.Ubicacion ?? "");
                    cmd.Parameters.AddWithValue("clima", datos.ClimaId.HasValue ? (object)datos.ClimaId.Value : DBNull.Value);
                    cmd.ExecuteNonQuery();
                }
            }
            return Ok(new { mensaje = "Terreno registrado correctamente." });
        } catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }

    [HttpPut("{id}")]
    public IActionResult ActualizarTerreno(int id, [FromBody] TerrenoRequest datos)
    {
        try {
            using (var conn = ConexionDB.CrearConexion()) {
                conn.Open();
                // SE AGREGA clima_id AL UPDATE
                string sql = @"UPDATE terrenos SET nombre_terreno = @nom, total_hectareas = @hect, 
                               metros_largo = @largo, metros_ancho = @ancho, ubicacion = @ubi, clima_id = @clima 
                               WHERE idterreno = @id";
                using (var cmd = new NpgsqlCommand(sql, conn)) {
                    cmd.Parameters.AddWithValue("id", id);
                    cmd.Parameters.AddWithValue("nom", datos.Nombre_terreno.Trim());
                    cmd.Parameters.AddWithValue("hect", datos.Total_hectareas);
                    cmd.Parameters.AddWithValue("largo", datos.Metros_largo);
                    cmd.Parameters.AddWithValue("ancho", datos.Metros_ancho);
                    cmd.Parameters.AddWithValue("ubi", datos.Ubicacion ?? "");
                    cmd.Parameters.AddWithValue("clima", datos.ClimaId.HasValue ? (object)datos.ClimaId.Value : DBNull.Value);
                    cmd.ExecuteNonQuery();
                }
            }
            return Ok(new { mensaje = "Terreno actualizado." });
        } catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }

    [HttpDelete("{idTerreno}")]
    public IActionResult EliminarTerreno(int idTerreno)
    {
        // ... (Esta función queda exactamente igual a como la tienes)
        try {
            using (var conn = ConexionDB.CrearConexion()) {
                conn.Open();
                string sqlCheck = "SELECT ocupado FROM terrenos WHERE idterreno = @id";
                using (var cmdCheck = new NpgsqlCommand(sqlCheck, conn)) {
                    cmdCheck.Parameters.AddWithValue("id", idTerreno);
                    bool estaOcupado = Convert.ToBoolean(cmdCheck.ExecuteScalar());
                    if (estaOcupado) return BadRequest(new { mensaje = "No se puede eliminar un terreno con siembra activa." });
                }

                string sqlDel = "DELETE FROM terrenos WHERE idterreno = @id";
                using (var cmdDel = new NpgsqlCommand(sqlDel, conn)) {
                    cmdDel.Parameters.AddWithValue("id", idTerreno);
                    cmdDel.ExecuteNonQuery();
                }
            }
            return Ok(new { mensaje = "Terreno eliminado." });
        } catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }
}

// --- CONTROLADOR DE SIEMBRAS ---
// --- CONTROLADOR DE SIEMBRAS ---
[ApiController]
[Route("api/[controller]")]
public class SiembrasController : ControllerBase
{
    [HttpGet("{idUsuario}")]
    public IActionResult GetSiembras(int idUsuario)
    {
        try {
            var lista = new List<object>();
            using (var conn = ConexionDB.CrearConexion()) {
                conn.Open();
                // MAGIA: Unimos Siembras + Terrenos + Cultivo Base + Comportamiento Agronómico
                string sql = @"
                    SELECT s.idsiembra, cb.nombre_base as cultivo, s.fecha_siembra, t.nombre_terreno, t.total_hectareas,
                           cc.rendimiento_esperado_ha, cc.dias_cosecha_min, cc.dias_cosecha_max
                    FROM siembras s 
                    JOIN terrenos t ON s.idterreno = t.idterreno
                    JOIN cultivos_base cb ON s.cultivo_base_id = cb.id_cultivo_base
                    LEFT JOIN comportamiento_cultivo cc ON cc.cultivo_base_id = s.cultivo_base_id AND cc.clima_id = t.clima_id
                    WHERE t.idusuario = @uid
                    ORDER BY s.fecha_siembra DESC";
                
                using (var cmd = new NpgsqlCommand(sql, conn)) {
                    cmd.Parameters.AddWithValue("uid", idUsuario);
                    using (var reader = cmd.ExecuteReader()) {
                        while (reader.Read()) {
                            DateTime fechaSiembra = Convert.ToDateTime(reader["fecha_siembra"]);
                            double hectareas = Convert.ToDouble(reader["total_hectareas"]);
                            
                            // Extraemos las proyecciones climáticas si existen
                            double rendimientoHa = reader["rendimiento_esperado_ha"] != DBNull.Value ? Convert.ToDouble(reader["rendimiento_esperado_ha"]) : 0;
                            int diasMin = reader["dias_cosecha_min"] != DBNull.Value ? Convert.ToInt32(reader["dias_cosecha_min"]) : 0;
                            int diasMax = reader["dias_cosecha_max"] != DBNull.Value ? Convert.ToInt32(reader["dias_cosecha_max"]) : 0;
                            int diasPromedio = (diasMin + diasMax) / 2;

                            lista.Add(new {
                                id = Convert.ToInt32(reader["idsiembra"]),
                                cultivo = reader["cultivo"].ToString(),
                                fecha_inicio = fechaSiembra.ToString("yyyy-MM-dd"),
                                nombre_terreno = reader["nombre_terreno"].ToString(),
                                hectareas = hectareas,
                                estado = "Crecimiento",
                                // Cálculos predictivos inyectados a React
                                rendimiento_estimado = rendimientoHa > 0 ? (hectareas * rendimientoHa).ToString("0.00") : "N/A",
                                fecha_cosecha = diasPromedio > 0 ? fechaSiembra.AddDays(diasPromedio).ToString("dd/MMM/yyyy") : "N/A"
                            });
                        }
                    }
                }
            }
            return Ok(lista);
        } catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }

    [HttpPost]
    public IActionResult CrearSiembra([FromBody] SiembraRequest datos)
    {
        try {
            using (var conn = ConexionDB.CrearConexion()) {
                conn.Open();
                string sqlId = "SELECT COALESCE(MAX(idsiembra), 0) + 1 FROM siembras";
                int nuevoId;
                using (var cmdId = new NpgsqlCommand(sqlId, conn)) { nuevoId = Convert.ToInt32(cmdId.ExecuteScalar()); }

                // INSERT ACTUALIZADO: Usamos cultivo_base_id. Rellenamos nombre_semilla por obligación de la base de datos.
                string sqlS = "INSERT INTO siembras (idsiembra, idterreno, nombre_semilla, fecha_siembra, cultivo_base_id) VALUES (@id, @tid, 'Cultivo Vinculado', @fecha, @cid)";
                using (var cmdS = new NpgsqlCommand(sqlS, conn)) {
                    cmdS.Parameters.AddWithValue("id", nuevoId);
                    cmdS.Parameters.AddWithValue("tid", datos.IdTerreno);
                    cmdS.Parameters.AddWithValue("fecha", DateTime.Parse(datos.Fecha_siembra));
                    cmdS.Parameters.AddWithValue("cid", datos.CultivoBaseId);
                    cmdS.ExecuteNonQuery();
                }

                // 2. Marcar Terreno como OCUPADO
                string sqlOcupar = "UPDATE terrenos SET ocupado = TRUE WHERE idterreno = @tid";
                using (var cmdO = new NpgsqlCommand(sqlOcupar, conn)) {
                    cmdO.Parameters.AddWithValue("tid", datos.IdTerreno);
                    cmdO.ExecuteNonQuery();
                }
            }
            return Ok(new { mensaje = "Siembra registrada y terreno ocupado." });
        } catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }

    [HttpDelete("{id}")]
    public IActionResult FinalizarSiembra(int id)
    {
        // ... (Esta función queda exactamente igual)
        try {
            using (var conn = ConexionDB.CrearConexion()) {
                conn.Open();
                string sqlT = "SELECT idterreno FROM siembras WHERE idsiembra = @id";
                int idT;
                using (var cmdT = new NpgsqlCommand(sqlT, conn)) { 
                    cmdT.Parameters.AddWithValue("id", id);
                    idT = Convert.ToInt32(cmdT.ExecuteScalar()); 
                }

                string sqlD = "DELETE FROM siembras WHERE idsiembra = @id";
                using (var cmdD = new NpgsqlCommand(sqlD, conn)) {
                    cmdD.Parameters.AddWithValue("id", id);
                    cmdD.ExecuteNonQuery();
                }

                string sqlL = "UPDATE terrenos SET ocupado = FALSE WHERE idterreno = @tid";
                using (var cmdL = new NpgsqlCommand(sqlL, conn)) {
                    cmdL.Parameters.AddWithValue("tid", idT);
                    cmdL.ExecuteNonQuery();
                }
            }
            return Ok(new { mensaje = "Siembra finalizada y terreno liberado." });
        } catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }
}

// --- CONTROLADOR DE PRECIOS SNIIM ---
// --- CONTROLADOR DE PRECIOS SNIIM ---
[ApiController]
[Route("api/[controller]")]
public class PreciosController : ControllerBase
{
    // 1. Obtener la lista de productos para llenar el Select
    [HttpGet("productos")]
    public IActionResult GetProductos()
    {
        try {
            var lista = new List<object>();
            using (var conn = ConexionDB.CrearConexion()) {
                conn.Open();
                string sql = "SELECT id, nombre FROM productos ORDER BY nombre ASC"; 
                using (var cmd = new NpgsqlCommand(sql, conn))
                using (var reader = cmd.ExecuteReader()) {
                    while (reader.Read()) {
                        lista.Add(new {
                            id = Convert.ToInt32(reader["id"]),
                            nombre = reader["nombre"].ToString()
                        });
                    }
                }
            }
            return Ok(lista);
        } catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }

    // 2. Obtener el resumen reciente (últimos datos cargados del producto)
    [HttpGet("resumen-semanal/{productoId}")]
    public IActionResult GetResumenSemanal(int productoId)
    {
        try
        {
            var lista = new List<object>();
            using (var conn = ConexionDB.CrearConexion())
            {
                conn.Open();
                // SOLUCIÓN: CAST a TEXT para evitar que C# intente mapear NaN a Decimal
                string sql = @"
                    SELECT hp.id, 
                           TO_CHAR(hp.fecha_reporte, 'DD/MM/YYYY') as fecha, 
                           CAST(hp.presentacion_kg AS TEXT) as presentacion_kg, 
                           hp.origen_estado, 
                           (d.estado || ' (' || d.nombre_mercado || ')') as destino_completo, 
                           CAST(hp.precio_frec AS float8) as precio_frec
                    FROM historico_precios hp
                    JOIN destinos d ON hp.destino_id = d.id
                    WHERE hp.producto_id = @pid
                    ORDER BY hp.fecha_reporte DESC
                    LIMIT 30";

                using (var cmd = new NpgsqlCommand(sql, conn))
                {
                    cmd.Parameters.AddWithValue("pid", productoId);
                    using (var reader = cmd.ExecuteReader())
                    {
                        while (reader.Read())
                        {
                            string valorPresentacion = reader["presentacion_kg"].ToString();
                            string presentacionFinal;

                            if (string.IsNullOrWhiteSpace(valorPresentacion) || valorPresentacion.ToUpper() == "NAN")
                            {
                                presentacionFinal = "Pieza";
                            }
                            else
                            {
                                presentacionFinal = valorPresentacion + " Kg";
                            }

                            // Evitamos crasheos si algún precio es NaN
                            double precioFrec = 0.0;
                            if (reader["precio_frec"] != DBNull.Value && !double.IsNaN(Convert.ToDouble(reader["precio_frec"]))) {
                                precioFrec = Convert.ToDouble(reader["precio_frec"]);
                            }

                            lista.Add(new {
                                id = Convert.ToInt32(reader["id"]),
                                fecha = reader["fecha"].ToString(),
                                presentacion = presentacionFinal,
                                origen = reader["origen_estado"].ToString(),
                                destino = reader["destino_completo"].ToString(),
                                precio_frec = precioFrec
                            });
                        }
                    }
                }
            }
            return Ok(lista);
        }
        catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }

    // 3. Obtener el historial completo filtrado para la gráfica y la tabla del Modal
    [HttpGet("historial/{productoId}")]
    public IActionResult GetHistorial(int productoId, [FromQuery] string origen, [FromQuery] string destino)
    {
        try
        {
            var lista = new List<object>();
            using (var conn = ConexionDB.CrearConexion())
            {
                conn.Open();
                // SOLUCIÓN: Casteamos los precios a float8 para que sean compatibles con el System.Double de C#
                string sql = @"
                    SELECT TO_CHAR(hp.fecha_reporte, 'DD/MM/YYYY') as fecha, 
                           CAST(hp.precio_min AS float8) as precio_min, 
                           CAST(hp.precio_max AS float8) as precio_max, 
                           CAST(hp.precio_frec AS float8) as precio_frec
                    FROM historico_precios hp
                    JOIN destinos d ON hp.destino_id = d.id
                    WHERE hp.producto_id = @pid 
                      AND hp.origen_estado = @origen 
                      AND (d.estado || ' (' || d.nombre_mercado || ')') = @destino
                    ORDER BY hp.fecha_reporte ASC";

                using (var cmd = new NpgsqlCommand(sql, conn))
                {
                    cmd.Parameters.AddWithValue("pid", productoId);
                    cmd.Parameters.AddWithValue("origen", origen);
                    cmd.Parameters.AddWithValue("destino", destino);

                    using (var reader = cmd.ExecuteReader())
                    {
                        while (reader.Read())
                        {
                            lista.Add(new {
                                fecha = reader["fecha"].ToString(),
                                min = reader["precio_min"] != DBNull.Value && !double.IsNaN(Convert.ToDouble(reader["precio_min"])) ? Convert.ToDouble(reader["precio_min"]) : 0.0,
                                max = reader["precio_max"] != DBNull.Value && !double.IsNaN(Convert.ToDouble(reader["precio_max"])) ? Convert.ToDouble(reader["precio_max"]) : 0.0,
                                frec = reader["precio_frec"] != DBNull.Value && !double.IsNaN(Convert.ToDouble(reader["precio_frec"])) ? Convert.ToDouble(reader["precio_frec"]) : 0.0
                            });
                        }
                    }
                }
            }
            return Ok(lista);
        }
        catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }
}
// --- CONTROLADOR DE ESTADÍSTICAS ---
[ApiController]
[Route("api/[controller]")]
public class EstadisticasController : ControllerBase
{
    [HttpGet("operativas/{idUsuario}")]
    public IActionResult GetEstadisticasOperativas(int idUsuario)
    {
        try
        {
            using (var conn = ConexionDB.CrearConexion())
            {
                conn.Open();

                // 1. Aprovechamiento de Tierra (Hectáreas Libres vs Ocupadas)
                double hectareasLibres = 0;
                double hectareasOcupadas = 0;

                string sqlAprovechamiento = @"
                    SELECT ocupado, SUM(total_hectareas) as total 
                    FROM terrenos 
                    WHERE idusuario = @uid 
                    GROUP BY ocupado";

                using (var cmd = new NpgsqlCommand(sqlAprovechamiento, conn))
                {
                    cmd.Parameters.AddWithValue("uid", idUsuario);
                    using (var reader = cmd.ExecuteReader())
                    {
                        while (reader.Read())
                        {
                            bool estaOcupado = Convert.ToBoolean(reader["ocupado"]);
                            double total = Convert.ToDouble(reader["total"]);
                            if (estaOcupado) hectareasOcupadas = total;
                            else hectareasLibres = total;
                        }
                    }
                }

                // 2. Diversificación de Cultivos (Qué hay sembrado ahorita)
                var diversificacion = new List<object>();
                string sqlDiversificacion = @"
                    SELECT cb.nombre_base as cultivo, SUM(t.total_hectareas) as hectareas
                    FROM siembras s
                    JOIN terrenos t ON s.idterreno = t.idterreno
                    JOIN cultivos_base cb ON s.cultivo_base_id = cb.id_cultivo_base
                    WHERE t.idusuario = @uid AND t.ocupado = TRUE
                    GROUP BY cb.nombre_base";

                using (var cmd = new NpgsqlCommand(sqlDiversificacion, conn))
                {
                    cmd.Parameters.AddWithValue("uid", idUsuario);
                    using (var reader = cmd.ExecuteReader())
                    {
                        while (reader.Read())
                        {
                            diversificacion.Add(new {
                                name = reader["cultivo"].ToString(),
                                value = Convert.ToDouble(reader["hectareas"])
                            });
                        }
                    }
                }

                // 3. Semáforo de Riesgo Climático
                var alertasRiesgo = new List<object>();
                string sqlRiesgo = @"
                    SELECT t.nombre_terreno, cb.nombre_base as cultivo, 
                           cc.es_clima_ideal, cc.nivel_riesgo
                    FROM siembras s
                    JOIN terrenos t ON s.idterreno = t.idterreno
                    JOIN cultivos_base cb ON s.cultivo_base_id = cb.id_cultivo_base
                    LEFT JOIN comportamiento_cultivo cc ON cc.cultivo_base_id = s.cultivo_base_id AND cc.clima_id = t.clima_id
                    WHERE t.idusuario = @uid AND t.ocupado = TRUE";

                using (var cmd = new NpgsqlCommand(sqlRiesgo, conn))
                {
                    cmd.Parameters.AddWithValue("uid", idUsuario);
                    using (var reader = cmd.ExecuteReader())
                    {
                        while (reader.Read())
                        {
                            alertasRiesgo.Add(new {
                                terreno = reader["nombre_terreno"].ToString(),
                                cultivo = reader["cultivo"].ToString(),
                                es_ideal = reader["es_clima_ideal"] != DBNull.Value && Convert.ToBoolean(reader["es_clima_ideal"]),
                                riesgo = reader["nivel_riesgo"] != DBNull.Value ? reader["nivel_riesgo"].ToString() : "Desconocido"
                            });
                        }
                    }
                }

                // Armar la respuesta final con los 3 bloques de datos
                var resultadoFinal = new
                {
                    aprovechamiento = new[]
                    {
                        new { name = "Ocupadas", value = hectareasOcupadas },
                        new { name = "Libres", value = hectareasLibres }
                    },
                    diversificacion = diversificacion,
                    alertasClimaticas = alertasRiesgo
                };

                return Ok(resultadoFinal);
            }
        }
        catch (Exception ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }
    
    // 2. PROYECCIÓN DE COSECHAS (El Motor Predictivo)
// Dentro de EstadisticasController.cs

// 2. PROYECCIÓN DE COSECHAS (El Motor Predictivo)
[HttpGet("proyecciones/{idUsuario}")]
public IActionResult GetProyeccionesCosecha(int idUsuario)
{
    try
    {
        var proyecciones = new List<object>();
        using (var conn = ConexionDB.CrearConexion())
        {
            conn.Open();
            
            // MODIFICACIÓN: Usamos subconsultas (COALESCE) para buscar promedios si no hay cruce exacto
            string sql = @"
                SELECT 
                    s.idsiembra,
                    t.nombre_terreno,
                    cb.nombre_base as cultivo,
                    s.fecha_siembra,
                    COALESCE(cc.dias_cosecha_min, (SELECT AVG(dias_cosecha_min) FROM comportamiento_cultivo WHERE cultivo_base_id = cb.id_cultivo_base)) as dias_min,
                    COALESCE(cc.dias_cosecha_max, (SELECT AVG(dias_cosecha_max) FROM comportamiento_cultivo WHERE cultivo_base_id = cb.id_cultivo_base)) as dias_max,
                    t.total_hectareas,
                    COALESCE(cc.rendimiento_esperado_ha, (SELECT AVG(rendimiento_esperado_ha) FROM comportamiento_cultivo WHERE cultivo_base_id = cb.id_cultivo_base)) as rendimiento,
                    cc.nivel_riesgo
                FROM siembras s
                JOIN terrenos t ON s.idterreno = t.idterreno
                JOIN cultivos_base cb ON s.cultivo_base_id = cb.id_cultivo_base
                LEFT JOIN comportamiento_cultivo cc ON cc.cultivo_base_id = s.cultivo_base_id AND cc.clima_id = t.clima_id
                WHERE t.idusuario = @uid AND t.ocupado = TRUE";

            using (var cmd = new NpgsqlCommand(sql, conn))
            {
                cmd.Parameters.AddWithValue("uid", idUsuario);
                using (var reader = cmd.ExecuteReader())
                {
                    while (reader.Read())
                    {
                        DateTime fechaSiembra = Convert.ToDateTime(reader["fecha_siembra"]);
                        
                        // Extraemos los valores usando los nuevos alias
                        int diasMin = reader["dias_min"] != DBNull.Value ? Convert.ToInt32(reader["dias_min"]) : 0;
                        int diasMax = reader["dias_max"] != DBNull.Value ? Convert.ToInt32(reader["dias_max"]) : 0;
                        double hectareas = Convert.ToDouble(reader["total_hectareas"]);
                        double rendimiento = reader["rendimiento"] != DBNull.Value ? Convert.ToDouble(reader["rendimiento"]) : 0;
                        
                        int diasPromedio = (diasMin + diasMax) / 2;
                        int diasTranscurridos = (DateTime.Now - fechaSiembra).Days;
                        
                        double progreso = 0;
                        if (diasPromedio > 0) 
                        {
                            progreso = Math.Round(((double)diasTranscurridos / diasPromedio) * 100, 1);
                            if (progreso > 100) progreso = 100;
                            if (progreso < 0) progreso = 0;
                        }

                        proyecciones.Add(new {
                            idSiembra = reader["idsiembra"],
                            terreno = reader["nombre_terreno"].ToString(),
                            cultivo = reader["cultivo"].ToString(),
                            fechaSiembra = fechaSiembra.ToString("yyyy-MM-dd"),
                            fechaEstimadaMin = diasMin > 0 ? fechaSiembra.AddDays(diasMin).ToString("dd/MMM/yyyy") : "N/A",
                            fechaEstimadaMax = diasMax > 0 ? fechaSiembra.AddDays(diasMax).ToString("dd/MMM/yyyy") : "N/A",
                            diasTranscurridos = diasTranscurridos,
                            diasFaltantes = (diasPromedio - diasTranscurridos) > 0 ? (diasPromedio - diasTranscurridos) : 0,
                            porcentajeProgreso = progreso,
                            volumenEsperadoTon = Math.Round(hectareas * rendimiento, 2),
                            nivelRiesgo = reader["nivel_riesgo"] != DBNull.Value ? reader["nivel_riesgo"].ToString() : "Promedio General" // Etiqueta nueva
                        });
                    }
                }
            }
        }
        return Ok(proyecciones);
    }
    catch (Exception ex)
    {
        return BadRequest(new { error = ex.Message });
    }
}
    
    // 3. INTELIGENCIA DE MERCADO (Conexión Financiera SNIIM)
    [HttpGet("mercado/{idUsuario}")]
    public IActionResult GetInteligenciaMercado(int idUsuario)
    {
        try
        {
            var mercadoCrops = new List<object>();

            using (var conn = ConexionDB.CrearConexion())
            {
                conn.Open();

                // PASO 1: Identificar qué tiene sembrado el usuario y cuánto va a cosechar
                var cultivosActivos = new List<dynamic>();
               
                // Dentro de EstadisticasController.cs -> GetInteligenciaMercado

                string sqlCultivos = @"
                    SELECT 
                        cb.id_cultivo_base, 
                        cb.nombre_base as cultivo,
                        SUM(t.total_hectareas * COALESCE(cc.rendimiento_esperado_ha, (SELECT AVG(rendimiento_esperado_ha) FROM comportamiento_cultivo WHERE cultivo_base_id = cb.id_cultivo_base), 0)) as volumen_toneladas
                    FROM siembras s
                    JOIN terrenos t ON s.idterreno = t.idterreno
                    JOIN cultivos_base cb ON s.cultivo_base_id = cb.id_cultivo_base
                    LEFT JOIN comportamiento_cultivo cc ON cc.cultivo_base_id = s.cultivo_base_id AND cc.clima_id = t.clima_id
                    WHERE t.idusuario = @uid AND t.ocupado = TRUE
                    GROUP BY cb.id_cultivo_base, cb.nombre_base";
                

                using (var cmdC = new NpgsqlCommand(sqlCultivos, conn))
                {
                    cmdC.Parameters.AddWithValue("uid", idUsuario);
                    using (var reader = cmdC.ExecuteReader())
                    {
                        while (reader.Read())
                        {
                            cultivosActivos.Add(new {
                                IdCultivoBase = Convert.ToInt32(reader["id_cultivo_base"]),
                                Cultivo = reader["cultivo"].ToString(),
                                VolumenTon = Convert.ToDouble(reader["volumen_toneladas"])
                            });
                        }
                    }
                }

                // PASO 2: Por cada cultivo activo, extraemos su inteligencia de mercado
                foreach (var crop in cultivosActivos)
                {
                    int cid = crop.IdCultivoBase;
                    double precioPromedioKg = 0;

                    // A. Calcular Precio Promedio por Kg (Considerando presentaciones)
                    string sqlPrecioProm = @"
                        SELECT AVG(hp.precio_frec / NULLIF(hp.presentacion_kg, 0)) as precio_promedio_kg
                        FROM historico_precios hp
                        JOIN productos p ON hp.producto_id = p.id
                        WHERE p.cultivo_base_id = @cid";

                    using (var cmdP = new NpgsqlCommand(sqlPrecioProm, conn))
                    {
                        cmdP.Parameters.AddWithValue("cid", cid);
                        var result = cmdP.ExecuteScalar();
                        if (result != DBNull.Value) precioPromedioKg = Convert.ToDouble(result);
                    }

                    // B. Radar de Mejores Destinos (Top 3 mercados pagando mejor en el último reporte)
                    var topDestinos = new List<object>();
                    string sqlTop = @"
                        SELECT d.estado, d.nombre_mercado, (hp.precio_frec / NULLIF(hp.presentacion_kg, 0)) as precio_kg
                        FROM historico_precios hp
                        JOIN destinos d ON hp.destino_id = d.id
                        JOIN productos p ON hp.producto_id = p.id
                        WHERE p.cultivo_base_id = @cid
                          AND hp.fecha_reporte = (SELECT MAX(fecha_reporte) FROM historico_precios hp2 JOIN productos p2 ON hp2.producto_id = p2.id WHERE p2.cultivo_base_id = @cid)
                        ORDER BY precio_kg DESC
                        LIMIT 3";

                    using (var cmdT = new NpgsqlCommand(sqlTop, conn))
                    {
                        cmdT.Parameters.AddWithValue("cid", cid);
                        using (var reader = cmdT.ExecuteReader())
                        {
                            while (reader.Read())
                            {
                                topDestinos.Add(new {
                                    estado = reader["estado"].ToString(),
                                    mercado = reader["nombre_mercado"].ToString(),
                                    precioKg = Math.Round(Convert.ToDouble(reader["precio_kg"]), 2)
                                });
                            }
                        }
                    }

                    // C. Volatilidad (Historial de promedios para gráfica de líneas)
                    var volatilidad = new List<object>();
                    string sqlVol = @"
                        SELECT TO_CHAR(hp.fecha_reporte, 'DD/MM/YYYY') as fecha, 
                               AVG(hp.precio_min / NULLIF(hp.presentacion_kg, 0)) as min_kg, 
                               AVG(hp.precio_max / NULLIF(hp.presentacion_kg, 0)) as max_kg, 
                               AVG(hp.precio_frec / NULLIF(hp.presentacion_kg, 0)) as frec_kg
                        FROM historico_precios hp
                        JOIN productos p ON hp.producto_id = p.id
                        WHERE p.cultivo_base_id = @cid
                        GROUP BY hp.fecha_reporte
                        ORDER BY hp.fecha_reporte ASC
                        LIMIT 15";

                    using (var cmdV = new NpgsqlCommand(sqlVol, conn))
                    {
                        cmdV.Parameters.AddWithValue("cid", cid);
                        using (var reader = cmdV.ExecuteReader())
                        {
                            while (reader.Read())
                            {
                                volatilidad.Add(new {
                                    fecha = reader["fecha"].ToString(),
                                    min = Math.Round(Convert.ToDouble(reader["min_kg"]), 2),
                                    max = Math.Round(Convert.ToDouble(reader["max_kg"]), 2),
                                    frec = Math.Round(Convert.ToDouble(reader["frec_kg"]), 2)
                                });
                            }
                        }
                    }

                    // D. Ensamblar todo (Matemáticas financieras: Toneladas a Kilos * Precio)
                    double volumenKilos = crop.VolumenTon * 1000;
                    double ingresoBrutoEstimado = Math.Round(volumenKilos * precioPromedioKg, 2);

                    mercadoCrops.Add(new
                    {
                        cultivo = crop.Cultivo,
                        volumenEstimadoTon = crop.VolumenTon,
                        precioPromedioMercadoKg = Math.Round(precioPromedioKg, 2),
                        ingresoBrutoEstimadoMXN = ingresoBrutoEstimado,
                        topMercados = topDestinos,
                        graficaVolatilidad = volatilidad
                    });
                }

                return Ok(mercadoCrops);
            }
        }
        catch (Exception ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }
    
}

// --- CONTROLADOR DE CATÁLOGOS ---
[ApiController]
[Route("api/[controller]")]
public class CatalogosController : ControllerBase
{
    [HttpGet("climas")]
    public IActionResult GetClimas()
    {
        try {
            var lista = new List<object>();
            using (var conn = ConexionDB.CrearConexion()) {
                conn.Open();
                using (var cmd = new NpgsqlCommand("SELECT id_clima, nombre_clima FROM tipos_clima ORDER BY nombre_clima ASC", conn))
                using (var reader = cmd.ExecuteReader()) {
                    while (reader.Read()) {
                        lista.Add(new { id = reader["id_clima"], nombre = reader["nombre_clima"].ToString() });
                    }
                }
            }
            return Ok(lista);
        } catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }

    [HttpGet("cultivos-base")]
    public IActionResult GetCultivosBase()
    {
        try {
            var lista = new List<object>();
            using (var conn = ConexionDB.CrearConexion()) {
                conn.Open();
                using (var cmd = new NpgsqlCommand("SELECT id_cultivo_base, nombre_base FROM cultivos_base ORDER BY nombre_base ASC", conn))
                using (var reader = cmd.ExecuteReader()) {
                    while (reader.Read()) {
                        lista.Add(new { id = reader["id_cultivo_base"], nombre = reader["nombre_base"].ToString() });
                    }
                }
            }
            return Ok(lista);
        } catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }
}



// --- MODELOS ---


public class LoginRequest { public string Correo { get; set; } = string.Empty; public string Password { get; set; } = string.Empty; }
public class UsuarioRequest {
    public string Nombre { get; set; } = string.Empty;
    public string Apellidos { get; set; } = string.Empty;
    public string Numero_celular { get; set; } = string.Empty;
    public string Sexo { get; set; } = string.Empty;
    public string Fecha_nacimiento { get; set; } = string.Empty;
    public string Correo { get; set; } = string.Empty;
    public string Contrasena { get; set; } = string.Empty;
}
public class TerrenoRequest {
    public int IdUsuario { get; set; }
    public string Nombre_terreno { get; set; } = string.Empty;
    public double Total_hectareas { get; set; }
    public double Metros_largo { get; set; }
    public double Metros_ancho { get; set; }
    public string Ubicacion { get; set; } = string.Empty;
    public int? ClimaId { get; set; } // <-- NUEVO CAMPO
}

public class SiembraRequest {
    public int IdTerreno { get; set; }
    public string Nombre_semilla { get; set; } = string.Empty; 
    public string Fecha_siembra { get; set; } = string.Empty;
    public int CultivoBaseId { get; set; } // <-- NUEVO CAMPO
}
