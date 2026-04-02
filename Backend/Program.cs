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
                string sql = "SELECT idterreno, nombre_terreno, total_hectareas, metros_largo, metros_ancho, ubicacion, ocupado FROM terrenos WHERE idusuario = @uid";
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
                                ocupado = Convert.ToBoolean(reader["ocupado"])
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
        try
        {
            using (var conn = ConexionDB.CrearConexion())
            {
                conn.Open();
                string sqlId = "SELECT COALESCE(MAX(idterreno), 0) + 1 FROM terrenos";
                int nuevoId;
                using (var cmdId = new NpgsqlCommand(sqlId, conn)) {
                    nuevoId = Convert.ToInt32(cmdId.ExecuteScalar());
                }

                string sql = @"INSERT INTO terrenos (idterreno, idusuario, nombre_terreno, total_hectareas, metros_largo, metros_ancho, ubicacion, ocupado) 
                               VALUES (@id, @uid, @nom, @hect, @largo, @ancho, @ubi, FALSE)";

                using (var cmd = new NpgsqlCommand(sql, conn))
                {
                    cmd.Parameters.AddWithValue("id", nuevoId);
                    cmd.Parameters.AddWithValue("uid", datos.IdUsuario);
                    cmd.Parameters.AddWithValue("nom", datos.Nombre_terreno.Trim());
                    cmd.Parameters.AddWithValue("hect", datos.Total_hectareas);
                    cmd.Parameters.AddWithValue("largo", datos.Metros_largo);
                    cmd.Parameters.AddWithValue("ancho", datos.Metros_ancho);
                    cmd.Parameters.AddWithValue("ubi", datos.Ubicacion ?? "");
                    cmd.ExecuteNonQuery();
                }
            }
            return Ok(new { mensaje = "Terreno registrado correctamente." });
        }
        catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }

    [HttpPut("{id}")]
    public IActionResult ActualizarTerreno(int id, [FromBody] TerrenoRequest datos)
    {
        try
        {
            using (var conn = ConexionDB.CrearConexion())
            {
                conn.Open();
                string sql = @"UPDATE terrenos SET nombre_terreno = @nom, total_hectareas = @hect, 
                               metros_largo = @largo, metros_ancho = @ancho, ubicacion = @ubi 
                               WHERE idterreno = @id";
                using (var cmd = new NpgsqlCommand(sql, conn))
                {
                    cmd.Parameters.AddWithValue("id", id);
                    cmd.Parameters.AddWithValue("nom", datos.Nombre_terreno.Trim());
                    cmd.Parameters.AddWithValue("hect", datos.Total_hectareas);
                    cmd.Parameters.AddWithValue("largo", datos.Metros_largo);
                    cmd.Parameters.AddWithValue("ancho", datos.Metros_ancho);
                    cmd.Parameters.AddWithValue("ubi", datos.Ubicacion ?? "");
                    cmd.ExecuteNonQuery();
                }
            }
            return Ok(new { mensaje = "Terreno actualizado." });
        }
        catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }

    [HttpDelete("{idTerreno}")]
    public IActionResult EliminarTerreno(int idTerreno)
    {
        try
        {
            using (var conn = ConexionDB.CrearConexion())
            {
                conn.Open();
                string sqlCheck = "SELECT ocupado FROM terrenos WHERE idterreno = @id";
                using (var cmdCheck = new NpgsqlCommand(sqlCheck, conn))
                {
                    cmdCheck.Parameters.AddWithValue("id", idTerreno);
                    bool estaOcupado = Convert.ToBoolean(cmdCheck.ExecuteScalar());
                    if (estaOcupado) return BadRequest(new { mensaje = "No se puede eliminar un terreno con siembra activa." });
                }

                string sqlDel = "DELETE FROM terrenos WHERE idterreno = @id";
                using (var cmdDel = new NpgsqlCommand(sqlDel, conn))
                {
                    cmdDel.Parameters.AddWithValue("id", idTerreno);
                    cmdDel.ExecuteNonQuery();
                }
            }
            return Ok(new { mensaje = "Terreno eliminado." });
        }
        catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }
}

// --- CONTROLADOR DE SIEMBRAS ---
[ApiController]
[Route("api/[controller]")]
public class SiembrasController : ControllerBase
{
    [HttpGet("{idUsuario}")]
    public IActionResult GetSiembras(int idUsuario)
    {
        try
        {
            var lista = new List<object>();
            using (var conn = ConexionDB.CrearConexion())
            {
                conn.Open();
                string sql = @"SELECT s.idsiembra, s.nombre_semilla, s.fecha_siembra, t.nombre_terreno, t.total_hectareas 
                               FROM siembras s JOIN terrenos t ON s.idterreno = t.idterreno
                               WHERE t.idusuario = @uid";
                using (var cmd = new NpgsqlCommand(sql, conn))
                {
                    cmd.Parameters.AddWithValue("uid", idUsuario);
                    using (var reader = cmd.ExecuteReader())
                    {
                        while (reader.Read())
                        {
                            lista.Add(new {
                                id = Convert.ToInt32(reader["idsiembra"]),
                                cultivo = reader["nombre_semilla"].ToString(),
                                fecha_inicio = Convert.ToDateTime(reader["fecha_siembra"]).ToString("yyyy-MM-dd"),
                                nombre_terreno = reader["nombre_terreno"].ToString(),
                                hectareas = Convert.ToDouble(reader["total_hectareas"]),
                                estado = "Crecimiento"
                            });
                        }
                    }
                }
            }
            return Ok(lista);
        }
        catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }

    [HttpPost]
    public IActionResult CrearSiembra([FromBody] SiembraRequest datos)
    {
        try
        {
            using (var conn = ConexionDB.CrearConexion())
            {
                conn.Open();
                string sqlId = "SELECT COALESCE(MAX(idsiembra), 0) + 1 FROM siembras";
                int nuevoId;
                using (var cmdId = new NpgsqlCommand(sqlId, conn)) { nuevoId = Convert.ToInt32(cmdId.ExecuteScalar()); }

                // 1. Insertar Siembra
                string sqlS = "INSERT INTO siembras (idsiembra, idterreno, nombre_semilla, fecha_siembra) VALUES (@id, @tid, @nom, @fecha)";
                using (var cmdS = new NpgsqlCommand(sqlS, conn))
                {
                    cmdS.Parameters.AddWithValue("id", nuevoId);
                    cmdS.Parameters.AddWithValue("tid", datos.IdTerreno);
                    cmdS.Parameters.AddWithValue("nom", datos.Nombre_semilla.Trim());
                    cmdS.Parameters.AddWithValue("fecha", DateTime.Parse(datos.Fecha_siembra));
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
        }
        catch (Exception ex) { return BadRequest(new { error = ex.Message }); }
    }

    [HttpDelete("{id}")]
    public IActionResult FinalizarSiembra(int id)
    {
        try
        {
            using (var conn = ConexionDB.CrearConexion())
            {
                conn.Open();
                // 1. Obtener Terreno para liberarlo (Usando idsiembra)
                string sqlT = "SELECT idterreno FROM siembras WHERE idsiembra = @id";
                
                int idT;
                using (var cmdT = new NpgsqlCommand(sqlT, conn)) { 
                    cmdT.Parameters.AddWithValue("id", id);
                    idT = Convert.ToInt32(cmdT.ExecuteScalar()); 
                }

                // 2. Eliminar Siembra (Usando idsiembra)
                string sqlD = "DELETE FROM siembras WHERE idsiembra = @id";
                using (var cmdD = new NpgsqlCommand(sqlD, conn)) {
                    cmdD.Parameters.AddWithValue("id", id);
                    cmdD.ExecuteNonQuery();
                }

                // 3. Liberar Terreno
                string sqlL = "UPDATE terrenos SET ocupado = FALSE WHERE idterreno = @tid";
                using (var cmdL = new NpgsqlCommand(sqlL, conn)) {
                    cmdL.Parameters.AddWithValue("tid", idT);
                    cmdL.ExecuteNonQuery();
                }
            }
            return Ok(new { mensaje = "Siembra finalizada y terreno liberado." });
        }
        catch (Exception ex) { 
            return BadRequest(new { error = ex.Message }); 
        }
    }
}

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
                string sql = @"
                    SELECT hp.id, 
                           TO_CHAR(hp.fecha_reporte, 'DD/MM/YYYY') as fecha, 
                           hp.presentacion_kg, 
                           hp.origen_estado, 
                           (d.estado || ' (' || d.nombre_mercado || ')') as destino_completo, 
                           hp.precio_frec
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
                            lista.Add(new {
                                id = Convert.ToInt32(reader["id"]),
                                fecha = reader["fecha"].ToString(),
                                presentacion = reader["presentacion_kg"].ToString() + " Kg",
                                origen = reader["origen_estado"].ToString(),
                                destino = reader["destino_completo"].ToString(),
                                precio_frec = reader["precio_frec"] != DBNull.Value ? Convert.ToDouble(reader["precio_frec"]) : 0.0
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
                string sql = @"
                    SELECT TO_CHAR(hp.fecha_reporte, 'DD/MM/YYYY') as fecha, 
                           hp.precio_min, 
                           hp.precio_max, 
                           hp.precio_frec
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
                                min = reader["precio_min"] != DBNull.Value ? Convert.ToDouble(reader["precio_min"]) : 0.0,
                                max = reader["precio_max"] != DBNull.Value ? Convert.ToDouble(reader["precio_max"]) : 0.0,
                                frec = reader["precio_frec"] != DBNull.Value ? Convert.ToDouble(reader["precio_frec"]) : 0.0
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
}
public class SiembraRequest {
    public int IdTerreno { get; set; }
    public string Nombre_semilla { get; set; } = string.Empty;
    public string Fecha_siembra { get; set; } = string.Empty;
}