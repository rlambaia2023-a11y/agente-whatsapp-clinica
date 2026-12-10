// Teste local do fluxo, sem WhatsApp e sem Gemini.
// Roda: npm test
// A lista de números sem resposta vem por variável de ambiente; no teste
// usa um número fictício, para nenhum número real ficar no repositório.
// DATA_DIR vai para um diretório temporário, para o arquivo de usuários
// conhecidos e a fila de avisos do teste não tocarem em data/ real.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
process.env.NUMEROS_SEM_RESPOSTA = '5571000000000';
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'agente-teste-'));
const assert = require('node:assert');
const fluxo = require('../src/fluxo');
const agente = require('../src/agente');
const usuarios = require('../src/usuarios');
const bot = require('../src/bot');

const chamadas = { agendar: [] };
const fila = [];
const clinicaMock = {
  async getClinica() {
    return { clinica: { locais: [
      { id: 'maraclin', nome: 'Clínica Maraclin', endereco: 'R. Dr. Maurício Rebouças, 118', cidade: 'Maragogipe, BA', horario: 'Segunda a sexta, 06:00 às 16:00', reservavel: true },
      { id: 'santa-casa-sao-felix', nome: 'Santa Casa de Misericórdia São Félix', endereco: 'Rua Nova, 1', cidade: 'São Félix, BA', horario: 'Segunda a sexta, 08:00 às 17:00', reservavel: true },
    ] } };
  },
  async disponibilidade(data, localId) {
    return { ok: true, slots: ['08:00', '09:00', '10:00'].map((hora) => ({ hora, livre: true })) };
  },
  async agendar(dados) {
    chamadas.agendar.push(dados);
    return { ok: true, agendamento: { ...dados, codigo: 'TESTE123', status: 'aguardando' } };
  },
  async meusAgendamentos() {
    return { ok: true, agendamentos: [{ data: '2026-11-12', hora: '09:00', tipoConsulta: 'Consulta ginecológica', localId: 'maraclin', status: 'aguardando' }] };
  },
};
const deps = { telefone: '5575999999999', clinica: clinicaMock, registrarAtendimento: async (i) => { fila.push(i); } };

async function conversa(mensagens) {
  const sessao = fluxo.novaSessao();
  const todas = [];
  for (const m of mensagens) {
    const r = await fluxo.processar(sessao, m, deps);
    todas.push(...r);
  }
  return todas;
}

async function conversaDeps(mensagens, depsCustom) {
  const sessao = fluxo.novaSessao();
  const todas = [];
  for (const m of mensagens) {
    const r = await fluxo.processar(sessao, m, depsCustom);
    todas.push(...r);
  }
  return todas;
}

(async () => {
  // Datas em pt-BR, relativas a hoje (o teste antigo fixava 11/11/2026 e
  // passou a falhar nos dias seguintes; hoje/amanhã valem em qualquer dia).
  const hoje = fluxo.hojeSP(0);
  const amanha = fluxo.hojeSP(1);
  assert.strictEqual(fluxo.parseData('amanhã'), amanha);
  assert.strictEqual(fluxo.parseData('hoje'), hoje);
  const daqui10 = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
  daqui10.setDate(daqui10.getDate() + 10);
  const ddmm = `${String(daqui10.getDate()).padStart(2, '0')}/${String(daqui10.getMonth() + 1).padStart(2, '0')}`;
  const iso10 = `${daqui10.getFullYear()}-${String(daqui10.getMonth() + 1).padStart(2, '0')}-${String(daqui10.getDate()).padStart(2, '0')}`;
  assert.strictEqual(fluxo.parseData(ddmm), iso10);

  // Fluxo completo de agendamento.
  let r = await conversa(['oi', '1', '1', 'amanhã', '09:00', '1', 'Maria da Silva', 'sim']);
  assert.ok(r.some((x) => x.includes('Consulta agendada')), 'deveria confirmar o agendamento');
  assert.ok(r.some((x) => x.includes('TESTE123')), 'deveria mostrar o código');
  assert.strictEqual(chamadas.agendar.length, 1);
  assert.strictEqual(chamadas.agendar[0].nome, 'Maria da Silva');
  assert.strictEqual(chamadas.agendar[0].telefone, '5575999999999');
  assert.strictEqual(chamadas.agendar[0].localId, 'maraclin');
  assert.strictEqual(chamadas.agendar[0].data, amanha);

  // MH Cuidar em Muritiba: manda o link, não agenda direto.
  r = await conversa(['2']);
  assert.ok(r.some((x) => x.includes('mhcuidar.com.br')), 'deveria mandar o link do MH Cuidar');
  assert.ok(r.some((x) => x.includes('Paulo Souto')), 'deveria mostrar o endereço de Muritiba');

  // Mensagem que o agente não entende: não diz "não entendi", mostra
  // o menu novo, com o site mhcuidar.com.br e só as opções 1 a 5.
  r = await conversa(['blablabla xyz']);
  assert.ok(r.some((x) => x.includes('mhcuidar.com.br')), 'mensagem desconhecida deveria mostrar o menu com o site');
  assert.ok(r.some((x) => x.includes('Falar com uma atendente')), 'menu deveria ter a opção 5');
  assert.ok(!r.some((x) => x.toLowerCase().includes('não entendi')), 'menu não deveria dizer "não entendi"');
  assert.ok(!r.some((x) => x.includes('Vídeos e redes sociais')), 'menu novo não deveria ter a opção 6');

  // Redes sociais: palavra TikTok devolve os links (a opção 6 saiu do menu).
  r = await conversa(['quero ver os vídeos no tiktok']);
  assert.ok(r.some((x) => x.includes('tiktok.com/@mh.cuidarsaude')), 'pedido de vídeos deveria mostrar o TikTok');
  assert.ok(r.some((x) => x.includes('instagram.com/mh.cuidarsaude')), 'pedido de vídeos deveria mostrar o Instagram da clínica');

  // Minhas consultas.
  r = await conversa(['3']);
  assert.ok(r.some((x) => x.includes('Suas consultas')), 'deveria listar consultas');

  // Horários e endereços, sem inventar preço.
  r = await conversa(['4']);
  assert.ok(r.some((x) => x.includes('Maraclin')), 'deveria listar locais');

  // Valores: não inventa preço.
  r = await conversa(['quanto custa a consulta?']);
  assert.ok(r.some((x) => x.includes('particular')), 'deveria dizer que é particular sem inventar valor');
  assert.ok(!r.some((x) => /R\$ ?\d/.test(x)), 'não pode inventar preço');

  // Dúvida clínica: não diagnostica.
  r = await conversa(['estou com dor e corrimento, o que pode ser?']);
  assert.ok(r.some((x) => x.includes('não consigo avaliar sintomas')), 'não pode dar diagnóstico');

  // Remarcar vai para a fila da atendente, sem cancelar nada.
  r = await conversa(['quero remarcar minha consulta para sexta']);
  assert.ok(r.some((x) => x.includes('qual consulta')), 'deveria pedir detalhe da remarcação');
  r = await conversa(['remarcar', 'a de amanhã 9h para sexta 10h']);
  assert.strictEqual(fila.filter((f) => f.tipo === 'remarcacao').length, 1, 'remarcação deve ir para a fila');

  // Atendente.
  r = await conversa(['falar com atendente']);
  assert.strictEqual(fila.filter((f) => f.tipo === 'atendente').length, 1, 'atendente deve ir para a fila');

  // Paciente já salva na agenda (consulta futura): não passa pelo menu,
  // vai direto para a atendente humana, com o nome e a consulta marcada.
  const antesAtendente = fila.filter((f) => f.tipo === 'atendente').length;
  const clinicaFuturo = {
    ...clinicaMock,
    async meusAgendamentos() {
      return { ok: true, agendamentos: [{ data: amanha, hora: '09:00', tipoConsulta: 'Pré-natal', localId: 'maraclin', status: 'aguardando', nome: 'Maria da Silva' }] };
    },
  };
  r = await conversaDeps(['oi'], { ...deps, clinica: clinicaFuturo });
  assert.ok(r.some((x) => x.includes('Maria')), 'deveria chamar a paciente pelo nome');
  assert.ok(r.some((x) => x.includes('Pré-natal')), 'deveria mostrar a consulta marcada');
  assert.ok(r.some((x) => x.includes('atendente')), 'deveria encaminhar para a atendente');
  assert.ok(!r.some((x) => x.includes('O que você precisa?')), 'não deveria mostrar o menu do agente');
  assert.strictEqual(fila.filter((f) => f.tipo === 'atendente').length, antesAtendente + 1, 'encaminhamento deve ir para a fila da atendente');

  // Número sem resposta: o agente ignora em silêncio, sem menu, sem
  // consulta à agenda e sem registrar atendimento.
  const antesFila = fila.length;
  r = await conversaDeps(['oi'], { ...deps, telefone: '5571000000000' });
  assert.deepStrictEqual(r, [], 'número sem resposta não deveria receber nada');
  assert.strictEqual(fila.length, antesFila, 'número sem resposta não deveria ir para a fila');

  // LID: quando o WhatsApp entrega a conversa com LID no remoteJid, o
  // número real vem no remoteJidAlt e é ele que vale para o bloqueio.
  // Sem isso, um número bloqueado que chega via LID passava pelo menu.
  assert.strictEqual(
    agente.numeroDeMensagem({ key: { remoteJid: '123456@lid', remoteJidAlt: '5571000000000@s.whatsapp.net' } }),
    '5571000000000', 'LID deveria resolver o número pelo remoteJidAlt');
  assert.strictEqual(
    agente.numeroDeMensagem({ key: { remoteJid: '5575999999999@s.whatsapp.net' } }),
    '5575999999999', 'sem LID deveria usar o remoteJid');
  assert.strictEqual(
    agente.numeroDeMensagem({ key: { remoteJid: '123456@lid' } }),
    '123456', 'sem Alt deveria cair para o remoteJid');

  // Novo usuário (v1.3.0): registro em arquivo, sem repetir.
  assert.strictEqual(usuarios.ehNovo('5575911112222'), true, 'número nunca visto deveria ser novo');
  assert.strictEqual(usuarios.registrar('5575911112222'), true, 'primeiro registro deveria dizer que era novo');
  assert.strictEqual(usuarios.ehNovo('5575911112222'), false, 'depois de registrar não deveria ser novo');
  assert.strictEqual(usuarios.registrar('5575911112222'), false, 'segundo registro não deveria dizer que era novo');
  assert.ok(fs.existsSync(path.join(process.env.DATA_DIR, 'usuarios-conhecidos.json')), 'deveria gravar o arquivo de usuários conhecidos');

  // Boas-vindas + aviso de novo usuário no bot: primeira mensagem recebe
  // a boas-vindas antes do menu; a segunda, do mesmo número, não.
  // A API da clínica é simulada aqui, para o teste não depender de rede.
  global.fetch = async () => ({ ok: true, json: async () => ({ ok: true, agendamentos: [] }) });
  const enviadas = [];
  const sockMock = { async sendMessage(jid, { text }) { enviadas.push({ jid, text }); } };
  const msg = (numero) => ({ key: { remoteJid: `${numero}@s.whatsapp.net` }, message: { conversation: 'oi' } });
  await bot.handleMessage(msg('5575922223333'), sockMock);
  assert.ok(enviadas.length >= 2, 'novo usuário deveria receber boas-vindas + menu');
  assert.ok(enviadas[0].text.includes('Seja bem-vinda'), 'primeira mensagem deveria ser a boas-vindas');
  assert.ok(enviadas.some((e) => e.text.includes('mhcuidar.com.br')), 'novo usuário deveria receber o menu');
  const avisoNovo = fs.readFileSync(path.join(process.env.DATA_DIR, 'avisos-pendentes.jsonl'), 'utf8');
  assert.ok(avisoNovo.includes('Novo usuário'), 'novo usuário deveria gerar aviso para a clínica');
  assert.ok(avisoNovo.includes('92222-3333'), 'o aviso deveria trazer o número do novo usuário');
  const antes = enviadas.length;
  await bot.handleMessage(msg('5575922223333'), sockMock);
  assert.ok(!enviadas.slice(antes).some((e) => e.text.includes('Seja bem-vinda')), 'segunda mensagem não deveria repetir a boas-vindas');

  // Novo usuário via LID: o número real vem no remoteJidAlt, e é ele
  // que vale para a boas-vindas — o LID sozinho não pode parecer novo.
  const enviadasLid = [];
  const sockLid = { async sendMessage(jid, { text }) { enviadasLid.push({ jid, text }); } };
  await bot.handleMessage({ key: { remoteJid: '999888@lid', remoteJidAlt: '5575933334444@s.whatsapp.net' }, message: { conversation: 'oi' } }, sockLid);
  assert.ok(enviadasLid[0].text.includes('Seja bem-vinda'), 'usuário novo via LID deveria receber boas-vindas');
  assert.ok(!usuarios.ehNovo('5575933334444'), 'usuário via LID deveria ficar registrado pelo número real');

  // Número sem resposta no bot: nem boas-vindas, nem menu, nem aviso.
  const enviadasBloq = [];
  const sockBloq = { async sendMessage(jid, { text }) { enviadasBloq.push({ jid, text }); } };
  await bot.handleMessage(msg('5571000000000'), sockBloq);
  assert.deepStrictEqual(enviadasBloq, [], 'número sem resposta não deveria receber nada no bot');
  assert.ok(usuarios.ehNovo('5571000000000'), 'número sem resposta não deveria virar usuário conhecido');

  console.log('OK — todos os testes do fluxo passaram.');
})().catch((e) => { console.error('FALHOU:', e.message); process.exit(1); });
