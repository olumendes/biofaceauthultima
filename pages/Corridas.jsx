import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  getCurrentSession,
  getCorridas,
  getInscricoesAtleta,
  getAthleteData,
  getPhotographerData,
  inscreverAtletaCorrida,
  assignPhotographerToRace,
  getAssignmentsFotografo,
  desinscreverAtletaCorrida,
  removerFotografoCorrida,
} from '../services/supabase';
import BottomNav from '../components/BottomNav';

function Corridas() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const listTab = searchParams.get('tab') === 'finalizadas' ? 'finalizadas' : 'abertas';
  const [expandedCategory, setExpandedCategory] = useState('proximas');
  const [corridas, setCorridas] = useState({ proximas: [], recentes: [], disponiveis: [] });
  const [userRole, setUserRole] = useState(null);
  const [athleteId, setAthleteId] = useState(null);
  const [photographerId, setPhotographerId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const loadCorridas = async () => {
    try {
      setIsLoading(true);
      const session = await getCurrentSession();
      const user = session.authenticated ? session.user : null;
      const role = user?.funcao || null;
      setUserRole(role);

      let enrolledCorridas = [];
      let assignedCorridas = [];

      if (role === 'atleta') {
        const athleteResult = await getAthleteData(user.id);
        if (athleteResult.success && athleteResult.athlete) {
          setAthleteId(athleteResult.athlete.id);
          const inscricoesResult = await getInscricoesAtleta(athleteResult.athlete.id);
          if (inscricoesResult.success) {
            enrolledCorridas = inscricoesResult.inscricoes.map((ins) => ins.id_corrida);
          }
        }
      } else if (role === 'fotografo') {
        const photographerResult = await getPhotographerData(user.id);
        if (photographerResult.success && photographerResult.photographer) {
          setPhotographerId(photographerResult.photographer.id);
          const assignmentsResult = await getAssignmentsFotografo(photographerResult.photographer.id);
          if (assignmentsResult.success) {
            assignedCorridas = assignmentsResult.assignments.map((assignment) => assignment.id_corrida);
          }
        }
      }

      const allCorridasResult = await getCorridas();
      if (allCorridasResult.success) {
        const now = new Date();
        let proximas = [];
        let recentes = [];
        let disponiveis = [];

        if (role === 'atleta') {
          proximas = allCorridasResult.corridas.filter(
            (race) => new Date(race.data_evento) >= now && enrolledCorridas.includes(race.id)
          );
          recentes = allCorridasResult.corridas.filter(
            (race) => new Date(race.data_evento) < now && enrolledCorridas.includes(race.id)
          );
          disponiveis = allCorridasResult.corridas.filter(
            (race) => new Date(race.data_evento) >= now && !enrolledCorridas.includes(race.id)
          );
        } else if (role === 'fotografo') {
          proximas = allCorridasResult.corridas.filter(
            (race) => new Date(race.data_evento) >= now && assignedCorridas.includes(race.id)
          );
          recentes = allCorridasResult.corridas.filter(
            (race) => new Date(race.data_evento) < now && assignedCorridas.includes(race.id)
          );
          disponiveis = allCorridasResult.corridas.filter(
            (race) => new Date(race.data_evento) >= now && !assignedCorridas.includes(race.id)
          );
        } else {
          proximas = allCorridasResult.corridas.filter((race) => new Date(race.data_evento) >= now);
          recentes = allCorridasResult.corridas.filter((race) => new Date(race.data_evento) < now);
          disponiveis = [];
        }

        setCorridas({ proximas, recentes, disponiveis });
      }
    } catch (error) {
      console.error('Erro ao carregar corridas:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCorridas();
  }, [navigate]);

  useEffect(() => {
    setExpandedCategory(listTab === 'finalizadas' ? 'recentes' : 'proximas');
  }, [listTab]);

  const handleRaceClick = (raceId) => {
    navigate(`/corrida-detalhes/${raceId}`);
  };

  const toggleCategory = (category) => {
    setExpandedCategory(expandedCategory === category ? null : category);
  };

  const handleEnrollRace = async (raceId) => {
    if (!athleteId) return;
    setActionLoading(true);
    try {
      const result = await inscreverAtletaCorrida(raceId, athleteId, null);
      if (result.success) {
        alert('Inscrição confirmada! A corrida foi adicionada às suas próximas provas.');
        await loadCorridas();
      } else {
        alert(result.error || 'Erro ao inscrever-se na corrida.');
      }
    } catch (error) {
      console.error('Erro ao inscrever atleta:', error);
      alert('Erro ao inscrever-se na corrida.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAssignRace = async (raceId) => {
    if (!photographerId) return;
    setActionLoading(true);
    try {
      const result = await assignPhotographerToRace(raceId, photographerId);
      if (result.success) {
        alert('Corrida atribuída com sucesso!');
        await loadCorridas();
      } else {
        alert(result.error || 'Erro ao atribuir a corrida.');
      }
    } catch (error) {
      console.error('Erro ao atribuir fotógrafo:', error);
      alert('Erro ao atribuir a corrida.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnenrollRace = async (raceId) => {
    if (!window.confirm('Deseja se descadastrar desta corrida?')) return;
    setActionLoading(true);
    try {
      let result;
      if (userRole === 'atleta') {
        if (!athleteId) return;
        result = await desinscreverAtletaCorrida(raceId, athleteId);
      } else if (userRole === 'fotografo') {
        if (!photographerId) return;
        result = await removerFotografoCorrida(raceId, photographerId);
      } else {
        return;
      }

      if (result.success) {
        alert('Descadastro realizado com sucesso.');
        await loadCorridas();
      } else {
        alert(result.error || 'Erro ao descadastrar da corrida.');
      }
    } catch (error) {
      console.error('Erro ao descadastrar:', error);
      alert('Erro ao descadastrar da corrida.');
    } finally {
      setActionLoading(false);
    }
  };

  const getUnregisterButton = (race) => (
    <button
      type="button"
      className="btn-danger-small"
      onClick={(e) => {
        e.stopPropagation();
        handleUnenrollRace(race.id);
      }}
      disabled={actionLoading}
    >
      Descadastrar
    </button>
  );

  const RaceCard = ({ race, actionButton }) => (
    <div className="race-card" onClick={() => handleRaceClick(race.id)}>
      <div className="race-card-header">
        <div className="race-category-badge">{race.modalidade || 'Corrida'}</div>
        <div className={`race-status-badge ${new Date(race.data_evento) < new Date() ? 'concluída' : 'aberta'}`}>
          {new Date(race.data_evento) < new Date() ? 'Concluída' : 'Aberta'}
        </div>
      </div>
      <h3 className="race-card-title">{race.nome}</h3>
      <div className="race-card-info">
        <div className="race-info-item">
          <span className="race-info-text">{new Date(race.data_evento).toLocaleDateString('pt-BR')}</span>
        </div>
        <div className="race-info-item">
          <span className="race-info-text">{race.local}</span>
        </div>
        {race.distancias && (
          <div className="race-info-item">
            <span className="race-info-text">{race.distancias}</span>
          </div>
        )}
      </div>
      {actionButton && (
        <div className="race-card-action-container">
          {actionButton}
        </div>
      )}
    </div>
  );

  const getActionButton = (race) => {
    if (userRole === 'atleta') {
      return (
        <button
          type="button"
          className="btn-secondary"
          onClick={(e) => {
            e.stopPropagation();
            handleEnrollRace(race.id);
          }}
          disabled={actionLoading}
        >
          Inscrever-se
        </button>
      );
    }

    if (userRole === 'fotografo') {
      return (
        <button
          type="button"
          className="btn-secondary"
          onClick={(e) => {
            e.stopPropagation();
            handleAssignRace(race.id);
          }}
          disabled={actionLoading}
        >
          Trabalhar nesta prova
        </button>
      );
    }

    return null;
  };

  const RaceCategory = ({ title, races, categoryKey, actionButtonFactory }) => (
    <div className="race-category-section">
      <button
        className="race-category-toggle"
        onClick={() => toggleCategory(categoryKey)}
      >
        <span className="race-category-title">{title}</span>
        <span className={`race-toggle-icon ${expandedCategory === categoryKey ? 'expanded' : ''}`}>▼</span>
      </button>
      {expandedCategory === categoryKey && (
        <div className="race-category-content">
          {races.length > 0 ? (
            <div className="races-grid">
              {races.map((race) => (
                <RaceCard
                  key={race.id}
                  race={race}
                  actionButton={actionButtonFactory ? actionButtonFactory(race) : null}
                />
              ))}
            </div>
          ) : (
            <div className="no-races-message">
              Nenhuma corrida encontrada nesta categoria
            </div>
          )}
        </div>
      )}
    </div>
  );

  if (isLoading) {
    return <div className="loading-container">Carregando corridas...</div>;
  }

  return (
    <div className="upload-page">
      <div className="upload-header">
        <div className="upload-header-title">Minhas Corridas</div>
      </div>

      <div className="upload-content">
        <div className="races-header">
          <h2 className="races-main-title">Calendário de Provas</h2>
          <p className="races-subtitle">Explore novas corridas ou acompanhe suas inscrições</p>
        </div>

        <div className="race-list-tabs">
          <button
            type="button"
            className={`race-list-tab ${listTab === 'abertas' ? 'active' : ''}`}
            onClick={() => navigate('/corridas?tab=abertas')}
          >
            Abertas
          </button>
          <button
            type="button"
            className={`race-list-tab ${listTab === 'finalizadas' ? 'active' : ''}`}
            onClick={() => navigate('/corridas?tab=finalizadas')}
          >
            Finalizadas
          </button>
        </div>

        {listTab === 'abertas' ? (
          <>
            <RaceCategory
              title={userRole === 'fotografo' ? 'Provas em que trabalho' : 'Minhas Próximas Provas'}
              races={corridas.proximas}
              categoryKey="proximas"
              actionButtonFactory={getUnregisterButton}
            />

            <RaceCategory
              title={userRole === 'fotografo' ? 'Corridas disponíveis para trabalho' : 'Disponíveis para Inscrição'}
              races={corridas.disponiveis}
              categoryKey="disponiveis"
              actionButtonFactory={getActionButton}
            />
          </>
        ) : (
          <RaceCategory
            title="Histórico de Corridas"
            races={corridas.recentes}
            categoryKey="recentes"
          />
        )}
      </div>

      <BottomNav active="corridas" />
    </div>
  );
}

export default Corridas;
