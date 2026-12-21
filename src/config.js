require('dotenv').config();

const required = ['DISCORD_TOKEN', 'TEST_GUILD_ID', 'API_SECRET'];
for (const key of required) {
  if (!process.env[key] || process.env[key].startsWith('COLOQUE_') || process.env[key].startsWith('SUBSTITUA_')) {
    throw new Error(`Configure ${key} no arquivo .env antes de iniciar.`);
  }
}
if (!/^\d{17,20}$/.test(process.env.TEST_GUILD_ID)) {
  throw new Error('TEST_GUILD_ID inválido. Informe o ID numérico do servidor de TESTE.');
}
if (process.env.API_SECRET.length < 32) {
  throw new Error('API_SECRET precisa ter pelo menos 32 caracteres.');
}

module.exports = {
  token: process.env.DISCORD_TOKEN,
  testGuildId: process.env.TEST_GUILD_ID,
  apiSecret: process.env.API_SECRET,
  port: Number(process.env.PORT || 3000),
  databasePath: process.env.DATABASE_PATH || './data/bope-test.sqlite',
  timezone: process.env.TIMEZONE || 'America/Sao_Paulo'
};
