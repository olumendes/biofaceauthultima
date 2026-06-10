-- Permite que atletas vejam telefone/WhatsApp do fotógrafo das fotos em que aparecem.
-- Sem esta policy, o join fotografos(telefone, tem_whatsapp) retorna vazio por RLS.

DROP POLICY IF EXISTS "Fotógrafos - Contato para Atletas" ON public.fotografos;

CREATE POLICY "Fotógrafos - Contato para Atletas"
ON public.fotografos
FOR SELECT
TO authenticated
USING (
  id IN (
    SELECT f.id_fotografo
    FROM public.fotos f
    INNER JOIN public.atletas a ON a.id = f.id_atleta
    WHERE a.id_usuario = auth.uid()
  )
);
