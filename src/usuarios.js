// Usuários conhecidos do WhatsApp: quem já falou com o agente antes.
// Guarda só o número e a data da primeira mensagem, em
// data/usuarios-conhecidos.json (volume na Railway, fora do repositório).
// Serve para a boas-vindas de novo usuário (v1.3.0): só quem nunca falou
// antes recebe a mensagem de boas-vindas e gera o aviso para a clínica.
// O número real vem de agente.numeroDeMensagem, que já resolve o LID
// pelo remoteJidAlt — sem isso, um mesmo usuário via LID pareceria novo
// toda vez e receberia a boas-vindas de novo.
const fs = require('fs');
const path = require('path');
const config = require('./config');

const ARQUIVO = path.join(config.DATA_DIR, 'usuarios-conhecidos.json');

let cache = null; // Map numero -> { primeiraVez, ultimaVez, mensagens }

function carregar() {
  if (cache) return cache;
  cache = new Map();
  try {
    const raw = fs.readFileSync(ARQUIVO, 'utf8');
    const dados = JSON.parse(raw);
    const lista = Array.isArray(dados) ? dados : Object.entries(dados || {}).map(([numero, info]) => ({ numero, ...(info || {}) }));
    for (const item of lista) {
      const numero = String(item.numero || '').replace(/\D/g, '');
      if (!numero) continue;
      cache.set(numero, {
        primeiraVez: item.primeiraVez || item.primeiraMensagem || null,
        ultimaVez: item.ultimaVez || null,
        mensagens: Number(item.mensagens || 1) || 1,
      });
    }
  } catch {
    // Arquivo ainda não existe ou está vazio: começa do zero.
  }
  return cache;
}

function salvar() {
  const lista = [...carregar().entries()].map(([numero, info]) => ({ numero, ...info }));
  fs.mkdirSync(path.dirname(ARQUIVO), { recursive: true });
  const tmp = `${ARQUIVO}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(lista, null, 2) + '\n');
  fs.renameSync(tmp, ARQUIVO);
}

function ehNovo(numero) {
  const tel = String(numero || '').replace(/\D/g, '');
  if (!tel) return false;
  return !carregar().has(tel);
}

// Registra a mensagem e diz se o número era novo (primeira vez).
// Retorna false para número vazio ou já conhecido.
function registrar(numero) {
  const tel = String(numero || '').replace(/\D/g, '');
  if (!tel) return false;
  const mapa = carregar();
  const agora = new Date().toISOString();
  const existente = mapa.get(tel);
  if (existente) {
    existente.ultimaVez = agora;
    existente.mensagens = (existente.mensagens || 0) + 1;
    salvar();
    return false;
  }
  mapa.set(tel, { primeiraVez: agora, ultimaVez: agora, mensagens: 1 });
  salvar();
  return true;
}

function quantidade() {
  return carregar().size;
}

module.exports = { ehNovo, registrar, quantidade, ARQUIVO };
