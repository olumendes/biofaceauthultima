import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import FaceCapture from '../components/FaceCapture';
import {
  registerFace,
  addFaceExample,
  verifyFace,
  getRegisteredUsers,
} from '../services/faceRecognition';
import { getCurrentSession, supabase, updateLocalUsuario } from '../services/supabase';
import { canvasToDataUrl } from '../services/deepface';
import BottomNav from '../components/BottomNav';

function AutenticacaoFacial() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('register'); // 'register' ou 'verify'
  const [registrationStep, setRegistrationStep] = useState('capture'); // 'capture', 'success'
  const [verificationStep, setVerificationStep] = useState('select'); // 'select', 'capture', 'result'
  const [selectedUserId, setSelectedUserId] = useState('');
  const [newUserId, setNewUserId] = useState('');
  const [verificationResult, setVerificationResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const maxCaptures = 3;
  const registeredUsers = getRegisteredUsers();

  // Manipulador de captura para registro
  const handleRegistrationCapture = useCallback(
    async (captureData) => {
      try {
        setError(null);

        if (captureData.captureNumber === 1) {
          // Primeira captura - registrar o rosto
          setLoading(true);
          await registerFace(captureData.canvas, newUserId || 'user_default');
          if (!supabase) {
            const session = await getCurrentSession();
            if (session.authenticated) {
              updateLocalUsuario(session.user.id, {
                face_reference_url: canvasToDataUrl(captureData.canvas),
              });
            }
          }
          setLoading(false);
        } else {
          // Captura adicional - validar correspondência
          setLoading(true);
          await addFaceExample(captureData.canvas, newUserId || 'user_default');
          setLoading(false);
        }

        // Se completou todas as capturas
        if (
          captureData.captureNumber >= captureData.totalCaptures
        ) {
          setRegistrationStep('success');
        }
      } catch (err) {
        console.error('Erro na captura:', err);
        setError(err.message || 'Erro ao capturar rosto');
      }
    },
    [newUserId]
  );

  // Manipulador de detecção de rosto
  const handleFaceDetected = useCallback(() => {
    // Usado para forçar re-render quando rosto é detectado
  }, []);

  // Manipulador de captura para verificação
  const handleVerificationCapture = useCallback(
    async (captureData) => {
      try {
        setError(null);
        setLoading(true);

        const result = await verifyFace(captureData.canvas, selectedUserId);

        setVerificationResult(result);
        setVerificationStep('result');

        setLoading(false);
      } catch (err) {
        console.error('Erro na verificação:', err);
        setError(err.message || 'Erro ao verificar rosto');
        setLoading(false);
      }
    },
    [selectedUserId]
  );

  const handleModeChange = (newMode) => {
    setMode(newMode);
    setRegistrationStep('capture');
    setVerificationStep('select');
    setError(null);
    setVerificationResult(null);
  };

  const handleStartVerification = () => {
    if (!selectedUserId) {
      setError('Selecione um usuário para verificar');
      return;
    }
    setVerificationStep('capture');
  };

  const handleCompleteSuccess = () => {
    navigate('/resultado');
  };

  // ===== Render REGISTRO =====
  if (mode === 'register') {
    if (registrationStep === 'capture') {
      return (
        <div className="upload-page">
          <div className="upload-header">
            <div className="upload-header-title">Registro Facial</div>
            <button className="header-icon-btn" title="Info">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                width="20"
                height="20"
              >
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="16" x2="12" y2="12"></line>
                <line x1="12" y1="8" x2="12.01" y2="8"></line>
              </svg>
            </button>
          </div>

          <div className="upload-content">
            <div className="upload-section-title">Registrar seu Rosto</div>
            <div className="upload-section-subtitle">
              Capturamos 3 imagens para melhor reconhecimento
            </div>

            <div className="mode-selector">
              <button
                className="mode-btn active"
                onClick={() => handleModeChange('register')}
              >
                Registro
              </button>
              <button
                className="mode-btn"
                onClick={() => handleModeChange('verify')}
              >
                Verificação
              </button>
            </div>

            <div className="user-id-input">
              <label>ID do Usuário (opcional):</label>
              <input
                type="text"
                value={newUserId}
                onChange={(e) => setNewUserId(e.target.value)}
                placeholder="Digite um ID único (ex: atleta_123)"
              />
            </div>

            {error && <div className="error-message">{error}</div>}

            <FaceCapture
              onCapture={handleRegistrationCapture}
              onFaceDetected={handleFaceDetected}
              maxCaptures={maxCaptures}
            />

            {loading && (
              <div className="loading-indicator">
                <div className="spinner-small"></div>
                <p>Processando reconhecimento facial...</p>
              </div>
            )}
          </div>

          <BottomNav active="autenticacao" />
        </div>
      );
    }

    // Sucesso no registro
    return (
      <div className="upload-page">
        <div className="upload-header">
          <div className="upload-header-title">Registro Concluído</div>
        </div>

        <div className="upload-content">
          <div className="success-container">
            <div className="success-icon">✓</div>
            <h2>Rosto Registrado com Sucesso!</h2>
            <p>
              Seu rosto foi armazenado e está pronto para autenticação. Você pode
              agora fazer login usando reconhecimento facial.
            </p>
            <div className="user-info">
              <p>
                <strong>ID do Usuário:</strong> {newUserId || 'user_default'}
              </p>
            </div>

            <button className="btn-primary" onClick={handleCompleteSuccess}>
              Continuar
            </button>

            <button
              className="btn-secondary"
              onClick={() => {
                setRegistrationStep('capture');
                setNewUserId('');
              }}
            >
              Fazer Novo Registro
            </button>
          </div>
        </div>

        <BottomNav active="autenticacao" />
      </div>
    );
  }

  // ===== Render VERIFICAÇÃO =====
  if (verificationStep === 'select') {
    return (
      <div className="upload-page">
        <div className="upload-header">
          <div className="upload-header-title">Autenticação Facial</div>
          <button className="header-icon-btn" title="Info">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              width="20"
              height="20"
            >
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="16" x2="12" y2="12"></line>
              <line x1="12" y1="8" x2="12.01" y2="8"></line>
            </svg>
          </button>
        </div>

        <div className="upload-content">
          <div className="upload-section-title">Selecione um Usuário</div>
          <div className="upload-section-subtitle">
            Escolha qual usuário deseja autenticar
          </div>

          <div className="mode-selector">
            <button className="mode-btn" onClick={() => handleModeChange('register')}>
              Registro
            </button>
            <button
              className="mode-btn active"
              onClick={() => handleModeChange('verify')}
            >
              Verificação
            </button>
          </div>

          {error && <div className="error-message">{error}</div>}

          {registeredUsers.length === 0 ? (
            <div className="no-users-message">
              <p>Nenhum usuário registrado.</p>
              <button
                className="btn-primary"
                onClick={() => handleModeChange('register')}
              >
                Fazer Registro
              </button>
            </div>
          ) : (
            <>
              <div className="user-list">
                {registeredUsers.map((userId) => (
                  <div
                    key={userId}
                    className={`user-card ${selectedUserId === userId ? 'selected' : ''}`}
                    onClick={() => setSelectedUserId(userId)}
                  >
                    <div className="user-card-icon">👤</div>
                    <div className="user-card-info">
                      <p className="user-card-name">{userId}</p>
                      <p className="user-card-status">Clique para selecionar</p>
                    </div>
                  </div>
                ))}
              </div>

              <button
                className="btn-primary"
                onClick={handleStartVerification}
                disabled={!selectedUserId}
              >
                Iniciar Autenticação
              </button>
            </>
          )}
        </div>

        <BottomNav active="autenticacao" />
      </div>
    );
  }

  if (verificationStep === 'capture') {
    return (
      <div className="upload-page">
        <div className="upload-header">
          <div className="upload-header-title">Autenticação Facial</div>
          <button className="header-icon-btn" title="Info">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              width="20"
              height="20"
            >
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="16" x2="12" y2="12"></line>
              <line x1="12" y1="8" x2="12.01" y2="8"></line>
            </svg>
          </button>
        </div>

        <div className="upload-content">
          <div className="upload-section-title">Verifique seu Rosto</div>
          <div className="upload-section-subtitle">
            Autenticando usuário: {selectedUserId}
          </div>

          {error && <div className="error-message">{error}</div>}

          <FaceCapture
            onCapture={handleVerificationCapture}
            onFaceDetected={handleFaceDetected}
            maxCaptures={1}
          />

          {loading && (
            <div className="loading-indicator">
              <div className="spinner-small"></div>
              <p>Verificando rosto...</p>
            </div>
          )}

          <button
            className="btn-secondary"
            onClick={() => setVerificationStep('select')}
          >
            Voltar
          </button>
        </div>

        <BottomNav active="autenticacao" />
      </div>
    );
  }

  // Resultado da verificação
  if (verificationStep === 'result') {
    const isSuccess = verificationResult?.success;

    return (
      <div className="upload-page">
        <div className="upload-header">
          <div className="upload-header-title">Resultado da Autenticação</div>
        </div>

        <div className="upload-content">
          <div className={`result-container ${isSuccess ? 'success' : 'failure'}`}>
            <div className={`result-icon ${isSuccess ? 'success' : 'failure'}`}>
              {isSuccess ? '✓' : '✗'}
            </div>
            <h2>{isSuccess ? 'Autenticado com Sucesso!' : 'Falha na Autenticação'}</h2>
            <p>{verificationResult?.message}</p>

            {verificationResult && (
              <div className="verification-details">
                <p>
                  <strong>Distância:</strong>{' '}
                  {verificationResult.distance.toFixed(4)}
                </p>
                <p>
                  <strong>Limite:</strong> {verificationResult.threshold}
                </p>
              </div>
            )}

            {isSuccess ? (
              <button className="btn-primary" onClick={handleCompleteSuccess}>
                Continuar para o Painel
              </button>
            ) : (
              <>
                <button
                  className="btn-primary"
                  onClick={() => setVerificationStep('capture')}
                >
                  Tentar Novamente
                </button>
                <button
                  className="btn-secondary"
                  onClick={() => setVerificationStep('select')}
                >
                  Selecionar Outro Usuário
                </button>
              </>
            )}
          </div>
        </div>

        <BottomNav active="autenticacao" />
      </div>
    );
  }
}

export default AutenticacaoFacial;
