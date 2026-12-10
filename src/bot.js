// Bot de conversa com clientes: recebe a mensagem do WhatsApp, passa pelo
// fluxo e responde. Só atende conversas 1 a 1; ignora grupos, status e as
// mensagens que o próprio agente enviou.
const fs = require('fs');
const path = require('path');
const agente = require('./agente');
const fluxo = require('./fluxo');
const clinica = require('./clinica');
const config = require('./config');
const usuarios = require('./usuarios');
const avisos = require('./avisos');

// Boas-vindas só para quem nunca falou com o agente (v1.3.0). Vai como
// primeira mensagem, antes do menu normal. Não repete: o número fica
// guardado em data/usuarios-conhecidos.json.
const BOAS_VINDAS = `Seja bem-vinda à MH Cuidar! 🌸

É a primeira vez que você fala com a gente por aqui, que bom ter você!

Aqui você agenda consulta com a Doutora Mayara Miranda e tira dúvidas sobre atendimento. Vou te mostrar as opções:`;

function formatarTelefone(tel) {
  const d = String(tel || '').replace(/\D/g, '');
  if (d.length === 13) return `+${d.slice(0, 2)} (${d.slice(2, 4)}) ${d.slice(4, 9)}-${d.slice(9)}`;
  if (d.length === 12) return `+${d.slice(0, 2)} (${d.slice(2, 4)}) ${d.slice(4, 8)}-${d.slice(8)}`;
  return d ? `+${d}` : '';
}

function textoAvisoNovoUsuario(telefone, texto) {
  const quando = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  const primeira = String(texto || '').trim().slice(0, 200);
  return [
    '🔔 Novo usuário no WhatsApp da MH Cuidar',
    '',
    `Número: ${formatarTelefone(telefone)}`,
    `Primeira mensagem (${quando}): ${primeira ? `"${primeira}"` : '(sem texto)'}`,
    '',
    'Ele já recebeu a boas-vindas e o menu de atendimento.',
  ].join('\n');
}

const sessoes = new Map(); // remoteJid -> sessão do fluxo
const FILA = path.join(config.DATA_DIR, 'atendimento-pendente.jsonl');

function registrarAtendimento(item) {
  const linha = JSON.stringify({ ...item, em: new Date().toISOString() });
  fs.mkdirSync(path.dirname(FILA), { recursive: true });
  fs.appendFileSync(FILA, linha + '\n');
  console.log('[atendimento]', linha);
  return Promise.resolve();
}

function sessaoDe(jid) {
  if (!sessoes.has(jid)) sessoes.set(jid, fluxo.novaSessao());
  return sessoes.get(jid);
}

async function handleMessage(m, sock) {
  if (!sock) return;
  const jid = m.key.remoteJid;
  if (!jid || jid === 'status@broadcast' || jid.endsWith('@g.us')) return;
  if (m.key.fromMe) return;
  const texto = agente.textoDe(m);
  if (!texto) return;
  const telefone = agente.numeroDeMensagem(m);
  console.log('[mensagem] jid=', jid, 'alt=', m.key.remoteJidAlt || null, 'telefone=', telefone);
  // Números sem resposta valem antes de qualquer outro fluxo: nem
  // boas-vindas, nem aviso de novo usuário, nem menu.
  if (telefone && config.NUMEROS_SEM_RESPOSTA.includes(telefone)) return;
  const novo = telefone ? usuarios.ehNovo(telefone) : false;
  const sessao = sessaoDe(jid);
  const respostas = await fluxo.processar(sessao, texto, { telefone, clinica, registrarAtendimento });
  if (!respostas.length) return;
  if (novo) {
    usuarios.registrar(telefone);
    // Paciente já agendada vai direto para a atendente (fluxo), então a
    // boas-vindas é só uma linha curta, sem o menu junto.
    if (sessao.etapa === 'atendimento_humano') {
      respostas.unshift('Seja bem-vinda à MH Cuidar! 🌸 É a primeira vez que você fala com a gente por aqui.');
    } else {
      respostas.unshift(BOAS_VINDAS);
    }
    // Aviso para a clínica (v1.3.0): vai para AVISOS_PARA, ou, se vazio,
    // para o próprio WhatsApp da MH (conversa consigo mesma), o mesmo
    // canal dos avisos do PEPMH. Se o WhatsApp estiver fora, fica na
    // fila de avisos e sai quando voltar. Não trava a resposta à paciente.
    try {
      await avisos.avisar(textoAvisoNovoUsuario(telefone, texto));
    } catch (e) {
      console.log('[novo-usuario] falha ao avisar a clínica:', e.message);
    }
  }
  for (const r of respostas) {
    await sock.sendMessage(jid, { text: r });
  }
}

function iniciar() {
  agente.iniciar(handleMessage);
}

module.exports = { iniciar, handleMessage, registrarAtendimento, BOAS_VINDAS };
