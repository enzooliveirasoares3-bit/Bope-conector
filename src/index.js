const { login } = require('./bot');
const { startApi } = require('./api');

(async () => {
  startApi();
  await login();
})().catch(error => {
  console.error('Falha ao iniciar o conector:', error);
  process.exit(1);
});
