import './Login.css';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Login() {
  const navigate = useNavigate();

  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch('http://localhost:5000/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          correo: correo,
          password: password
        }),
      });

      if (response.ok) {
        const data = await response.json();
        console.log("Bienvenido a HectaGest:", data.nombre);
        localStorage.setItem('usuarioId', data.id);
        localStorage.setItem('usuarioNombre', data.nombre); // Aquí se guarda "Imanol"
        navigate('/principal');
      } else {
        alert("Usuario o contraseña incorrectos. Intenta de nuevo.");
      }
    } catch (error) {
      console.error("Error de conexión con el servidor:", error);
      alert("No se pudo conectar con el servidor.");
    }
  };

  return (
    <main className="main-screen">
      <div className="wide-card" style={{ maxWidth: '450px' }}>
        <h1>HectaGest</h1>
        <form className="form-grid" style={{ gridTemplateColumns: '1fr' }} onSubmit={handleSubmit}>
          
          <div className="input-group">
            <label>Correo</label>
            <input 
              type="email" 
              placeholder="correo@domain.com" 
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              required 
            />
          </div>

          <div className="input-group">
            <label>Contraseña</label>
            <input 
              type="password" 
              placeholder="••••••••" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required 
            />
          </div>

          <button type="submit" className="btn-main">ENTRAR</button>
          
          <button 
            type="button" 
            className="btn-outline" 
            onClick={() => navigate('/registro')}
          >
            CREAR CUENTA NUEVA
          </button>
        </form>
      </div>
    </main>
  );
}