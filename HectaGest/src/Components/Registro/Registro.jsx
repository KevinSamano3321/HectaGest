import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Registro.css';

export default function Registro() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    nombre: '', apellidos: '', numero_celular: '',
    sexo: '', fecha_nacimiento: '', correo: '', contrasena: ''
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log("Datos para validar en C#:", formData);
    alert("Validando datos... Redirigiendo al Login");
    navigate('/');
  };

  return (
    <main className="main-screen">
      <div className="wide-card">
        <h1>Registrar Usuario</h1>
        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="input-group">
            <label>Nombre</label>
            <input name="nombre" type="text" placeholder="Ingresa tu nombre" onChange={handleChange} required />
          </div>
          <div className="input-group">
            <label>Apellidos</label>
            <input name="apellidos" type="text" placeholder="Ingresa tus apellidos" onChange={handleChange} required />
          </div>
          <div className="input-group">
            <label>Número de Celular</label>
            <input name="numero_celular" type="tel" placeholder="6671234567" onChange={handleChange} required />
          </div>
          <div className="input-group">
            <label>Sexo</label>
            <select name="sexo" onChange={handleChange} required>
              <option value="">Seleccionar...</option>
              <option value="Masculino">Masculino</option>
              <option value="Femenino">Femenino</option>
            </select>
          </div>
          <div className="input-group">
            <label>Fecha de Nacimiento</label>
            <input name="fecha_nacimiento" type="date" onChange={handleChange} required />
          </div>
          <div className="input-group"></div>
          <div className="input-group">
            <label>Correo Electrónico</label>
            <input name="correo" type="email" placeholder="correo@domain.com" onChange={handleChange} required />
          </div>
          <div className="input-group">
            <label>Contraseña</label>
            <input name="contrasena" type="password" placeholder="••••••••" onChange={handleChange} required />
          </div>
          <div className="btn-container full-width">
            <button type="button" className="btn-outline" onClick={() => navigate('/')}>CANCELAR</button>
            <button type="submit" className="btn-main">COMPLETAR REGISTRO</button>
          </div>
        </form>
      </div>
    </main>
  );
}