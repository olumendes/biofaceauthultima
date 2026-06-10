import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCurrentSession, signOut, supabase, updateLocalUsuario } from '../services/supabase';
import BottomNav from '../components/BottomNav';

function Perfil() {
  const navigate = useNavigate();
  const [userData, setUserData] = useState({
    nome: '',
    email: '',
    funcao: '',
    dataCadastro: '',
    status: 'Verificado',
    url_foto_perfil: null,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState(userData);
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    const loadUserData = async () => {
      try {
        const session = await getCurrentSession();
        if (!session.authenticated) {
          navigate('/');
          return;
        }

        const user = session.user;
        const formattedData = {
          nome: user.nome_completo || 'Sem Nome',
          email: user.email,
          funcao: user.funcao || 'atleta',
          dataCadastro: new Date(user.criado_em).toLocaleDateString('pt-BR'),
          status: 'Verificado',
          url_foto_perfil: user.url_foto_perfil || null,
        };
        
        setUserData(formattedData);
        setFormData(formattedData);
      } catch (error) {
        console.error('Erro ao carregar perfil:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadUserData();
  }, [navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleProfilePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setProfilePhoto(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleUploadProfilePhoto = async () => {
    if (!profilePhoto) {
      alert('Selecione uma foto antes de fazer upload');
      return;
    }

    setUploadingPhoto(true);

    try {
      if (!supabase) {
        const session = await getCurrentSession();
        const reader = new FileReader();
        reader.onload = () => {
          const result = updateLocalUsuario(session.user.id, { url_foto_perfil: reader.result });
          const updatedData = { ...userData, url_foto_perfil: result.user?.url_foto_perfil || reader.result };
          setUserData(updatedData);
          setFormData(updatedData);
          setProfilePhoto(null);
          setPreviewUrl(null);
          setUploadingPhoto(false);
          alert('Foto de perfil salva localmente!');
        };
        reader.onerror = () => {
          setUploadingPhoto(false);
          alert('Erro ao ler a imagem selecionada.');
        };
        reader.readAsDataURL(profilePhoto);
        return;
      }

      const fileExt = profilePhoto.name.split('.').pop();
      const fileName = `${userData.email.replace(/[^a-zA-Z0-9]/g, '_')}-${Date.now()}.${fileExt}`;
      const filePath = `profile-photos/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('profile-photos')
        .upload(filePath, profilePhoto);

      if (uploadError) {
        throw uploadError;
      }

      const { data: publicUrlData, error: publicUrlError } = supabase.storage
        .from('profile-photos')
        .getPublicUrl(filePath);

      if (publicUrlError) {
        throw publicUrlError;
      }

      const publicUrl = publicUrlData.publicUrl;

      const { error: updateError } = await supabase
        .from('usuarios')
        .update({ url_foto_perfil: publicUrl })
        .eq('email', userData.email);

      if (updateError) {
        throw updateError;
      }

      setUserData(prev => ({ ...prev, url_foto_perfil: publicUrl }));
      setProfilePhoto(null);
      setPreviewUrl(null);
      alert('Foto de perfil enviada com sucesso!');
    } catch (error) {
      console.error('Erro ao fazer upload de foto de perfil:', error);
      alert('Erro ao enviar foto de perfil: ' + error.message);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSave = () => {
    // Aqui deveria ter uma chamada ao Supabase para atualizar o perfil
    setUserData(formData);
    setIsEditing(false);
    alert('Perfil atualizado com sucesso (localmente)!');
  };

  const handleCancel = () => {
    setFormData(userData);
    setIsEditing(false);
  };

  const handleLogout = async () => {
    await signOut();
    localStorage.removeItem('user');
    localStorage.removeItem('session');
    navigate('/');
  };

  if (isLoading) {
    return <div className="loading-container">Carregando perfil...</div>;
  }

  return (
    <div className="profile-page">
      <div className="profile-header">
        <div className="profile-header-title">Meu Perfil</div>
        <button className="header-icon-btn" onClick={handleLogout} title="Sair">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
            <polyline points="16 8 20 12 16 16"></polyline>
            <line x1="12" y1="12" x2="20" y2="12"></line>
          </svg>
        </button>
      </div>

      <div className="profile-content">
        <div className="upload-section-title">Dados da Conta</div>
        <div className="upload-section-subtitle">Gerenciar informações pessoais</div>

        <div className="profile-upload-container">
          <div className="profile-upload-card">
            <div className="current-profile-photo">
              <img
                src={userData.url_foto_perfil || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(userData.nome)}`}
                alt="Foto de perfil"
                className="profile-photo-img"
              />
              <p>{userData.url_foto_perfil ? 'Sua foto de perfil atual' : 'Nenhuma foto enviada ainda'}</p>
            </div>

            <div className="file-input-wrapper">
              <input
                id="profile-photo-input"
                type="file"
                className="file-input"
                accept="image/*"
                onChange={handleProfilePhotoChange}
              />
              <label htmlFor="profile-photo-input" className="file-input-label">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="7 10 12 15 17 10"></polyline>
                  <line x1="12" y1="15" x2="12" y2="3"></line>
                </svg>
                <div>Escolha uma imagem</div>
              </label>
            </div>

            {previewUrl && (
              <div className="selected-photo-info">
                <p>Pré-visualização do arquivo selecionado:</p>
                <p>{profilePhoto.name}</p>
              </div>
            )}

            <button
              type="button"
              className="btn-primary"
              onClick={handleUploadProfilePhoto}
              disabled={uploadingPhoto}
            >
              {uploadingPhoto ? 'Enviando...' : 'Enviar foto de perfil'}
            </button>
          </div>
        </div>

        <div className="profile-container">
          <div className="profile-card">
            <div className="profile-status">
              <span className={`status-badge ${userData.status.toLowerCase()}`}>
                {userData.status}
              </span>
            </div>

            {!isEditing ? (
              <div className="profile-view">
                <div className="profile-field">
                  <label>Nome Completo</label>
                  <p>{userData.nome}</p>
                </div>
                <div className="profile-field">
                  <label>E-mail</label>
                  <p>{userData.email}</p>
                </div>
                <div className="profile-field">
                  <label>Função</label>
                  <p>{userData.funcao.toUpperCase()}</p>
                </div>
                <div className="profile-field">
                  <label>Data de Cadastro</label>
                  <p>{userData.dataCadastro}</p>
                </div>
                <button 
                  className="btn-primary"
                  onClick={() => setIsEditing(true)}
                  style={{ marginTop: '24px' }}
                >
                  Editar Perfil
                </button>
              </div>
            ) : (
              <form className="profile-form">
                <div className="form-group">
                  <label>Nome Completo</label>
                  <input
                    type="text"
                    name="nome"
                    value={formData.nome}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group">
                  <label>E-mail</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    disabled
                  />
                </div>
                
                <div className="profile-buttons">
                  <button 
                    type="button"
                    className="btn-primary"
                    onClick={handleSave}
                  >
                    Salvar Alterações
                  </button>
                  <button 
                    type="button"
                    className="btn-secondary"
                    onClick={handleCancel}
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      <BottomNav active="perfil" />
    </div>
  );
}

export default Perfil;
