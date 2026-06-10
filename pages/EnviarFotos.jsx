import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getCurrentSession,
  getCorridas,
  getLocalUsuarios,
  getPhotographerData,
  saveFoto,
  supabase,
} from '../services/supabase';
import { fileToDataUrl, identifyRunnerPhotos } from '../services/deepface';
import BottomNav from '../components/BottomNav';

function EnviarFotos() {
  const navigate = useNavigate();
  const [selectedEvent, setSelectedEvent] = useState('');
  const [corridas, setCorridas] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [processingMessage, setProcessingMessage] = useState('');
  const [recognizedResults, setRecognizedResults] = useState([]);
  const [unidentifiedCount, setUnidentifiedCount] = useState(0);
  const [saveErrors, setSaveErrors] = useState([]);

  // Comprime imagem para caber no localStorage (evita QuotaExceededError)
  const compressImageForLocal = (dataUrl, maxW = 800, maxH = 600, quality = 0.6) =>
    new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let w = img.width;
        let h = img.height;
        if (w > maxW || h > maxH) {
          const ratio = Math.min(maxW / w, maxH / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(dataUrl); // fallback sem compressão
      img.src = dataUrl;
    });

  useEffect(() => {
    const loadData = async () => {
      const session = await getCurrentSession();
      if (!session.authenticated || session.user.funcao !== 'fotografo') {
        navigate('/home');
        return;
      }

      const result = await getCorridas();
      if (result.success && result.corridas.length > 0) {
        setCorridas(result.corridas);
        setSelectedEvent(result.corridas[0].id);
      }
    };
    loadData();
  }, [navigate]);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFiles(files);
    }
  };

  const handleUploadClick = () => {
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.multiple = true;
    fileInput.accept = 'image/*';
    fileInput.onchange = (e) => {
      const files = Array.from(e.target.files);
      if (files.length > 0) {
        handleFiles(files);
      }
    };
    fileInput.click();
  };

  const handleFiles = async (files) => {
    setIsUploading(true);
    setUploadProgress(10);
    setProcessingMessage('Preparando imagens...');
    setRecognizedResults([]);
    setUnidentifiedCount(0);
    setSaveErrors([]);

    try {
      const session = await getCurrentSession();
      const currentUser = session.user;

      const photos = await Promise.all(
        files.map(async (file) => {
          const image = await fileToDataUrl(file);
          const compressedImage = !supabase
            ? await compressImageForLocal(image)
            : image;
          return {
            filename: file.name,
            image: compressedImage,
          };
        })
      );

      setUploadProgress(25);

      // ── Buscar referências dos atletas ──────────────────────────────────
      let references = [];

      if (!supabase) {
        // Modo local: usa usuários do localStorage
        references = getLocalUsuarios()
          .filter((user) => user.funcao === 'atleta')
          .map((user) => ({
            id: user.id,
            name: user.nome_completo || user.email,
            image: user.face_reference_url || user.url_foto_perfil,
          }))
          .filter((ref) => Boolean(ref.image));
      } else {
        // Modo Supabase: busca atletas com foto de referência
        setProcessingMessage('Buscando atletas cadastrados...');
        const { data: atletasData, error: atletasError } = await supabase
          .from('atletas')
          .select('id, id_usuario, usuarios(nome_completo, url_foto_perfil)');

        if (atletasError) throw atletasError;

        references = (atletasData || [])
          .map((atleta) => ({
            id: atleta.id,
            name: atleta.usuarios?.nome_completo || 'Atleta',
            image: atleta.usuarios?.url_foto_perfil || null,
          }))
          .filter((ref) => Boolean(ref.image));
      }

      if (references.length === 0) {
        throw new Error(
          'Nenhum atleta possui foto de referência cadastrada. ' +
            'Peça para os atletas adicionarem uma foto de perfil primeiro.'
        );
      }

      setUploadProgress(45);
      setProcessingMessage(
        `Comparando rostos com DeepFace (${references.length} atleta(s) na base)...`
      );

      // ── Chamar o DeepFace ───────────────────────────────────────────────
      const results = await identifyRunnerPhotos({ references, photos });
      setUploadProgress(80);

      // ── Buscar ID e contato do fotógrafo ────────────────────────────────
      let idFotografo = currentUser.id;
      let fotografoContato = { telefone: null, tem_whatsapp: false };

      if (supabase) {
        const { data: fotData } = await supabase
          .from('fotografos')
          .select('id, telefone, tem_whatsapp')
          .eq('id_usuario', currentUser.id)
          .single();

        if (fotData) {
          idFotografo = fotData.id;
          fotografoContato = {
            telefone: fotData.telefone,
            tem_whatsapp: Boolean(fotData.tem_whatsapp),
          };
        }
      } else {
        const photographerResult = await getPhotographerData(currentUser.id);
        const fotografoUser = photographerResult.photographer
          || getLocalUsuarios().find((user) => user.id === currentUser.id);

        if (fotografoUser) {
          fotografoContato = {
            telefone: fotografoUser.telefone || null,
            tem_whatsapp: Boolean(fotografoUser.tem_whatsapp),
          };
        }
      }

      // ── Salvar fotos identificadas ──────────────────────────────────────
      setProcessingMessage('Salvando fotos identificadas...');
      let notIdentifiedCount = 0;
      const recognizedResultList = [];
      const saveErrorList = [];

      for (const result of results) {
        const originalPhoto = photos.find(
          (photo) => photo.filename === result.filename
        );
        if (result.best_match && originalPhoto) {
          const saveResult = await saveFoto({
            id_atleta: result.best_match.id,
            id_fotografo: idFotografo,
            id_corrida: selectedEvent || null,
            caminho_arquivo: result.filename,
            caminho_url_publico: originalPhoto.image,
            tipo_captura: 'corrida',
            status_processamento: 'identificada_deepface',
            pontuacao_distancia: result.best_match.distance,
            fotografo_contato: fotografoContato,
          });

          if (saveResult.success) {
            const name = result.best_match.name || result.best_match.id;
            recognizedResultList.push({
              name,
              filename: result.filename,
              image: originalPhoto.image,
            });
          } else {
            saveErrorList.push({
              filename: result.filename,
              message: saveResult.error || 'Erro desconhecido ao salvar foto.',
            });
            console.error('Erro ao salvar foto identificada:', saveResult.error);
          }
        } else {
          notIdentifiedCount += 1;
        }
      }

      setUploadProgress(100);
      setProcessingMessage('');
      setRecognizedResults(recognizedResultList);
      setUnidentifiedCount(notIdentifiedCount);
      setSaveErrors(saveErrorList);
    } catch (error) {
      console.error('Erro ao identificar fotos:', error);
      setProcessingMessage('');
      alert(error.message || 'Erro ao identificar fotos com DeepFace.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="upload-page">
      <div className="upload-header">
        <div className="upload-header-title">Enviar Fotos</div>
      </div>

      <div className="upload-content">
        <div className="upload-section-title">Upload de Profissional</div>
        <div className="upload-section-subtitle">Vincule fotos aos eventos e atletas</div>

        <div className="form-group" style={{ marginBottom: '24px' }}>
          <label style={{ gap: '8px', marginBottom: '8px' }}>Evento Correspondente</label>
          <select
            value={selectedEvent}
            onChange={(e) => setSelectedEvent(e.target.value)}
            className="event-select"
          >
            {corridas.length > 0 ? (
              corridas.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))
            ) : (
              <option value="">Nenhum evento disponível</option>
            )}
          </select>
        </div>

        <div
          className={`upload-area ${isDragging ? 'dragging' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={handleUploadClick}
        >
          <div className="upload-area-text">Clique ou arraste as fotos aqui</div>
          <div className="upload-area-hint">Suporta JPG, PNG e WebP</div>
        </div>

        {isUploading && (
          <div className="progress-section">
            <div className="progress-title">Progresso do envio</div>
            <div className="progress-info">
              <span>Processando imagens...</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{ width: `${uploadProgress}%` }}
              ></div>
            </div>
            {processingMessage && (
              <div className="upload-area-hint">{processingMessage}</div>
            )}
          </div>
        )}

        {/* Resultados do reconhecimento */}
        {!isUploading && (recognizedResults.length > 0 || unidentifiedCount > 0 || saveErrors.length > 0) && (
          <div
            style={{
              marginTop: '20px',
              borderRadius: '12px',
              overflow: 'hidden',
              border: '1px solid rgba(255,255,255,0.1)',
            }}
          >
            {recognizedResults.length > 0 && (
              <div
                style={{
                  padding: '16px',
                  background: 'rgba(0, 255, 136, 0.08)',
                  borderBottom:
                    unidentifiedCount > 0 || saveErrors.length > 0
                      ? '1px solid rgba(255,255,255,0.08)'
                      : 'none',
                }}
              >
                <h4 style={{ margin: '0 0 10px 0', color: '#00FF88', fontSize: '15px' }}>
                  ✅ {recognizedResults.length} participante(s) reconhecido(s):
                </h4>
                <div style={{ display: 'grid', gap: '12px', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))' }}>
                  {recognizedResults.map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        position: 'relative',
                        overflow: 'hidden',
                        borderRadius: '12px',
                        border: '1px solid rgba(255,255,255,0.15)',
                        background: '#111',
                      }}
                    >
                      <img
                        src={item.image}
                        alt={item.filename}
                        style={{ width: '100%', display: 'block', objectFit: 'cover', aspectRatio: '1 / 1' }}
                      />
                      <div
                        style={{
                          position: 'absolute',
                          bottom: 0,
                          left: 0,
                          right: 0,
                          padding: '8px 10px',
                          background: 'rgba(0, 0, 0, 0.60)',
                        }}
                      >
                        <p style={{ margin: 0, color: '#fff', fontSize: '13px', fontWeight: 600 }}>
                          {item.name}
                        </p>
                        <p style={{ margin: 0, color: '#ccc', fontSize: '11px' }}>
                          {item.filename}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {unidentifiedCount > 0 && (
              <div style={{ padding: '16px', background: 'rgba(255, 170, 0, 0.08)' }}>
                <p style={{ margin: 0, color: '#FFAA00', fontSize: '14px' }}>
                  ⚠️ {unidentifiedCount} foto(s) sem correspondência identificada.
                </p>
              </div>
            )}
            {saveErrors.length > 0 && (
              <div style={{ padding: '16px', background: 'rgba(255, 0, 0, 0.08)' }}>
                <p style={{ margin: 0, color: '#FF6666', fontSize: '14px' }}>
                  ❌ {saveErrors.length} foto(s) reconhecidas, mas não foi possível salvar o resultado.
                </p>
                <ul style={{ margin: '12px 0 0 20px', padding: 0, lineHeight: 1.8 }}>
                  {saveErrors.map((error, idx) => (
                    <li key={idx} style={{ color: '#fff', fontSize: '13px' }}>
                      {error.filename}: {error.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <div className="warning-box" style={{ marginTop: '20px' }}>
          <div className="warning-text">
            <h4>Segurança e Qualidade</h4>
            <p>Os arquivos são processados para reconhecimento facial automático.</p>
          </div>
        </div>
      </div>

      <BottomNav active="enviar" />
    </div>
  );
}

export default EnviarFotos;
