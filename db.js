const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');
const { databasePath } = require('./config');

const absolute = path.resolve(databasePath);
fs.mkdirSync(path.dirname(absolute), { recursive: true });
const db = new Database(absolute);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(`
CREATE TABLE IF NOT EXISTS members (
  discord_id TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  display_name TEXT NOT NULL,
  roles_json TEXT NOT NULL DEFAULT '[]',
  joined_at TEXT,
  left_at TEXT,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS member_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  discord_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  details_json TEXT NOT NULL DEFAULT '{}',
  occurred_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS portal_attendance (
  day TEXT NOT NULL,
  discord_id TEXT NOT NULL,
  member_name TEXT NOT NULL,
  member_role TEXT,
  first_entered_at TEXT NOT NULL,
  PRIMARY KEY(day, discord_id)
);
CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  discord_message_id TEXT,
  created_at TEXT NOT NULL
);
`);

const stmts = {
  upsertMember: db.prepare(`INSERT INTO members(discord_id,username,display_name,roles_json,joined_at,left_at,updated_at)
    VALUES(@id,@username,@displayName,@roles,@joinedAt,NULL,@now)
    ON CONFLICT(discord_id) DO UPDATE SET username=excluded.username,display_name=excluded.display_name,roles_json=excluded.roles_json,left_at=NULL,updated_at=excluded.updated_at`),
  markLeft: db.prepare('UPDATE members SET left_at=?, updated_at=? WHERE discord_id=?'),
  event: db.prepare('INSERT INTO member_events(discord_id,event_type,details_json,occurred_at) VALUES(?,?,?,?)'),
  addAttendance: db.prepare(`INSERT OR IGNORE INTO portal_attendance(day,discord_id,member_name,member_role,first_entered_at) VALUES(?,?,?,?,?)`),
  getAttendance: db.prepare('SELECT * FROM portal_attendance WHERE day=? ORDER BY member_name COLLATE NOCASE'),
  history: db.prepare('SELECT * FROM member_events ORDER BY id DESC LIMIT ?'),
  activeMembers: db.prepare('SELECT * FROM members WHERE left_at IS NULL ORDER BY display_name COLLATE NOCASE'),
  member: db.prepare('SELECT * FROM members WHERE discord_id=?')
};

function saveMember(member) {
  const roles = member.roles.cache.filter(r => r.id !== member.guild.id).map(r => ({ id: r.id, name: r.name }));
  const now = new Date().toISOString();
  stmts.upsertMember.run({
    id: member.id,
    username: member.user.username,
    displayName: member.displayName || member.user.globalName || member.user.username,
    roles: JSON.stringify(roles),
    joinedAt: member.joinedAt?.toISOString() || null,
    now
  });
  return roles;
}
function recordEvent(id, type, details = {}) {
  stmts.event.run(id, type, JSON.stringify(details), new Date().toISOString());
}
function dayInZone(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

module.exports = { db, stmts, saveMember, recordEvent, dayInZone };
