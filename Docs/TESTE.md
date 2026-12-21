# Roteiro de validação

1. Criar servidor Discord privado chamado `BOPE — Laboratório`.
2. Copiar o ID do servidor com o Modo Desenvolvedor do Discord ativado.
3. Criar `.env` a partir de `.env.example`; usar somente o ID do laboratório.
4. Habilitar Server Members Intent e convidar o bot apenas ao laboratório.
5. Iniciar o serviço e conferir `GET /health`.
6. No Discord, executar `/conector-teste`.
7. Adicionar um usuário de teste e conferir o evento `member_join` em `/api/events`.
8. Alterar um cargo e conferir `roles_update`.
9. Remover o usuário e conferir `member_leave`.
10. Testar `POST /api/portal/access` duas vezes com o mesmo Discord ID. A primeira resposta deve retornar `firstAccessToday: true`; a segunda, `false`.
11. Executar `/chamada` e conferir o primeiro horário registrado.
12. Reiniciar o serviço e confirmar que os registros persistem no SQLite.

Não usar membros reais nem dados do servidor oficial durante o teste inicial.
