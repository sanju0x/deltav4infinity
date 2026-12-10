"use strict";
const { hasPermissions, canModerate } = require("../core/permissions");
const store = require("../../database/helpers/moderation");
const { audit } = require("./automod");
async function moderate(client, guildId, channel, actorId, action, userId, value, reason = "No reason provided") {
    const guild = client.guilds.get(guildId);
    channel = guild?.channels.get(channel.id) || channel;
    const actor = guild?.members.get(actorId);
    if (!guild || !hasPermissions(actor, [action === "slowmode" ? "manageChannels" : "moderateMembers"])) return "You do not have permission to use this moderation action.";
    if (action === "slowmode") {
        const seconds = Number(value);
        if (!Number.isInteger(seconds) || seconds < 0 || seconds > 21600) return "Choose a slowmode between 0 and 21600 seconds.";
        if (!channel.permissionsOf(actorId).has("manageChannels") || !channel.permissionsOf(client.user.id).has("manageChannels")) return "You and Delta need Manage Channels in this channel.";
        await channel.edit({ rateLimitPerUser: seconds }, reason);
        await audit(client, guildId, actorId, actorId, "slowmode", `Channel <#${channel.id}>: ${seconds}s. ${reason}`);
        return seconds ? `Slowmode set to ${seconds} seconds.` : "Slowmode disabled.";
    }
    if (!/^\d{17,20}$/.test(userId || "")) return "Mention a member or supply a valid user ID.";
    if (action === "history") {
        const rows = store.getModLogs(guildId, userId, 10);
        return rows.length ? rows.map(row => `Case #${row.id} · **${row.action}** · <t:${Math.floor(row.created_at / 1000)}:R>\n${String(row.reason || "No reason").slice(0, 200)}`).join("\n\n") : "No moderation history for that member.";
    }
    const target = guild.members.get(userId);
    // Fail closed if a target cannot be checked against the current role hierarchy.
    if (!target) return "That member must be in the server to edit their warnings.";
    const check = canModerate(guild, actor, target);
    if (!check.ok) return check.reason;
    if (action === "clearwarnings") {
        const result = store.clearWarnings(guildId, userId);
        await audit(client, guildId, userId, actorId, "warnings-clear", reason);
        return `Removed ${result.changes} warning(s).`;
    }
    if (action === "unwarn") {
        const id = Number(value);
        if (!Number.isSafeInteger(id) || !store.getWarnings(guildId, userId).some(warning => warning.id === id)) return "That warning does not belong to this member in this server.";
        store.removeWarning(guildId, id);
        await audit(client, guildId, userId, actorId, "warning-remove", `Warning #${id}: ${reason}`);
        return `Removed warning #${id}.`;
    }
    return "Use mod slowmode <seconds>, history <user>, clearwarnings <user> [reason], or unwarn <user> <warning-id> [reason].";
}
module.exports = { moderate };
