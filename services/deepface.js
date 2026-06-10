const buildIdentifyUrl = () => {
  const base = (import.meta.env.VITE_DEEPFACE_API_URL || '').trim().replace(/\/$/, '');
  if (!base) return '/identify';

  try {
    return new URL('/identify', `${base}/`).toString();
  } catch {
    throw new Error(
      'VITE_DEEPFACE_API_URL inválida. Use um endereço completo (ex.: http://localhost:5055) ou deixe vazio para usar o proxy do Vite.'
    );
  }
};

export const fileToDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(reader.error || new Error('Erro ao ler imagem.'));
  reader.readAsDataURL(file);
});

export const canvasToDataUrl = (canvas) => canvas.toDataURL('image/jpeg', 0.92);

export const identifyRunnerPhotos = async ({ references, photos }) => {
  let response;

  try {
    response = await fetch(buildIdentifyUrl(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        references,
        photos,
        model_name: 'Facenet512',
        detector_backend: 'opencv',
        threshold: 0.38,
      }),
    });
  } catch {
    throw new Error(
      'Não foi possível conectar ao servidor de reconhecimento facial. ' +
        'Inicie o backend com: cd backend; .\\.venv\\Scripts\\python deepface_server.py'
    );
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error(
      'Resposta inválida do servidor de reconhecimento facial. ' +
        'Verifique se o backend Python está rodando na porta 5055.'
    );
  }

  if (!response.ok || !payload.success) {
    throw new Error(payload.error || 'Erro ao processar reconhecimento facial.');
  }

  return payload.results;
};
