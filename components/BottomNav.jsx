import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCurrentSession } from '../services/supabase';

const NAV_ROUTES = {
  home: '/home',
  autenticacao: '/autenticacao',
  resultado: '/resultado',
  corridas: '/corridas',
  enviar: '/upload',
  perfil: '/perfil',
  admin: '/admin',
};

const NAV_CONFIG = {
  atleta: ['home', 'autenticacao', 'resultado', 'corridas', 'perfil'],
  fotografo: ['home', 'autenticacao', 'resultado', 'corridas', 'enviar', 'perfil'],
  admin: ['home', 'autenticacao', 'resultado', 'corridas', 'perfil', 'admin'],
};

const NAV_LABELS = {
  home: 'Início',
  autenticacao: 'Facial',
  resultado: 'Fotos',
  corridas: 'Corridas',
  enviar: 'Enviar',
  perfil: 'Perfil',
  admin: 'Admin',
};

const NAV_ICONS = {
  home: (
    <>
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </>
  ),
  autenticacao: (
    <>
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </>
  ),
  resultado: (
    <>
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
    </>
  ),
  corridas: (
    <>
      <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
      <polyline points="13 2 13 9 20 9" />
    </>
  ),
  enviar: (
    <>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </>
  ),
  perfil: (
    <>
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </>
  ),
  admin: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 1v4m0 14v4M4.22 4.22l2.83 2.83m9.9 9.9l2.83 2.83M1 12h4m14 0h4M4.22 19.78l2.83-2.83m9.9-9.9l2.83-2.83" />
    </>
  ),
};

function BottomNav({ active }) {
  const navigate = useNavigate();
  const [userRole, setUserRole] = useState('atleta');

  useEffect(() => {
    const loadRole = async () => {
      const session = await getCurrentSession();
      if (session.authenticated && session.user?.funcao) {
        setUserRole(session.user.funcao);
      }
    };
    loadRole();
  }, []);

  const items = NAV_CONFIG[userRole] || NAV_CONFIG.atleta;

  const handleClick = (key) => {
    const path = NAV_ROUTES[key];
    if (path) navigate(path);
  };

  return (
    <div className={`bottom-nav bottom-nav--${items.length}-items`}>
      {items.map((key) => (
        <div
          key={key}
          className={`nav-item ${active === key ? 'active' : ''}`}
          onClick={() => handleClick(key)}
        >
          <svg className="nav-item-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            {NAV_ICONS[key]}
          </svg>
          <div>{NAV_LABELS[key]}</div>
        </div>
      ))}
    </div>
  );
}

export default BottomNav;
