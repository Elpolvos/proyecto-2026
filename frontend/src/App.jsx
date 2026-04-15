import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import Login from './pages/Login';
import RiderDashboard from './pages/RiderDashboard';
import ClientDashboard from './pages/ClientDashboard';

function App() {
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')));

  const handleLogin = (userData) => {
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    setUser(null);
  };

  return (
    <Router>
      <div className="min-h-screen bg-gray-100">
        <nav className="bg-blue-600 p-4 text-white flex justify-between items-center shadow-lg">
          <Link to="/" className="text-xl font-bold">Delivery La Plazuela</Link>
          {user && (
            <div className="flex items-center gap-4">
              <span>Hola, {user.nombre} ({user.role})</span>
              <button
                onClick={handleLogout}
                className="bg-red-500 hover:bg-red-700 px-3 py-1 rounded transition"
              >
                Cerrar Sesión
              </button>
            </div>
          )}
        </nav>

        <main className="container mx-auto p-4">
          <Routes>
            <Route
              path="/login"
              element={!user ? <Login onLogin={handleLogin} /> : <Navigate to="/" />}
            />
            <Route
              path="/"
              element={
                user ? (
                  user.role === 'repartidor' ? <RiderDashboard /> : <ClientDashboard />
                ) : (
                  <Navigate to="/login" />
                )
              }
            />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
