import React from 'react';

function TermosModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="termos-overlay" onClick={onClose}>
      <div className="termos-modal" onClick={(e) => e.stopPropagation()}>
        <div className="termos-modal-header">
          <h2>Termos de Uso e Política de Privacidade</h2>
          <button className="termos-close-btn" onClick={onClose} aria-label="Fechar">
            ✕
          </button>
        </div>

        <div className="termos-modal-body">
          <p className="termos-updated">Última atualização: maio de 2025</p>

          {/* ── 1 ── */}
          <section className="termos-section">
            <h3>1. Identificação do Controlador</h3>
            <p>
              Este serviço é operado pela plataforma <strong>BioFaceAuth</strong>, responsável pelo
              tratamento dos dados pessoais coletados durante o cadastro e uso da aplicação, na
              qualidade de <strong>controladora</strong> conforme a Lei n.º 13.709/2018 — Lei Geral
              de Proteção de Dados Pessoais (LGPD).
            </p>
            <p>
              Para exercer seus direitos ou esclarecer dúvidas, entre em contato com nosso
              Encarregado de Proteção de Dados (DPO) pelo e-mail:{' '}
              <a href="mailto:privacidade@biofaceauth.com.br">privacidade@biofaceauth.com.br</a>.
            </p>
          </section>

          {/* ── 2 ── */}
          <section className="termos-section">
            <h3>2. Dados Pessoais Coletados</h3>
            <p>Para viabilizar o cadastro e a autenticação biométrica, coletamos as seguintes categorias de dados:</p>
            <ul>
              <li>
                <strong>Dados cadastrais:</strong> nome completo, CPF, e-mail, data de nascimento,
                número de identidade (RG ou passaporte) e modalidade esportiva.
              </li>
              <li>
                <strong>Dados biométricos — dado sensível (art. 5.º, II, LGPD):</strong> imagem
                facial capturada pela câmera do dispositivo, utilizada exclusivamente para gerar
                um vetor biométrico de reconhecimento. A imagem original não é armazenada após o
                processamento.
              </li>
              <li>
                <strong>Dados de acesso:</strong> endereço IP, data/hora de login e informações
                do dispositivo, para fins de segurança e auditoria.
              </li>
            </ul>
          </section>

          {/* ── 3 ── */}
          <section className="termos-section">
            <h3>3. Base Legal e Finalidade do Tratamento</h3>
            <p>
              O tratamento dos seus dados pessoais é realizado com base nas hipóteses legais
              previstas nos arts. 7.º e 11 da LGPD:
            </p>
            <ul>
              <li>
                <strong>Consentimento (art. 7.º, I e art. 11, I):</strong> ao aceitar estes
                termos, você consente expressamente com a coleta e o tratamento dos seus dados
                biométricos para fins de autenticação de identidade em eventos esportivos.
              </li>
              <li>
                <strong>Execução de contrato (art. 7.º, V):</strong> dados cadastrais necessários
                para a prestação do serviço de identificação em corridas e eventos.
              </li>
              <li>
                <strong>Legítimo interesse (art. 7.º, IX):</strong> registros de acesso mantidos
                para prevenção de fraudes e segurança da plataforma.
              </li>
            </ul>
          </section>

          {/* ── 4 ── */}
          <section className="termos-section">
            <h3>4. Tratamento de Dados Biométricos</h3>
            <p>
              Por se tratar de <strong>dado pessoal sensível</strong>, a imagem facial e o vetor
              biométrico derivado recebem tratamento diferenciado:
            </p>
            <ul>
              <li>A captura ocorre exclusivamente no dispositivo do usuário, mediante câmera frontal.</li>
              <li>
                O vetor biométrico é gerado localmente e transmitido ao servidor por canal
                criptografado (TLS 1.2+).
              </li>
              <li>
                O vetor é armazenado de forma cifrada e associado à sua conta, sendo utilizado
                apenas para comparação durante a autenticação.
              </li>
              <li>
                Fotografias capturadas por fotógrafos credenciados na plataforma podem ser
                vinculadas ao seu perfil após autenticação biométrica bem-sucedida.
              </li>
              <li>
                Seus dados biométricos <strong>nunca</strong> são compartilhados com terceiros
                para fins de publicidade, perfis comportamentais ou qualquer outra finalidade
                não prevista nestes termos.
              </li>
            </ul>
          </section>

          {/* ── 5 ── */}
          <section className="termos-section">
            <h3>5. Compartilhamento de Dados</h3>
            <p>Seus dados poderão ser compartilhados nas seguintes situações:</p>
            <ul>
              <li>
                <strong>Provedores de infraestrutura (Supabase):</strong> armazenamento seguro
                de dados na nuvem, vinculados por contrato de proteção de dados (DPA).
              </li>
              <li>
                <strong>Organizadores de eventos:</strong> somente nome e número de inscrição,
                jamais dados biométricos.
              </li>
              <li>
                <strong>Autoridades competentes:</strong> quando exigido por lei ou ordem judicial.
              </li>
            </ul>
          </section>

          {/* ── 6 ── */}
          <section className="termos-section">
            <h3>6. Prazo de Retenção</h3>
            <ul>
              <li>
                <strong>Dados cadastrais:</strong> mantidos enquanto a conta estiver ativa e por
                até 5 anos após o encerramento, conforme obrigações legais (art. 16, LGPD).
              </li>
              <li>
                <strong>Dados biométricos:</strong> excluídos em até 30 dias após a solicitação
                de exclusão da conta ou revogação do consentimento.
              </li>
              <li>
                <strong>Logs de acesso:</strong> retidos por 6 meses, conforme art. 15 do Marco
                Civil da Internet (Lei n.º 12.965/2014).
              </li>
            </ul>
          </section>

          {/* ── 7 ── */}
          <section className="termos-section">
            <h3>7. Seus Direitos como Titular (art. 18, LGPD)</h3>
            <p>Você tem o direito de, a qualquer momento:</p>
            <ul>
              <li>Confirmar a existência de tratamento dos seus dados;</li>
              <li>Acessar seus dados armazenados;</li>
              <li>Solicitar a correção de dados incompletos, inexatos ou desatualizados;</li>
              <li>Solicitar a anonimização, bloqueio ou eliminação de dados desnecessários;</li>
              <li>Revogar o consentimento para tratamento de dados biométricos;</li>
              <li>Solicitar a portabilidade dos seus dados;</li>
              <li>Obter informações sobre os agentes de tratamento com quem compartilhamos dados;</li>
              <li>Peticionar à Autoridade Nacional de Proteção de Dados (ANPD).</li>
            </ul>
            <p>
              Para exercer qualquer desses direitos, acesse as configurações da sua conta ou
              envie sua solicitação para{' '}
              <a href="mailto:privacidade@biofaceauth.com.br">privacidade@biofaceauth.com.br</a>.
              Atenderemos em até <strong>15 dias úteis</strong>.
            </p>
          </section>

          {/* ── 8 ── */}
          <section className="termos-section">
            <h3>8. Segurança dos Dados</h3>
            <p>
              Adotamos medidas técnicas e organizacionais adequadas para proteger seus dados
              contra acesso não autorizado, perda acidental, destruição ou divulgação indevida,
              incluindo: criptografia em trânsito (TLS) e em repouso, controle de acesso por
              perfil, autenticação multifator para administradores e monitoramento contínuo de
              segurança.
            </p>
          </section>

          {/* ── 9 ── */}
          <section className="termos-section">
            <h3>9. Cookies e Dados de Navegação</h3>
            <p>
              Utilizamos apenas cookies estritamente necessários para manter sua sessão autenticada.
              Não utilizamos cookies de rastreamento, publicidade comportamental ou analytics de
              terceiros.
            </p>
          </section>

          {/* ── 10 ── */}
          <section className="termos-section">
            <h3>10. Alterações nesta Política</h3>
            <p>
              Eventuais alterações nestes termos serão comunicadas por e-mail e/ou notificação
              na plataforma com antecedência mínima de 15 dias. O uso continuado do serviço após
              esse prazo implica aceite das novas condições.
            </p>
          </section>

          {/* ── 11 ── */}
          <section className="termos-section">
            <h3>11. Foro e Legislação Aplicável</h3>
            <p>
              Estes Termos são regidos pela legislação brasileira. Eventuais conflitos serão
              dirimidos no foro da comarca da sede do controlador, com renúncia expressa a
              qualquer outro.
            </p>
          </section>
        </div>

        <div className="termos-modal-footer">
          <button className="btn-primary" onClick={onClose}>
            Entendi e Aceito
          </button>
        </div>
      </div>
    </div>
  );
}

export default TermosModal;
