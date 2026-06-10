import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signUp } from '../services/supabase';
import TermosModal from '../components/TermosModal';

function CadastroFotografo() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    cpf: '',
    email: '',
    portfolio: '',
    telefone: '',
    temWhatsapp: false,
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showTermos, setShowTermos] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: e.target.type === 'checkbox' ? e.target.checked : value
    }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const result = await signUp(formData.email, formData.password, {
        nome_completo: formData.name,
        funcao: 'fotografo',
        nome_profissional: formData.name,
        especializacao: formData.portfolio || null,
        telefone: formData.telefone,
        tem_whatsapp: formData.temWhatsapp,
      });

      if (result.success) {
        // Armazenar usuário no localStorage
        localStorage.setItem('user', JSON.stringify(result.user));
        navigate('/upload');
      } else {
        setError(result.error || 'Erro ao criar conta. Tente novamente.');
      }
    } catch (err) {
      setError('Erro ao conectar com o servidor. Tente novamente.');
      console.error('Erro:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLoginClick = () => {
    navigate('/');
  };

  return (
    <div className="cadastro-page">
      <div className="cadastro-header">
        <div className="cadastro-header-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <img src="/logo.png" alt="BioFace Auth" className="header-logo-full" style={{ maxWidth: '180px', marginBottom: '16px' }} />
          <div className="cadastro-header-text" style={{ textAlign: 'center' }}>
            <h1 className="cadastro-title">Crie sua conta</h1>
            <p className="cadastro-subtitle">E comece a verificar sua identidade</p>
          </div>
        </div>
      </div>

      <div className="form-container">
        <div className="form-header">
          <div className="form-header-text">
            <h2>Cadastro de Usuário</h2>
            <p>Preencha os dados abaixo para criar sua conta.</p>
          </div>
        </div>

        {error && (
          <div className="error-message" style={{ marginBottom: '16px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>
              Nome Completo
            </label>
            <input
              type="text"
              name="name"
              placeholder="Seu nome completo"
              value={formData.name}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label>
              CPF/CNPJ
            </label>
            <input
              type="text"
              name="cpf"
              placeholder="000.000.000-00"
              value={formData.cpf}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label>
              E-mail
            </label>
            <input
              type="email"
              name="email"
              placeholder="seu.email@exemplo.com"
              value={formData.email}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label>
              Portfólio
            </label>
            <input
              type="url"
              name="portfolio"
              placeholder="Link para seu site ou redes sociais com seu trabalho"
              value={formData.portfolio}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label>Telefone</label>
            <input
              type="tel"
              name="telefone"
              placeholder="(00) 00000-0000"
              value={formData.telefone}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>

          <div className="form-group checkbox-group" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <input
              type="checkbox"
              id="temWhatsappFotografo"
              name="temWhatsapp"
              checked={formData.temWhatsapp}
              onChange={handleChange}
              disabled={loading}
              style={{ width: 'auto', margin: 0 }}
            />
            <label htmlFor="temWhatsappFotografo" style={{ margin: 0, fontWeight: 'normal' }}>Este número possui WhatsApp</label>
          </div>

          <div className="form-group password-toggle">
            <label>
              Senha
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              name="password"
              placeholder="Crie uma senha forte"
              value={formData.password}
              onChange={handleChange}
              required
              disabled={loading}
            />
            <button
              type="button"
              className="password-toggle-btn"
              onClick={() => setShowPassword(!showPassword)}
              disabled={loading}
            >
              {showPassword ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>

          <div className="terms-text">
            Ao criar sua conta, você concorda com nossos{' '}
            <a
              href="#terms"
              onClick={(e) => { e.preventDefault(); setShowTermos(true); }}
            >
              Termos de Uso e Política de Privacidade
            </a>.
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Criando conta...' : 'Criar Conta'}
          </button>
        </form>

        <div className="login-link-section">
          <p>Já tem uma conta? <a href="#login" onClick={(e) => { e.preventDefault(); handleLoginClick(); }}>Fazer login</a></p>
        </div>
      </div>

      <TermosModal isOpen={showTermos} onClose={() => setShowTermos(false)} />
    </div>
  );
}

export default CadastroFotografo;
