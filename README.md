# BOPE Reduto Online — Conector Discord (modo de teste)

Versão inicial do backend. O projeto é deliberadamente restrito a **um único servidor Discord de teste**, definido por `TEST_GUILD_ID`. Os comandos slash são registrados apenas nesse servidor; eventos de outros servidores são ignorados.

## O que esta versão faz

- Conecta o bot ao Discord usando `Guilds` e `GuildMembers` intents.
- Faz uma sincronização inicial dos membros do servidor de teste.
- Registra entrada, saída e alterações de cargos em SQLite.
- Expõe uma API autenticada para o portal registrar o primeiro acesso diário de cada membro, no fuso `America/Sao_Paulo`.
- Disponibiliza `/conector-teste`, `/chamada` e `/historico`.
- Mantém dados de teste em `data/bope-test.sqlite`.

## O que ainda não faz

- Não publica comunicados automaticamente entre portal e Discord.
- Não lê o banco `claude.use("db")` do HTML. O ambiente desse banco precisa de uma ponte autenticada e documentada.
- Não consegue identificar acesso ao portal até que o HTML existente envie `POST /api/portal/access` após autenticar o membro e validar o vínculo com o Discord.
- Não deve ser instalado no servidor oficial nesta fase.

## Requisitos

- Node.js 20 ou superior.
- Aplicação/bot criada no Discord Developer Portal.
- Servidor privado de teste.

## Configuração

1. Copie `.env.example` para `.env`.
2. Preencha `DISCORD_TOKEN`, `TEST_GUILD_ID` e `API_SECRET`.
3. No Discord Developer Portal, habilite **Server Members Intent** em Bot > Privileged Gateway Intents.
4. Convide o bot somente para o servidor de teste com os escopos `bot` e `applications.commands`. Permissões mínimas: View Channels, Send Messages e Read Message History. Não conceda Administrator nem Manage Server.
5. Execute `npm install` e `npm start`.

O token deve ficar apenas no `.env` do servidor de hospedagem. Nunca envie o token no chat, GitHub ou prints.

## API para o portal

`POST /api/portal/access`

Headers:

- `Content-Type: application/json`
- `x-bope-api-key: SUA_API_SECRET`

Body:

```json
{
  "discordId": "123456789012345678",
  "memberName": "Nome do membro",
  "memberRole": "Operador"
}
```

O `discordId` precisa vir de um vínculo de conta validado. Não aceite um ID digitado livremente pelo usuário sem verificação. O endpoint registra somente a primeira entrada daquele membro naquele dia; acessos seguintes não sobrescrevem o horário.

## Rotas

- `GET /health` — status e ID do servidor autorizado (sem segredo).
- `POST /api/portal/access` — registrar presença (autenticada).
- `GET /api/attendance/today` — chamada do dia (autenticada).
- `GET /api/members` — membros sincronizados (autenticada).
- `GET /api/events?limit=50` — eventos recentes (autenticada).

## Segurança e teste

- `TEST_GUILD_ID` é obrigatório; sem ele o processo não inicia.
- A aplicação registra comandos apenas no servidor de teste.
- Nenhum código contém o token ou a chave de API.
- Use uma base de dados exclusiva de teste. Não aponte para produção.
- Antes de produção, revisar autenticação do portal, política de retenção, backups, rate limits e permissões do bot.
