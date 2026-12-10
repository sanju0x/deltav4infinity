"use strict";
const db = require("../../database/db");
const { trialDb } = require("../../database/helpers/noPrefixTrials");
const { hasPermissions, botCanModerate } = require("../core/permissions");
const { logAction } = require("../../database/helpers/moderation");
const logger = require("../core/logger");
const warningHeading = "## DO NOT SEND MESSAGES IN THIS CHANNEL";
const websiteUrl = "https://delta-bot.online";
const inviteUrl = "https://discord.com/oauth2/authorize?client_id=1284517036260855901&permissions=281357117712&scope=bot%20applications.commands";
const voteUrl = "https://top.gg/bot/1284517036260855901/vote";
const actionDetails = {
    kick: {
        consequence: "being kicked from this server",
        label: "Kick",
        explanation: "The message is deleted and the member is removed from the server. They can return with a new invite."
    },
    timeout: {
        consequence: "a 10-minute timeout",
        label: "10-minute timeout",
        explanation: "The message is deleted and the member is prevented from communicating for 10 minutes."
    },
    ban: {
        consequence: "being banned from this server",
        label: "Ban",
        explanation: "The message is deleted and the member is permanently removed from the server until an administrator unbans them."
    }
};
const notices = db.prepare("SELECT tripwire_notice AS messageId, tripwire_channel AS channelId, tripwire_action AS action FROM guild_settings WHERE guild_id = ?");
const saveNotice = db.prepare("UPDATE guild_settings SET tripwire_notice = ? WHERE guild_id = ?");
const write = db.prepare("INSERT INTO guild_settings(guild_id, tripwire_channel, tripwire_action) VALUES (?, ?, ?) ON CONFLICT(guild_id) DO UPDATE SET tripwire_channel=excluded.tripwire_channel, tripwire_action=excluded.tripwire_action");
const pending = new Map();

function warningPayload(action) {
    const details = actionDetails[action];
    if (!details) throw new Error("Unknown tripwire action.");
    return {
        flags: 32768,
        allowedMentions: { users: false, roles: false, everyone: false },
        components: [{
            type: 17,
            components: [
                { type: 10, content: warningHeading },
                { type: 10, content: "This is a protected **anti-bot tripwire** channel. Do not post messages, commands, files, or links here." },
                { type: 14, divider: true, spacing: 1 },
                { type: 10, content: `### Automatic response\n**Message:** Deleted immediately\n**Member action:** ${details.label}` },
                { type: 10, content: `Sending anything in this channel will result in **${details.consequence}**. The rule also applies to test messages.` },
                {
                    type: 1,
                    components: [{ type: 2, style: 4, label: "Action taken", custom_id: `tripwire:details:${action}` }]
                },
                { type: 10, content: "-# Delta Tripwire - Select Action taken to learn how this protection works." }
            ]
        }]
    };
}

function detailsPayload(action) {
    const details = actionDetails[action] || actionDetails.timeout;
    return {
        flags: 32768 | 64,
        allowedMentions: { users: false, roles: false, everyone: false },
        components: [{
            type: 17,
            components: [
                { type: 10, content: "## About Delta Tripwire" },
                { type: 10, content: "Tripwire protects a server from automated spam by turning an unused channel into a moderation trigger." },
                { type: 14, divider: true, spacing: 1 },
                { type: 10, content: `### Action taken: ${details.label}\n${details.explanation}` },
                { type: 10, content: "Delta only applies the member action when its bot role has permission and is positioned above the member's highest role. Bot and webhook messages are not punished." },
                {
                    type: 1,
                    components: [
                        { type: 2, style: 5, label: "Vote for Delta", url: voteUrl },
                        { type: 2, style: 5, label: "Invite Delta", url: inviteUrl },
                        { type: 2, style: 5, label: "Open dashboard", url: `${websiteUrl}/server-dashboard` }
                    ]
                },
                { type: 10, content: "-# This panel is private and only visible to you." }
            ]
        }]
    };
}

async function applyRule(client, guildId, channelId, action) {
    const update = (pending.get(guildId) || Promise.resolve()).catch(() => {}).then(async () => {
        const old = notices.get(guildId);
        if (old?.channelId === channelId && old.action === action && (!channelId || old.messageId)) return;
        const oldChannel = old?.channelId && client.getChannel(old.channelId);
        let messageId = null;
        if (channelId) {
            const payload = warningPayload(action);
            const channel = client.getChannel(channelId);
            if (!channel) throw new Error("Tripwire channel is unavailable.");
            if (old?.channelId === channelId && old.messageId) {
                try { messageId = (await channel.editMessage(old.messageId, payload)).id; }
                catch (error) { if (error.code !== 10008) throw error; }
            }
            if (!messageId) messageId = (await channel.createMessage(payload)).id;
        }
        write.run(guildId, channelId, action);
        saveNotice.run(messageId, guildId);
        if (oldChannel && old.channelId !== channelId && old.messageId) {
            await oldChannel.deleteMessage(old.messageId).catch(error => logger.error("Tripwire warning cleanup failed:", error.message));
        }
    });
    pending.set(guildId, update);
    try { await update; } finally { if (pending.get(guildId) === update) pending.delete(guildId); }
}
async function configure(client, guildId, member, channelId, action) {
    const guild = client.guilds.get(guildId);
    if (!guild || !(guild.ownerID === member?.id || hasPermissions(member, ["administrator"]))) return "Server administrator permission required.";
    const enabled = action !== "off";
    if (enabled && (!["kick", "timeout", "ban"].includes(action) || ![0,5].includes(guild.channels.get(channelId)?.type))) return "Use cmdtripwire #channel kick|timeout|ban, or cmdtripwire off.";
    const rule = { channelId: enabled ? channelId : null, action: enabled ? action : null };
    if (require("../../database/mongoDocumentDb").configured()) {
        const shared = await trialDb(process.env.MONGODB_NAMESPACE || "deltaweb");
        await shared.collection("tripwires").updateOne({ _id: guildId }, { $set: rule }, { upsert: true });
    }
    await applyRule(client, guildId, rule.channelId, rule.action);
    return enabled ? "Tripwire enabled in <#" + channelId + "> (" + action + ")." : "Tripwire disabled.";
}
async function enforce(client, message, action) {
    const ownMessage = message.author.id === client.user.id;
    if (ownMessage && (message.components?.[0]?.components?.[0]?.content === warningHeading ||
        notices.get(message.guildID)?.messageId === message.id)) return;
    const reason = "Message in tripwire channel " + message.channel.id;
    try { await message.delete(reason); } catch (err) { logger.error("Tripwire deletion failed:", err.message); }
    if (ownMessage || message.webhookID) return;
    const guild = client.guilds.get(message.guildID);
    const target = message.member || guild?.members.get(message.author.id);
    const bot = guild?.members.get(client.user.id);
    if (!bot || !target || !botCanModerate(guild, bot, target).ok) return;
    try {
        if (action === "timeout") await target.edit({ communicationDisabledUntil: new Date(Date.now() + 600000).toISOString() }, reason);
        else if (action === "kick") await target.kick(reason);
        else if (action === "ban") await guild.banMember(target.id, 0, reason);
        else return;
        logAction(guild.id, target.id, bot.id, action, reason, action === "timeout" ? 600000 : null);
    } catch (err) { logger.error("Tripwire moderation failed:", err.message); }
}
async function restoreWarnings(client) {
    const missing = db.prepare("SELECT guild_id, tripwire_channel, tripwire_action FROM guild_settings WHERE tripwire_channel IS NOT NULL AND tripwire_notice IS NULL").all();
    for (const row of missing) {
        if (!client.guilds.has(row.guild_id)) continue;
        try { await applyRule(client, row.guild_id, row.tripwire_channel, row.tripwire_action); }
        catch (error) { logger.error("Could not restore tripwire warning for " + row.guild_id, error.message); }
    }
}
module.exports = { configure, enforce, applyRule, restoreWarnings, detailsPayload };
