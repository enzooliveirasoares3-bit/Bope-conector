const { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const config = require('./config');
const { saveMember, recordEvent, stmts, dayInZone } = require('./db');

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers] });
const commands = [
  new SlashCommandBuilder().setName('conector-teste').setDescription('Verifica se o conector está ativo neste servidor de teste.'),
  new SlashCommandBuilder().setName('chamada').setDescription('Mostra os acessos registrados no portal hoje.'),
  new SlashCommandBuilder().setName('historico').setDescription('Mostra os eventos recentes de membros.').setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
].map(c => c.toJSON());

client.once('ready', async () => {
  console.log(`Bot conectado como ${client.user.tag}`);
  const rest = new REST({ version: '10' }).setToken(config.token);
  await rest.put(Routes.applicationGuildCommands(client.user.id, config.testGuildId), { body: commands });
  console.log(`Comandos publicados exclusivamente no servidor de teste ${config.testGuildId}.`);
  const guild = await client.guilds.fetch(config.testGuildId);
  const members = await guild.members.fetch();
  for (const member of members.values()) {
    if (!member.user.bot) saveMember(member);
  }
  console.log(`Sincronização inicial concluída: ${members.size} membros encontrados no servidor de teste.`);
});

client.on('guildMemberAdd', member => {
  if (member.guild.id !== config.testGuildId || member.user.bot) return;
  const roles = saveMember(member);
  recordEvent(member.id, 'member_join', { username: member.user.username, roles });
});
client.on('guildMemberRemove', member => {
  if (member.guild.id !== config.testGuildId || member.user.bot) return;
  const now = new Date().toISOString();
  stmts.markLeft.run(now, now, member.id);
  recordEvent(member.id, 'member_leave', { username: member.user.username });
});
client.on('guildMemberUpdate', (oldMember, newMember) => {
  if (newMember.guild.id !== config.testGuildId || newMember.user.bot) return;
  const before = oldMember.roles.cache.filter(r => r.id !== oldMember.guild.id).map(r => ({ id: r.id, name: r.name }));
  const after = saveMember(newMember);
  const beforeIds = before.map(r => r.id).sort().join(',');
  const afterIds = after.map(r => r.id).sort().join(',');
  if (beforeIds !== afterIds) recordEvent(newMember.id, 'roles_update', { before, after });
});

client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.guildId !== config.testGuildId) {
    return interaction.reply({ content: 'Este conector está bloqueado fora do servidor de teste.', ephemeral: true });
  }
  if (interaction.commandName === 'conector-teste') {
    return interaction.reply({ content: `Conector ativo. Servidor de teste autorizado: ${interaction.guild.name}. Nenhuma ação é enviada ao servidor oficial.`, ephemeral: true });
  }
  if (interaction.commandName === 'chamada') {
    const day = dayInZone();
    const rows = stmts.getAttendance.all(day);
    const active = stmts.activeMembers.all();
    const byId = new Map(rows.map(x => [x.discord_id, x]));
    const lines = active.map(member => {
      const entry = byId.get(member.discord_id);
      if (!entry) return `• **${member.display_name}** — **Não entrou**`;
      const time = new Date(entry.first_entered_at).toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' });
      return `• **${entry.member_name}** — Entrou às ${time}`;
    });
    const body = lines.length ? lines.join('\n') : 'Nenhum membro ativo sincronizado no servidor de teste.';
    const present = rows.length;
    const absent = Math.max(active.length - present, 0);
    const embed = new EmbedBuilder().setTitle(`Chamada do portal — ${day}`).setDescription(body.slice(0, 4000)).setFooter({ text: `${present} entrou(aram) • ${absent} não entrou(aram) • horário de Brasília` });
    return interaction.reply({ embeds: [embed], ephemeral: true });
  }
  if (interaction.commandName === 'historico') {
    const rows = stmts.history.all(12);
    const body = rows.length ? rows.map(x => `• <t:${Math.floor(new Date(x.occurred_at).getTime()/1000)}:f> — **${x.event_type}** — <@${x.discord_id}>`).join('\n') : 'Nenhum evento registrado.';
    return interaction.reply({ content: body.slice(0, 1900), ephemeral: true });
  }
});
client.on('error', error => {
  console.error('ERRO DO CLIENT DISCORD:', error);
});

client.on('shardError', error => {
  console.error('ERRO DE CONEXÃO DISCORD:', error);
});
module.exports = { client, login: () => client.login(config.token) };
