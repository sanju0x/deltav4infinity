"use strict";

const db = require("../db");

const statements = {
    addWarning: db.prepare(
        "INSERT INTO warnings (guild_id, user_id, moderator_id, reason, created_at) VALUES (?, ?, ?, ?, ?)"
    ),
    getWarnings: db.prepare(
        "SELECT * FROM warnings WHERE guild_id = ? AND user_id = ? ORDER BY created_at DESC"
    ),
    clearWarnings: db.prepare("DELETE FROM warnings WHERE guild_id = ? AND user_id = ?"),
    removeWarning: db.prepare("DELETE FROM warnings WHERE id = ? AND guild_id = ?"),
    countWarnings: db.prepare("SELECT COUNT(*) AS count FROM warnings WHERE guild_id = ? AND user_id = ?"),

    addModLog: db.prepare(
        `INSERT INTO mod_logs (guild_id, user_id, moderator_id, action, reason, duration_ms, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
    ),
    getModLogs: db.prepare(
        "SELECT * FROM mod_logs WHERE guild_id = ? AND user_id = ? ORDER BY created_at DESC LIMIT ?"
    )
};

function addWarning(guildId, userId, moderatorId, reason) {
    return statements.addWarning.run(guildId, userId, moderatorId, reason ?? "No reason provided", Date.now());
}

function getWarnings(guildId, userId) {
    return statements.getWarnings.all(guildId, userId);
}

function clearWarnings(guildId, userId) {
    return statements.clearWarnings.run(guildId, userId);
}

function removeWarning(guildId, warningId) {
    return statements.removeWarning.run(warningId, guildId);
}

function countWarnings(guildId, userId) {
    return statements.countWarnings.get(guildId, userId).count;
}

function logAction(guildId, userId, moderatorId, action, reason, durationMs = null) {
    return statements.addModLog.run(guildId, userId, moderatorId, action, reason ?? null, durationMs, Date.now());
}

function getModLogs(guildId, userId, limit = 25) {
    return statements.getModLogs.all(guildId, userId, limit);
}

module.exports = {
    addWarning,
    getWarnings,
    clearWarnings,
    removeWarning,
    countWarnings,
    logAction,
    getModLogs
};
