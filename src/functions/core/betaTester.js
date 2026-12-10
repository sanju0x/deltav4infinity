"use strict";

const config = require("../../settings/config");

async function isBetaTester(client, userId, member) {
    const roleId = config.betaTesterRoleId;
    if (!userId || !roleId) return false;
    // The role belongs to one server; check that server even for commands elsewhere.
    if (!config.betaTesterGuildId && member?.roles?.includes(roleId)) return true;
    const guildId = config.betaTesterGuildId || client.guilds?.find(guild => guild.roles.has(roleId))?.id;
    if (!guildId) return false;
    try {
        const verified = await client.getRESTGuildMember(guildId, userId);
        return Array.isArray(verified.roles) && verified.roles.includes(roleId);
    } catch { return false; }
}

module.exports = { isBetaTester };
