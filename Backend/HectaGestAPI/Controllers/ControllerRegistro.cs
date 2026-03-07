using Microsoft.AspNetCore.Mvc;
using HectaGestAPI.Models;

[Route("api/[controller]")]
[ApiController]
public class ControllerRegistro : ControllerBase
{
    [HttpPost("validar")]
    public IActionResult Validar([FromBody] Registro datos)
    {
        return Ok(new { 
            mensaje = "Datos validados correctamente", 
            puedenAvanzar = true 
        });
    }
}