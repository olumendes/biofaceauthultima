import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCurrentSession, getAtletaFotos, getInscricoesAtleta, getPhotographerData, getAssignmentsFotografo, supabase } from '../services/supabase';
import BottomNav from '../components/BottomNav';
import WatermarkImage from '../components/WatermarkImage';

function Home() {
  const navigate = useNavigate();
  const [userName, setUserName] = useState('Usuário');
  const [profilePhotoUrl, setProfilePhotoUrl] = useState(null);
  const [stats, setStats] = useState({ fotos: 0, eventos: 0 });
  const [recentEvents, setRecentEvents] = useState([]);
  const [lastPhoto, setLastPhoto] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadUserData = async () => {
      try {
        const session = await getCurrentSession();
        if (!session.authenticated) {
          navigate('/');
          return;
        }

        const user = session.user;
        const firstName = user.nome_completo ? user.nome_completo.split(' ')[0] : 'Usuário';
        setUserName(firstName);
        setProfilePhotoUrl(user.url_foto_perfil || null);

        // Buscar estatísticas reais
        if (user.funcao === 'atleta') {
          // Buscar atleta ID
          const { data: atletaData } = await fetchAtletaId(user.id);
          if (atletaData) {
            const fotosResult = await getAtletaFotos(atletaData.id);
            const inscricoesResult = await getInscricoesAtleta(atletaData.id);

            setStats({
              fotos: fotosResult.success ? fotosResult.fotos.length : 0,
              eventos: inscricoesResult.success ? inscricoesResult.inscricoes.length : 0
            });

            if (fotosResult.success && fotosResult.fotos.length > 0) {
              setLastPhoto(fotosResult.fotos[0].caminho_url_publico);
            }

            if (inscricoesResult.success) {
              const events = inscricoesResult.inscricoes.map(ins => ({
                id: ins.id,
                name: ins.corridas.nome,
                date: new Date(ins.corridas.data_evento).toLocaleDateString('pt-BR', {
                  day: 'numeric', month: 'short', year: 'numeric'
                })
              }));
              setRecentEvents(events);
            }
          }
        } else if (user.funcao === 'fotografo') {
          // Buscar fotógrafo e suas corridas atribuídas
          // Tenta pelo registro de fotografo, com fallback pelo user.id
          let fotografoId = user.id;
          try {
            const photographerResult = await getPhotographerData(user.id);
            if (photographerResult.success && photographerResult.photographer) {
              fotografoId = photographerResult.photographer.id;
            }
          } catch (e) {
            console.warn('getPhotographerData falhou, usando user.id como fallback:', e);
          }

          try {
            const assignmentsResult = await getAssignmentsFotografo(fotografoId);
            if (assignmentsResult.success) {
              setStats({
                fotos: 0,
                eventos: assignmentsResult.assignments.length,
              });

              const events = assignmentsResult.assignments
                .filter((a) => a.corridas)
                .map((assignment) => ({
                  id: assignment.id,
                  name: assignment.corridas?.nome || 'Corrida',
                  date: assignment.corridas?.data_evento
                    ? new Date(assignment.corridas.data_evento).toLocaleDateString('pt-BR', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })
                    : '',
                }));
              setRecentEvents(events);
            }
          } catch (e) {
            console.error('Erro ao buscar assignments do fotógrafo:', e);
          }
        }
      } catch (error) {
        console.error('Erro ao carregar dados da Home:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadUserData();
  }, [navigate]);

  // Função auxiliar para buscar ID do atleta (deveria estar no service)
  const fetchAtletaId = async (userId) => {
    if (!supabase) {
      return { data: { id: userId } };
    }

    const result = await supabase.from('atletas').select('id').eq('id_usuario', userId).single();
    if (!result.data) {
      console.warn('Atleta não encontrado na tabela atletas para user.id:', userId);
      return { data: { id: userId } };
    }

    return result;
  };

  const handleProfileClick = () => {
    navigate('/perfil');
  };

  if (isLoading) {
    return <div className="loading-screen">Carregando...</div>;
  }

  return (
    <div className="home-page">
      <div className="home-header">
        <div className="home-header-top">
          <h1 className="home-greeting">Olá, {userName}!</h1>
          <div className="profile-avatar" onClick={handleProfileClick} style={{ cursor: 'pointer' }}>
            <img
              src={profilePhotoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(userName)}`}
              alt="Perfil"
            />
          </div>
        </div>
        <div style={{ textAlign: 'center', marginTop: '16px' }}>
          <img src="/logo.png" alt="BioFace Auth" className="header-logo-full" style={{ maxWidth: '150px' }} />
        </div>
      </div>

      <div className="home-content">
        <div className="stats-section">
          <h2>Suas estatísticas</h2>
          <div className="stats-grid">
            <div className="stat-card">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="stat-icon">
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
                <circle cx="12" cy="13" r="4"></circle>
              </svg>
              <div className="stat-label">Fotos encontradas:</div>
              <div className="stat-value">{stats.fotos}</div>
            </div>
            <div className="stat-card">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="stat-icon">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="16" y1="2" x2="16" y2="6"></line>
                <line x1="8" y1="2" x2="8" y2="6"></line>
                <line x1="3" y1="10" x2="21" y2="10"></line>
              </svg>
              <div className="stat-label">Eventos:</div>
              <div className="stat-value">{stats.eventos}</div>
            </div>
          </div>
        </div>

        {recentEvents.length > 0 && (
          <div className="recent-events-section">
            <h2>Corridas recentes</h2>
            <div className="events-list">
              {recentEvents.map((event) => (
                <div
                  key={event.id}
                  className="event-item"
                  onClick={() => navigate('/corridas')}
                  style={{ cursor: 'pointer' }}
                >
                  <div className="event-name">{event.name}</div>
                  <div className="event-date">{event.date} <span className="arrow">›</span></div>
                </div>
              ))}
            </div>
          </div>
        )}

        {lastPhoto && (
          <div className="highlight-section">
            <h2>Último destaque</h2>
            <div className="highlight-image">
              <WatermarkImage src={lastPhoto} alt="Destaque" className="highlight-watermark" />
            </div>
          </div>
        )}

        {recentEvents.length === 0 && !lastPhoto && (
          <div className="empty-state">
            <p>Você ainda não possui corridas registradas.</p>
            <button className="btn-primary" onClick={() => navigate('/corridas')}>
              Ver Corridas Disponíveis
            </button>
          </div>
        )}
      </div>

      <BottomNav active="home" />
    </div>
  );
}

export default Home;
