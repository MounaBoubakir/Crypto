// frontend/src/App.jsx
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import HomePage from './pages/HomePage';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import { isAuthenticated } from './services/auth';

function App() {
  const [auth, setAuth] = useState(false);

  useEffect(() => {
    setAuth(isAuthenticated());
  }, []);

  return (
    <Router>
      <Routes>
        {/* Route pour la homepage - accessible à tous */}
        <Route path="/" element={<HomePage />} />
        
        {/* Routes d'authentification - redirigent vers dashboard si déjà connecté */}
        <Route path="/login" element={
          !auth ? <Login setAuth={setAuth} /> : <Navigate to="/dashboard" />
        } />
        <Route path="/register" element={
          !auth ? <Register setAuth={setAuth} /> : <Navigate to="/dashboard" />
        } />
        
        {/* Dashboard - protégé par authentification */}
        <Route path="/dashboard" element={
          auth ? <Dashboard setAuth={setAuth} /> : <Navigate to="/login" />
        } />
      </Routes>
    </Router>
  );
}

export default App;