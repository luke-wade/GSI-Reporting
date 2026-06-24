import React from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Home } from 'lucide-react';

function Navigation({ user, onLogout }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    onLogout();
    navigate('/login');
  };

  return (
    <nav className="navigation">
      <div className="nav-left">
        <button className="nav-brand" onClick={() => navigate('/')}>
          Geotechnical Platform
        </button>
      </div>
      <div className="nav-right">
        <span className="user-info">{user.name}</span>
        <button className="nav-button" onClick={() => navigate('/')} title="Home">
          <Home size={20} />
        </button>
        <button className="nav-button" onClick={handleLogout} title="Logout">
          <LogOut size={20} />
        </button>
      </div>
    </nav>
  );
}

export default Navigation;
