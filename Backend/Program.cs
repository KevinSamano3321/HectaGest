using Microsoft.AspNetCore.Mvc;
using Npgsql;
using System.Text.Json.Serialization;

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
                string sql = @"SELECT idusuario, nombre 
                               FROM usuarios 
                               WHERE LOWER(correo) = LOWER(@correo) 
                               AND contrasena = @pass";
                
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
        catch (Exception ex)
        {
            return BadRequest(new { error = ex.Message });
        }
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
                using (var cmdId = new NpgsqlCommand(sqlId, conn))
                {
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
        catch (Exception)
        {
            return BadRequest(new { error = "El correo ya esta registrado o faltan datos." });
        }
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
                string sql = "SELECT idterreno, nombre_terreno, total_hectareas, metros_largo, metros_ancho, ubicacion FROM terrenos WHERE idusuario = @uid";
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
                                mapaUrl = reader["ubicacion"]?.ToString() ?? ""
                            });
                        }
                    }
                }
            }
            return Ok(lista);
        } catch (Exception ex) { return BadRequest(ex.Message); }
    }

    [HttpPut("{id}")]
public IActionResult ActualizarTerreno(int id, [FromBody] TerrenoRequest datos)
{
    try
    {
        using (var conn = ConexionDB.CrearConexion())
        {
            conn.Open();
            string sql = @"UPDATE terrenos 
                           SET nombre_terreno = @nom, 
                               total_hectareas = @hect, 
                               metros_largo = @largo, 
                               metros_ancho = @ancho, 
                               ubicacion = @ubi 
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
        return Ok(new { mensaje = "Terreno actualizado con éxito." });
    }
    catch (Exception ex)
    {
        return BadRequest(new { error = ex.Message });
    }
}

[HttpPut("api/usuarios/{id}")]
public IActionResult ActualizarPerfil(int id, [FromBody] UsuarioRequest datos)
{
    try
    {
        using (var conn = ConexionDB.CrearConexion())
        {
            conn.Open();
            // Actualizamos todo excepto la contraseña e ID
            string sql = @"UPDATE usuarios 
                           SET nombre = @nom, apellidos = @ape, numero_celular = @cel, 
                               sexo = @sex, fecha_nacimiento = @fecha, correo = @correo 
                           WHERE idusuario = @id";

            using (var cmd = new NpgsqlCommand(sql, conn))
            {
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("nom", datos.Nombre.Trim());
                cmd.Parameters.AddWithValue("ape", datos.Apellidos.Trim());
                cmd.Parameters.AddWithValue("cel", datos.Numero_celular.Trim());
                cmd.Parameters.AddWithValue("sex", datos.Sexo.Trim());
                cmd.Parameters.AddWithValue("fecha", DateTime.Parse(datos.Fecha_nacimiento));
                cmd.Parameters.AddWithValue("correo", datos.Correo.Trim().ToLower());

                cmd.ExecuteNonQuery();
            }
        }
        return Ok(new { mensaje = "Perfil actualizado correctamente" });
    }
    catch (Exception ex)
    {
        return BadRequest(new { error = ex.Message });
    }
}

    [HttpDelete("{idTerreno}")]
    public IActionResult EliminarTerreno(int idTerreno)
    {
        try
        {
            using (var conn = ConexionDB.CrearConexion())
            {
                conn.Open();
                string sqlCheck = "SELECT COUNT(*) FROM siembras WHERE idterreno = @id";
                
                using (var cmdCheck = new NpgsqlCommand(sqlCheck, conn))
                {
                    cmdCheck.Parameters.AddWithValue("id", idTerreno);
                    long conteo = Convert.ToInt64(cmdCheck.ExecuteScalar());

                    if (conteo > 0)
                    {
                        return BadRequest(new { mensaje = "No se puede eliminar: El terreno tiene una siembra activa registrada." });
                    }
                }

                string sqlDelete = "DELETE FROM terrenos WHERE idterreno = @id";
                using (var cmdDelete = new NpgsqlCommand(sqlDelete, conn))
                {
                    cmdDelete.Parameters.AddWithValue("id", idTerreno);
                    cmdDelete.ExecuteNonQuery();
                }
            }
            return Ok(new { mensaje = "Terreno eliminado exitosamente." });
        }
        catch (Exception ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpPost]
    public IActionResult CrearTerreno([FromBody] TerrenoRequest datos)
    {
        try
        {
            using (var conn = ConexionDB.CrearConexion())
            {
                conn.Open();
                string sqlId = @"
                    SELECT COALESCE(MIN(t1.idterreno + 1), 1) 
                    FROM terrenos t1 
                    LEFT JOIN terrenos t2 ON t1.idterreno + 1 = t2.idterreno 
                    WHERE t2.idterreno IS NULL";

                int nuevoId;
                string sqlVacio = "SELECT COUNT(*) FROM terrenos";
                using (var cmdCheck = new NpgsqlCommand(sqlVacio, conn))
                {
                    if (Convert.ToInt32(cmdCheck.ExecuteScalar()) == 0) {
                        nuevoId = 1;
                    } else {
                        using (var cmdId = new NpgsqlCommand(sqlId, conn))
                        {
                            nuevoId = Convert.ToInt32(cmdId.ExecuteScalar());
                        }
                    }
                }

                string sql = @"INSERT INTO terrenos (idterreno, idusuario, nombre_terreno, total_hectareas, metros_largo, metros_ancho, ubicacion) 
                               VALUES (@id, @uid, @nom, @hect, @largo, @ancho, @ubi)";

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
        catch (Exception ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }
} // <--- Cierre de TerrenosController

// --- MODELOS (FUERA DE LOS CONTROLADORES) ---

public class LoginRequest 
{ 
    [JsonPropertyName("correo")]
    public string Correo { get; set; } = string.Empty; 
    [JsonPropertyName("password")]
    public string Password { get; set; } = string.Empty; 
}

public class UsuarioRequest
{
    public string Nombre { get; set; } = string.Empty;
    public string Apellidos { get; set; } = string.Empty;
    public string Numero_celular { get; set; } = string.Empty;
    public string Sexo { get; set; } = string.Empty;
    public string Fecha_nacimiento { get; set; } = string.Empty;
    public string Correo { get; set; } = string.Empty;
    public string Contrasena { get; set; } = string.Empty;
}

public class TerrenoRequest
{
    public int IdUsuario { get; set; }
    public string Nombre_terreno { get; set; } = string.Empty;
    public double Total_hectareas { get; set; }
    public double Metros_largo { get; set; }
    public double Metros_ancho { get; set; }
    public string Ubicacion { get; set; } = string.Empty;
}