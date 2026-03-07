using System.ComponentModel.DataAnnotations;

namespace HectaGestAPI.Models
{
    public class Registro
    {
        [Required]
        public string Nombre { get; set; }

        [Required]
        public string Apellidos { get; set; }

        [Required]
        public string Numero_celular { get; set; }

        [Required]
        public string Sexo { get; set; }

        [Required]
        public DateTime Fecha_nacimiento { get; set; }

        [Required]
        [EmailAddress]
        public string Correo { get; set; }

        [Required]
        public string Contrasena { get; set; }
    }
}