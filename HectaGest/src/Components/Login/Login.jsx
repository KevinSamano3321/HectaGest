import './Login.css';
import { useNavigate } from 'react-router-dom';

export default function Login() {
  const navigate = useNavigate();
  
  return (
    <main className="main-screen">
      <div className="wide-card" style={{maxWidth: '450px'}}>
        <h1>HectaGest</h1>
        <form className="form-grid" style={{gridTemplateColumns: '1fr'}} onSubmit={(e) => { e.preventDefault(); navigate('/principal'); }}>
          <div className="input-group">
            <label>Correo</label>
            <input type="email" placeholder="correo@domain.com" required />
          </div>
          <div className="input-group">
            <label>Contraseña</label>
            <input type="password" placeholder="••••••••" required />
          </div>
          <button type="submit" className="btn-main">ENTRAR</button>
          <button type="button" className="btn-outline" onClick={() => navigate('/registro')}>CREAR CUENTA NUEVA</button>
        </form>
      </div>
    </main>
  );
}