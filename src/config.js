// Configuração do agente de WhatsApp da clínica.
// Nada sensível fica fixo aqui: chaves e URLs vão por variável de ambiente.
require('dotenv').config();
const path = require('path');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');

module.exports = {
  DATA_DIR,
  PORT: Number(process.env.PORT || 3108),
  // API da Clínica Única (agendamento Gineco: Maraclin, Santa Casa, online).
  CLINICA_API_URL: (process.env.CLINICA_API_URL || 'https://clinica-unica-production.up.railway.app').replace(/\/$/, ''),
  PROFISSIONAL_ID: process.env.PROFISSIONAL_ID || 'mayara',
  // Número do WhatsApp da clínica, o que o agente usa para atender.
  // É o número que precisa estar logado no WhatsApp do celular na hora do pareamento.
  NUMERO_AGENTE: (process.env.NUMERO_AGENTE || '5575981089146').replace(/\D/g, ''),
  // Agendamento MH Cuidar em Muritiba (PEPMH): não tem API pública para
  // reservar direto, por isso o agente manda o link oficial.
  MH_CUIDAR_LINK: process.env.MH_CUIDAR_LINK || 'https://mhcuidar.com.br/',
  MH_CUIDAR_ENDERECO: 'Avenida Paulo Souto, 34, Muritiba/BA',
  MH_CUIDAR_TELEFONE: '(75) 99181-5612',
  // Página no Facebook: Mh.cuidar, perfil profissional.
  // Link enviado pelo usuário em 11/11/2026.
  FACEBOOK_URL: process.env.FACEBOOK_URL || 'https://www.facebook.com/people/Mhcuidar/61596125085494/',
  // Redes da clínica para o cruzamento de engajamento (16/11/2026):
  // todo vídeo do Facebook/Instagram vai também para o TikTok, e o
  // agente divulga as três redes para quem fala com ele no WhatsApp.
  TIKTOK_URL: process.env.TIKTOK_URL || 'https://www.tiktok.com/@mh.cuidarsaude',
  INSTAGRAM_CLINICA_URL: process.env.INSTAGRAM_CLINICA_URL || 'https://www.instagram.com/mh.cuidarsaude/',
  INSTAGRAM_DRA_URL: process.env.INSTAGRAM_DRA_URL || 'https://www.instagram.com/dra.mayaramirandasilva/',
  // IA: só Gemini Lite, com cache e parada em 429. Sem chave, o agente
  // funciona só com regras e menu, sem inventar resposta.
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  // Números que o agente NÃO responde: quando mandam mensagem, o agente
  // ignora em silêncio, sem menu e sem registrar atendimento. Lista por
  // variável de ambiente (separada por vírgula, só dígitos), para os
  // números não ficarem no repositório. Definida pelo usuário em 10/12/2026.
  NUMEROS_SEM_RESPOSTA: (process.env.NUMEROS_SEM_RESPOSTA || '').split(',').map((s) => s.replace(/\D/g, '')).filter(Boolean),
  // (vazio = o próprio WhatsApp da MH, na conversa "mensagem para si").
  AVISOS_TOKEN: process.env.AVISOS_TOKEN || '',
  AVISOS_PARA: (process.env.AVISOS_PARA || '').replace(/\D/g, ''),
};
