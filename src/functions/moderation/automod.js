"use strict";
const db = require("../../database/db");
const { validateModeration } = require("./moderationConfig");
const { hasPermissions, botCanModerate } = require("../core/permissions");
const { addWarning, logAction } = require("../../database/helpers/moderation");
const logger = require("../core/logger");
const { createHash } = require("node:crypto");
db.exec("CREATE TABLE IF NOT EXISTS moderation_config (guild_id TEXT PRIMARY KEY, config TEXT NOT NULL)");
const recent = new Map();
const pending = new Set();
function saveModeration(guildId, config) {
    const clean = validateModeration(config);
    db.prepare("INSERT INTO moderation_config VALUES (?, ?) ON CONFLICT(guild_id) DO UPDATE SET config = excluded.config").run(guildId, JSON.stringify(clean));
}
function getModeration(guildId) {
    const row = db.prepare("SELECT config FROM moderation_config WHERE guild_id = ?").get(guildId);
    return validateModeration(row ? JSON.parse(row.config) : undefined);
}
function detect(message, rules, now = Date.now()) {
    const content = message.content || "";
    if (rules.blockInvites && /(?:discord\.gg|discord(?:app)?\.com\/invite)\s*\/\s*[\w-]+/i.test(content)) return "invite link";
    if (rules.blockLinks && /(?:https?:\/\/|www\.)\S+/i.test(content)) return "external link";
    if (rules.blockEveryone && message.mentionEveryone) return "everyone or here mention";
    if (rules.mentionLimit && new Set([...(message.mentions || []).map(user => user.id), ...(message.roleMentions || [])]).size + (message.mentionEveryone ? 1 : 0) >= rules.mentionLimit) return "excessive mentions";
    const normalized = content.normalize("NFKC").toLowerCase();
    if (rules.blockedWords.some(word => {
        const term = word.normalize("NFKC").toLowerCase();
        if (rules.wordMatchMode !== "whole") return normalized.includes(term);
        const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return new RegExp("(?:^|[^\\p{L}\\p{N}_])" + escaped + "(?=$|[^\\p{L}\\p{N}_])", "u").test(normalized);
    })) return "blocked word";
    if (rules.capsPercent) {
        const letters = content.match(/\p{L}/gu) || [];
        const uppercase = letters.filter(char => char !== char.toLowerCase()).length;
        if (letters.length >= rules.capsMinLength && uppercase / letters.length * 100 >= rules.capsPercent) return "excessive capitals";
    }
    if (rules.blockSpam || rules.blockDuplicates) {
        // Expire quiet members and bound memory even in very busy servers.
        for (const [key, entry] of recent) if (now - entry.last > 30000) recent.delete(key);
        if (recent.size >= 10000) recent.delete(recent.keys().next().value);
        const key = message.guildID + ":" + message.author.id;
        const entry = recent.get(key) || { times: [], last: now };
        const seconds = rules.spamWindowSeconds || 5;
        entry.times = entry.times.filter(item => now - item.time < seconds * 1000);
        const fingerprint = rules.blockDuplicates && normalized.trim() ? createHash("sha256").update(normalized.trim()).digest("hex") : null;
        entry.times.push({ time: now, fingerprint });
        // Only the most recent messages are needed for any supported threshold.
        entry.times = entry.times.slice(-20);
        entry.last = now; recent.set(key, entry);
        if (rules.blockSpam && entry.times.length >= (rules.spamMessageLimit || 6)) return `message spam (${rules.spamMessageLimit || 6} messages in ${seconds} seconds)`;
        if (fingerprint && entry.times.filter(item => item.fingerprint === fingerprint).length >= (rules.duplicateLimit || 3)) return "repeated message spam";
    }
    return null;
}
async function audit(client, guildId, userId, moderatorId, action, reason, duration = null) {
    logAction(guildId, userId, moderatorId, action, reason, duration);
    const channelId = getModeration(guildId).logChannelId;
    const channel = client.guilds.get(guildId)?.channels.get(channelId);
    if (!channel) return;
    const { panel } = require("../core/prefixCommand");
    try { await channel.createMessage({ ...panel("Moderation · " + action, `Member: <@${userId}>\nModerator: <@${moderatorId}>\n${reason}`), allowedMentions: { everyone: false, users: false, roles: false } }); }
    catch (error) { logger.error("Moderation log delivery failed:", error.message); }
}
async function enforce(client, message) {
    if (!message.guildID || !message.author || message.author.bot || message.webhookID) return false;
    const guild = client.guilds.get(message.guildID);
    if (!guild) return false;
    const member = guild?.members.get(message.author.id) || message.member;
    const rules = getModeration(message.guildID).automod;
    if (!rules.enabled || !member || member.id === guild.ownerID || hasPermissions(member, ["manageMessages"]) || rules.exemptChannels.includes(message.channel.id) || (member.roles || []).some(role => rules.exemptRoles.includes(role))) return false;
    const violation = detect(message, rules);
    if (!violation) return false;
    const bot = guild.members.get(client.user.id);
    if (!message.channel.permissionsOf(client.user.id).has("manageMessages")) return false;
    try { await message.delete("Automod: " + violation); }
    catch (error) { logger.error("Automod deletion failed:", error.message); return true; }
    const key = message.guildID + ":" + member.id;
    if (pending.has(key)) return true;
    pending.add(key);
    try {
        let action = "automod-delete", reason = "Automod: " + violation, duration = null;
        if (rules.action === "warn") {
            addWarning(guild.id, member.id, client.user.id, reason); action = "automod-warn";
        } else if (rules.action === "timeout") {
            if (hasPermissions(bot, ["moderateMembers"]) && !hasPermissions(member, ["administrator"]) && botCanModerate(guild, bot, member).ok) {
                duration = rules.timeoutSeconds * 1000;
                try { await member.edit({ communicationDisabledUntil: new Date(Date.now() + duration).toISOString() }, reason); action = "automod-timeout"; }
                catch (error) { duration = null; reason += "; timeout failed: " + error.message; }
            } else reason += "; timeout skipped: missing permission or role hierarchy";
        }
        await audit(client, guild.id, member.id, client.user.id, action, reason, duration);
    } catch (error) { logger.error("Automod failed:", error.message); }
    finally { pending.delete(key); }
    return true;
}
module.exports = { saveModeration, getModeration, detect, enforce, audit };
