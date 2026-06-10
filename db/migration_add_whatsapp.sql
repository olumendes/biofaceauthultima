-- Adiciona a coluna tem_whatsapp às tabelas atletas e fotografos

ALTER TABLE atletas
ADD COLUMN tem_whatsapp BOOLEAN DEFAULT FALSE;

ALTER TABLE fotografos
ADD COLUMN tem_whatsapp BOOLEAN DEFAULT FALSE;
