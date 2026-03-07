import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './Components/Login/Login';
import Registro from './Components/Registro/Registro';
import Principal from './Components/Principal/Principal';

// Importamos el CSS global si tienes variables compartidas
import './App.css'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/registro" element={<Registro />} />
      <Route path="/principal" element={<Principal />} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}