# Agente de WhatsApp da clínica — instruções para o Claude Code

Agente de WhatsApp da MH Cuidar no número +55 75 98108-9146: agenda Gineco na Clínica Única e, para MH Cuidar em Muritiba, manda o link oficial https://mhcuidar.com.br/ sem reservar direto. Dono: Harrison Costa. Comunicação e interface sempre em português (pt-BR).

## Stack e onde fica cada coisa

- Node 22 + Baileys: `src/server.js`, `src/agente.js`, `src/bot.js`, `src/clinica.js`, `src/avisos.js`, dados em `data/`.
- Railway: agente-whatsapp-clinica-production.up.railway.app. Comandos: `npm start`, `npm test` (scripts/test-fluxo.cjs).

## Regras que não mudam

- **IA do produto é só Gemini** (Google), nunca OpenAI. Nunca cole chave, senha ou token no código ou no chat; credencial só em variável de ambiente ou no cofre seguro.
- Comunicação e interface sempre em português (pt-BR), tom natural, sem emojis decorativos.
- Nada de nova exposição pública (link, túnel, funnel), gasto ou serviço pago sem aprovação do Harrison.
- **OFFLINE desde 10/12/2026 por ordem do Harrison. Só volta com aprovação explícita dele.** Deployment removido; serviço, volume, variáveis e sessão preservados.
- Nunca inventar preço, nunca diagnosticar, nunca cancelar consulta; paciente já agendada vai direto para atendente humano.
- Lista de NÃO responder fica em variável de ambiente, nunca no repositório; a correção do LID da v1.3.0 não tem teste real, não afirmar que o bloqueio funciona.
- Sempre "Doutora Mayara Miranda" por extenso.
## Como trabalhar gastando pouco crédito

- Uma tarefa por sessão, descrita em uma frase. Terminou, encerre a sessão; assunto novo, sessão nova.
- Antes de executar mudança grande, apresente o plano curto e espere aprovação.
- Leia só os arquivos da tarefa. Não varra o repositório inteiro para se localizar; se não souber onde algo fica, pergunte ou use busca pontual por nome.
- Não releia arquivo que já está no contexto da sessão.
- Implemente e teste na mesma tarefa, com o comando indicado acima quando houver.
- Commit pequeno e descritivo ao fim de cada tarefa aprovada, em português.
- Se algo falhar duas vezes do mesmo jeito, pare e relate o erro em vez de insistir em tentativas caras.

## Estado em 16/12/2026

- Ao religar, com aprovação: verificar health, conexão, contagem da lista de bloqueio e teste real com "oi" antes de anunciar que funciona.
