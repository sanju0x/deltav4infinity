"use strict";

const db = require("../db");

const statements = {
    get: db.prepare("SELECT * FROM guild_settings WHERE guild_id = ?"),
    insertDefault: db.prepare("INSERT OR IGNORE INTO guild_settings (guild_id) VALUES (?)"),
    setPrefix: db.prepare("UPDATE guild_settings SET prefix = ? WHERE guild_id = ?"),
    setDisabledCommands: db.prepare("UPDATE guild_settings SET disabled_commands = ? WHERE guild_id = ?"),
    setModLogChannel: db.prepare("UPDATE guild_settings SET mod_log_channel = ? WHERE guild_id = ?"),
    setDjRole: db.prepare("UPDATE guild_settings SET dj_role_id = ? WHERE guild_id = ?")
};

function getGuildSettings(guildId) {
    const existing = statements.get.get(guildId);
    if (existing) return existing;
    statements.insertDefault.run(guildId);
    return statements.get.get(guildId);
}

function setPrefix(guildId, prefix) {
    getGuildSettings(guildId);
    statements.setPrefix.run(prefix, guildId);
}

function disabledCommands(guildId) { try { return JSON.parse(getGuildSettings(guildId).disabled_commands || "[]"); } catch { return []; } }
function setCommandDisabled(guildId, command, disabled) { const values = new Set(disabledCommands(guildId)); disabled ? values.add(command) : values.delete(command); statements.setDisabledCommands.run(JSON.stringify([...values]), guildId); }

function setModLogChannel(guildId, channelId) {
    getGuildSettings(guildId);
    statements.setModLogChannel.run(channelId, guildId);
}

function setDjRole(guildId, roleId) {
    getGuildSettings(guildId);
    statements.setDjRole.run(roleId, guildId);
}

module.exports = { getGuildSettings, setPrefix, disabledCommands, setCommandDisabled, setModLogChannel, setDjRole };
