const express = require('express');
const helmet = require('helmet');
const crypto = require('node:crypto');
const config = require('./config');
const { stmts, recordEvent, dayInZone } = require('./db');

const app = express();
app.use(helmet());
app.use(express.json({ limit: '32kb' }));
app.get('/health', (_req, res) => res.json({ ok: true, mode: 'TEST_ONLY', guildId: config.testGuildId }));
app.use('/api', (req, res, next) => {
  const supplied = req.get('x-bope-api-key') || '';
  const a = Buffer.from(supplied), b = Buffer.from(config.apiSecret);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.status(401).json({ error: 'unauthorized' });
  next();
});

// O portal chama este endpoint após autenticar o membro e confirmar o vínculo com o Discord.
app.post('/api/portal/access', (req, res) => {
  const { discordId, memberName, memberRole } = req.body || {};
  if (!/^\d{17,20}$/.test(String(discordId || '')) || typeof memberName !== 'string' || !memberName.trim() || memberName.length > 80) {
    return res.status(400).json({ error: 'discordId e memberName válidos são obrigatórios.' });
  }
  const day = dayInZone();
  const now = new Date().toISOString();
  const result = stmts.addAttendance.run(day, String(discordId), memberName.trim(), typeof memberRole === 'string' ? memberRole.slice(0, 50) : null, now);
  if (result.changes) recordEvent(String(discordId), 'portal_access', { day, memberName: memberName.trim(), memberRole: memberRole || null });
  return res.status(201).json({ ok: true, day, firstAccessToday: result.changes === 1 });
});

app.get('/api/attendance/today', (_req, res) => {
  const day = dayInZone();
  res.json({ day, entries: stmts.getAttendance.all(day) });
});
app.get('/api/members', (_req, res) => {
  const members = stmts.activeMembers.all().map(m => ({ ...m, roles: JSON.parse(m.roles_json) }));
  res.json({ members });
});
app.get('/api/events', (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
  const events = stmts.history.all(limit).map(e => ({ ...e, details: JSON.parse(e.details_json) }));
  res.json({ events });
});

function startApi() {
  return app.listen(config.port, () => console.log(`API de teste ativa na porta ${config.port}.`));
}
module.exports = { startApi };
