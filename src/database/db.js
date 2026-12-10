"use strict";

const path = require("node:path");
const fs = require("node:fs");
const Database = require("better-sqlite3");
const logger = require("../functions/core/logger");

const DATA_DIR = path.join(__dirname, "..", "..", "data");
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new Database(path.join(DATA_DIR, "bot.sqlite"));

db.pragma("journal_mode = WAL");
db.pragma("synchronous = NORMAL");
db.pragma("foreign_keys = ON");

db.exec(`
    CREATE TABLE IF NOT EXISTS guild_settings (
        guild_id        TEXT PRIMARY KEY,
        prefix          TEXT,
        disabled_commands TEXT NOT NULL DEFAULT '[]',
        mod_log_channel TEXT,
        dj_role_id      TEXT,
        default_volume  INTEGER DEFAULT 65,
        twenty_four_seven INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS warnings (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        guild_id    TEXT NOT NULL,
        user_id     TEXT NOT NULL,
        moderator_id TEXT NOT NULL,
        reason      TEXT,
        created_at  INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_warnings_guild_user ON warnings (guild_id, user_id);

    CREATE TABLE IF NOT EXISTS mod_logs (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        guild_id    TEXT NOT NULL,
        user_id     TEXT NOT NULL,
        moderator_id TEXT NOT NULL,
        action      TEXT NOT NULL,
        reason      TEXT,
        duration_ms INTEGER,
        created_at  INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_modlogs_guild_user ON mod_logs (guild_id, user_id);

    CREATE TABLE IF NOT EXISTS music_settings (
        guild_id       TEXT PRIMARY KEY,
        volume         INTEGER DEFAULT 65,
        twenty_four_seven INTEGER DEFAULT 0,
        twenty_four_seven_channel_id TEXT,
        text_channel_id TEXT,
        search_source  TEXT NOT NULL DEFAULT 'ytsearch',
        autoplay       INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS maintenance_runs (
        id                   INTEGER PRIMARY KEY AUTOINCREMENT,
        requested_by         TEXT NOT NULL,
        slash_command_count  INTEGER NOT NULL,
        prefix_command_count INTEGER NOT NULL,
        event_count          INTEGER NOT NULL,
        created_at           INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_maintenance_runs_created_at ON maintenance_runs (created_at);

    CREATE TABLE IF NOT EXISTS bot_settings (
        setting_key   TEXT PRIMARY KEY,
        setting_value TEXT NOT NULL,
        updated_at    INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS blacklist (key TEXT PRIMARY KEY, profile TEXT NOT NULL);

    CREATE TABLE IF NOT EXISTS no_prefix_users (
        user_id     TEXT PRIMARY KEY,
        added_by    TEXT NOT NULL,
        added_at    INTEGER NOT NULL
    );

`);


const guildSettingColumns = db.prepare("PRAGMA table_info(guild_settings)").all();
if (!guildSettingColumns.some((column) => column.name === "disabled_commands")) {
    db.exec("ALTER TABLE guild_settings ADD COLUMN disabled_commands TEXT NOT NULL DEFAULT '[]'");
}

db.transaction(() => {
    const columns = db.prepare("PRAGMA table_info(guild_settings)").all();
    for (const field of ["tripwire_channel", "tripwire_action", "tripwire_notice"]) {
        if (!columns.some(column => column.name === field)) db.exec("ALTER TABLE guild_settings ADD COLUMN " + field + " TEXT");
    }
}).immediate();

const musicSettingColumns = db.prepare("PRAGMA table_info(music_settings)").all();
if (!musicSettingColumns.some((column) => column.name === "search_source")) {
    db.exec("ALTER TABLE music_settings ADD COLUMN search_source TEXT NOT NULL DEFAULT 'ytsearch'");
}
if (!musicSettingColumns.some((column) => column.name === "twenty_four_seven_channel_id")) {
    db.exec("ALTER TABLE music_settings ADD COLUMN twenty_four_seven_channel_id TEXT");
}
if (!musicSettingColumns.some((column) => column.name === "autoplay")) {
    db.exec("ALTER TABLE music_settings ADD COLUMN autoplay INTEGER DEFAULT 0");
}


logger.success(`SQLite database ready at ${path.join(DATA_DIR, "bot.sqlite")}`);

module.exports = db;
