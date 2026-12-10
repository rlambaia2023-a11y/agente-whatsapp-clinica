# Agente de WhatsApp da clínica — MH Cuidar / Dra. Mayara Miranda

Atende clientes no WhatsApp do número **+55 75 98108-9146**.

## O que ele faz

1. **Agendar consulta na Clínica Única** (Dra. Mayara): Maraclin, Santa Casa de São Félix ou online. Consulta a disponibilidade real na API, mostra os horários livres, confirma com a paciente e grava o agendamento com `canal: whatsapp`.
2. **MH Cuidar em Muritiba**: não tem API pública para reservar direto, então o agente manda o link oficial de agendamento (PEPMH), com endereço e telefone.
3. **Ver minhas consultas**, **horários e endereços**, **remarcação** e **falar com atendente**. Remarcação e pedido de atendente vão para a fila `data/atendimento-pendente.jsonl`, para a clínica responder.
4. **Não inventa nada**: sem preço (o valor é informado pela clínica), sem diagnóstico (sintoma, exame e remédio vão para consulta), sem cancelar (a política da clínica é sem cancelamento pela página; remarcação vai para a equipe).
5. **Paciente já salva na agenda**: quem já tem consulta futura marcada (consultada pelo telefone na Clínica Única) não passa pelo menu do agente — vai direto para uma atendente humana, com o nome e a consulta marcada na mensagem e o pedido registrado na fila `data/atendimento-pendente.jsonl`.
5. **Vídeos e redes sociais**: divulga o TikTok, o Instagram da clínica e o Instagram da Doutora quando a paciente pede, e convida a seguir as redes ao confirmar um agendamento. Todo Reel novo vai para Facebook, Instagram e TikTok. A opção 6 saiu do menu na v1.2.1.
6. **Menu novo (v1.2.1)**: quando a mensagem não é entendida, o agente não diz "não entendi": mostra o menu com o site mhcuidar.com.br e só as opções 1 a 5.
7. **Números sem resposta (v1.2.2)**: números na variável `NUMEROS_SEM_RESPOSTA` (separados por vírgula, só dígitos) são ignorados em silêncio pelo agente — sem menu, sem consulta à agenda e sem registro na fila. Os números não ficam no repositório; a lista está em `NAO-ENVIAR.md`.
8. **Novo usuário (v1.3.0)**: quem nunca falou com o agente recebe primeiro uma mensagem de boas-vindas e depois o menu normal; na segunda vez em diante, só o menu. O número fica guardado em `data/usuarios-conhecidos.json` (volume, fora do repositório). Ao mesmo tempo, o agente manda um aviso para a clínica — `🔔 Novo usuário no WhatsApp da MH Cuidar`, com o número e a primeira mensagem — para `AVISOS_PARA`, ou, se vazio, para o próprio WhatsApp da MH (conversa consigo mesma), o mesmo canal dos avisos do PEPMH. Se o WhatsApp estiver fora, o aviso fica na fila e sai quando voltar. Números sem resposta não recebem boas-vindas nem geram aviso. Para o aviso chegar no seu número pessoal em vez do da clínica, defina `AVISOS_PARA` com o seu número (só dígitos, com DDI+DDD).

## Como funciona

- Conexão própria via Baileys (WhatsApp Web), mesmo padrão do agente de plantões do `mhcuidar-plantoes`. Sem custo por mensagem.
- Regras primeiro; Gemini Lite (`gemini-3.5-flash-lite`) só para entender texto livre quando as regras não classificam, com cache e parada imediata em 429. Sem `GEMINI_API_KEY`, funciona só com regras e menu. Só Gemini, nunca OpenAI.
- Sessão do WhatsApp em `data/wa-session/` (volume na Railway). QR de pareamento em `data/wa-qr.png` e em `GET /qr.png`.

## Rodar local

```bash
npm install
cp .env.example .env
npm test        # fluxo sem WhatsApp e sem Gemini
npm start       # porta 3108, gera o QR em data/wa-qr.png
```

Pareamento: escaneie o QR com o WhatsApp do número +55 75 98108-9146 (Aparelhos conectados → Conectar aparelho), ou use `POST /api/pareamento` com o número para receber o código de 8 caracteres.

## Endpoints

- `GET /health` — versão, estado do WhatsApp, IA e API da clínica.
- `GET /status` — estado da conexão e se a URL do Facebook está configurada.
- `GET /qr.png` — QR de pareamento, quando disponível (sem cache; sempre recarregue a imagem).
- `POST /api/reconectar` — reinicia a conexão.
- `POST /api/limpar-sessao` — apaga a sessão salva e força um novo pareamento (útil se o QR/código não conclui).
- `POST /api/pareamento` — `{ "numero": "5575981089146" }` devolve o código de 8 dígitos.

## Pareamento (QR ou código)

1. Confirme que o **celular com o chip do número do agente (+55 75 98108-9146)** está com internet e WhatsApp atualizado.
2. Abra `/qr.png?t=1` (ou adicione um número diferente a cada tentativa) e escaneie em **Aparelhos conectados → Conectar aparelho**. O QR expira/renova rápido — se demorar, recarregue a imagem e escaneie o novo.
3. Se o QR não concluir, tente o código: `POST /api/pareamento` e digite os 8 caracteres em **Aparelhos conectados → Conectar aparelho → Conectar com número de telefone**.
4. Se falhar repetidamente, limpe a sessão e gere um QR novo: `POST /api/limpar-sessao` e escaneie novamente.
5. Em hospedagem (Railway), use **volume persistente em `/app/data`**. Sem volume, a sessão se perde a cada deploy e será preciso parear de novo.

> Observação: este projeto usa uma correção do Baileys para o fluxo de pareamento (`companion_reg_refresh`) que pode impedir a conclusão do QR/código nas versões rc atuais.

## Variáveis

| Variável | Padrão |
| --- | --- |
| `CLINICA_API_URL` | https://clinica-unica-production.up.railway.app |
| `NUMERO_AGENTE` | 5575981089146 |
| `MH_CUIDAR_LINK` | https://mhcuidar.com.br/ |
| `FACEBOOK_URL` | https://www.facebook.com/people/Mhcuidar/61596125085494/ |
| `TIKTOK_URL` | https://www.tiktok.com/@mh.cuidarsaude |
| `INSTAGRAM_CLINICA_URL` | https://www.instagram.com/mh.cuidarsaude/ |
| `INSTAGRAM_DRA_URL` | https://www.instagram.com/dra.mayaramirandasilva/ |
| `GEMINI_API_KEY` | vazio (opcional) |
| `AVISOS_TOKEN` | chave dos avisos do PEPMH (mín. 24 caracteres; sem ela, `/api/avisar` recusa tudo) |
| `AVISOS_PARA` | número que recebe os avisos (vazio = o próprio WhatsApp da MH, conversa "mensagem para si") |
| `DATA_DIR` | `data/` local, `/app/data` na Railway (volume) |

> Novo usuário (v1.3.0): o aviso de novo usuário usa o mesmo `AVISOS_PARA` dos avisos do PEPMH. Se quiser receber no seu número pessoal, coloque-o em `AVISOS_PARA` na Railway.

## Deploy

Railway, com volume em `/app/data` para a sessão do WhatsApp não se perder a cada deploy. Sem volume, o pareamento precisa ser refeito após cada redeploy.
