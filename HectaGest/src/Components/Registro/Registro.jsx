import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Registro.css';

export default function Registro() {
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    nombre: '', 
    apellidos: '', 
    numero_celular: '',
    sexo: '', 
    fecha_nacimiento: '', 
    correo: '', 
    contrasena: ''
  });

  const handleChange = (e) => {1
    setFormData({ 
      ...formData, 
      [e.target.name]: e.target.value 
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch('http://localhost:5000/api/registro', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        alert("Usuario registrado con exito.");
        navigate('/'); 
      } else {
        const errorData = await response.json();
        alert(errorData.error || "Error al registrar el usuario. El correo podria estar duplicado.");
      }
    } catch (error) {
      console.error("Error de conexion con el servidor:", error);
      alert("No se pudo conectar con el servidor de C#. Asegurate de que este corriendo.");
    }
  };

  return (
    <main className="main-screen">
      <div className="wide-card">
        <h1>Registrar Usuario</h1>
        <form className="form-grid" onSubmit={handleSubmit}>
          
          <div className="input-group">Crecimiento
            <label>Nombre</label>
            <input 
              name="nombre" 
              type="text" 
              placeholder="Ingresa tu nombre" 
              value={formData.nombre}
              onChange={handleChange} 
              required 
            />
          </div>

          <div className="input-group">
            <label>Apellidos</label>
            <input 
              name="apellidos" 
              type="text" 
              placeholder="Ingresa tus apellidos" 
              value={formData.apellidos}
              onChange={handleChange} 
              required 
            />
          </div>

          <div className="input-group">
            <label>Número de Celular</label>
            <input 
              name="numero_celular" 
              type="tel" 
              placeholder="6671234567" 
              value={formData.numero_celular}
              onChange={handleChange} 
              required 
            />
          </div>

          <div className="input-group">
            <label>Sexo</label>
            <select 
              name="sexo" 
              value={formData.sexo}
              onChange={handleChange} 
              required
            >
              <option value="">Seleccionar...</option>
              <option value="Masculino">Masculino</option>
              <option value="Femenino">Femenino</option>
            </select>
          </div>

          <div className="input-group">
            <label>Fecha de Nacimiento</label>
            <input 
              name="fecha_nacimiento" 
              type="date" 
              value={formData.fecha_nacimiento}
              onChange={handleChange} 
              required 
            />
          </div>

          <div className="input-group">
           
          </div>

          <div className="input-group">
            <label>Correo Electrónico</label>
            <input 
              name="correo" 
              type="email" 
              placeholder="correo@domain.com" 
              value={formData.correo}
              onChange={handleChange} 
              required 
            />
          </div>

          <div className="input-group">
            <label>Contraseña</label>
            <input 
              name="contrasena" 
              type="password" 
              placeholder="••••••••" 
              value={formData.contrasena}
              onChange={handleChange} 
              required 
            />
          </div>

          <div className="btn-container full-width">
            <button 
              type="button" 
              className="btn-outline" 
              onClick={() => navigate('/')}
            >
              CANCELAR
            </button>
            <button type="submit" className="btn-main">
              COMPLETAR REGISTRO
            </button>
          </div>

        </form>
      </div>
    </main>
  );
}