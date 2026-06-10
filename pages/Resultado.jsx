import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCurrentSession, getAtletaFotos, getFotoFotografoContato, supabase } from '../services/supabase';
import BottomNav from '../components/BottomNav';
import WatermarkImage from '../components/WatermarkImage';

function Resultado() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [fotos, setFotos] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedFoto, setSelectedFoto] = useState(null);

  const handleFotoClick = (foto) => {
    setSelectedFoto(foto);
  };

  const closeFotoModal = () => {
    setSelectedFoto(null);
  };

  useEffect(() => {
    const loadFotos = async () => {
      try {
        const session = await getCurrentSession();
        if (!session.authenticated) {
          navigate('/');
          return;
        }

        const user = session.user;

        let atletaData = !supabase
          ? { id: user.id }
          : (await supabase.from('atletas').select('id').eq('id_usuario', user.id).single()).data;

        if (!atletaData) {
          console.warn('Atleta não encontrado na tabela atletas, usando user.id como fallback.');
          atletaData = { id: user.id };
        }

        const result = await getAtletaFotos(atletaData.id);
        if (result.success) {
          setFotos(result.fotos);
        } else {
          console.error('Erro ao buscar fotos do atleta:', result.error);
        }
      } catch (error) {
        console.error('Erro ao carregar fotos:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadFotos();
  }, [navigate]);

  const filteredFotos = fotos.filter((foto) =>
    foto.tipo_captura?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (foto.corridas?.nome && foto.corridas.nome.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const selectedFotografo = selectedFoto ? getFotoFotografoContato(selectedFoto) : null;

  return (
    <div className="upload-page">
      <div className="upload-header">
        <div className="upload-header-title">Minha Galeria</div>
        <button className="header-icon-btn" title="Filtros">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
          </svg>
        </button>
      </div>

      <div className="upload-content">
        <div className="search-container">
          <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input
            type="text"
            className="search-input"
            placeholder="Buscar Fotos..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {isLoading ? (
          <div className="loading-container">Carregando sua galeria...</div>
        ) : filteredFotos.length > 0 ? (
          <div className="fotos-gallery-grid">
            {filteredFotos.map((foto) => (
              <div key={foto.id} className="foto-gallery-card" onClick={() => handleFotoClick(foto)} style={{ cursor: 'pointer' }}>
                <div className="foto-image-wrapper">
                  <WatermarkImage
                    src={foto.caminho_url_publico}
                    alt={`Foto ${foto.tipo_captura}`}
                    imageClassName="foto-image"
                  />
                  <div className="foto-info-overlay">
                    <span>{foto.tipo_captura}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p>Nenhuma foto encontrada.</p>
            <button className="btn-primary" onClick={() => navigate('/autenticacao')}>
              Fazer Reconhecimento Facial
            </button>
          </div>
        )}
      </div>

      {selectedFoto && (
        <div className="foto-modal-overlay" onClick={closeFotoModal}>
          <div className="foto-modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="foto-modal-close" onClick={closeFotoModal}>&times;</button>
            <WatermarkImage
              src={selectedFoto.caminho_url_publico}
              alt="Foto Expandida"
              className="foto-modal-image-wrapper"
              imageClassName="foto-modal-image"
            />

            <div className="foto-modal-actions" style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '16px' }}>
              {selectedFotografo?.telefone && (
                <a href={`tel:${selectedFotografo.telefone}`} className="btn-primary" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', textDecoration: 'none' }}>
                  <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
                  Ligar para Fotógrafo
                </a>
              )}
              {selectedFotografo?.telefone && selectedFotografo?.tem_whatsapp && (
                <a href={`https://wa.me/55${selectedFotografo.telefone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="btn-secondary" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', backgroundColor: '#25D366', color: 'white', borderColor: '#25D366', textDecoration: 'none' }}>
                  <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>
                  Chamar no WhatsApp
                </a>
              )}
              {!selectedFotografo?.telefone && (
                <p style={{ textAlign: 'center', color: '#666', margin: 0, padding: '10px' }}>O fotógrafo não disponibilizou meios de contato.</p>
              )}
            </div>
          </div>
        </div>
      )}

      <BottomNav active="resultado" />
    </div>
  );
}

export default Resultado;
