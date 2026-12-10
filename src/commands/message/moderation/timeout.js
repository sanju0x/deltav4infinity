"use strict";

const responseEmojis = require("../../../settings/emoji");
const config = require("../../../settings/config");
const { hasPermissions } = require("../../../functions/core/permissions");
const { humanizeMs } = require("../../../functions/core/format");
const { resolveMember } = require("../../../functions/core/prefixCommand");
const { timeoutMember } = require("../../../functions/moderation/prefixActions");
const { audit } = require("../../../functions/moderation/automod");

module.exports = {
    name: "timeout", aliases: ["mute"], description: "Time out a member for a set duration.", category: "moderation",
    permissions: { bot: ["Moderate Members"], user: ["Moderate Members"] },
    settings: { voice: false, player: false, current: false }, devOnly: false, guildOnly: true,

    async execute(client, message, args) {
        const guild = client.guilds.get(message.guildID);
        const actor = guild.members.get(message.author.id);
        if (!hasPermissions(actor, ["moderateMembers"])) return message.channel.createMessage(panel("Missing permissions", "You need **Moderate Members** (Timeout)."));

        const target = resolveMember(guild, args[0]);
        if (!target) return message.channel.createMessage(panel("Member not found", "Mention a member or provide their ID."));
        if (!args[1]) return message.channel.createMessage(panel("Invalid duration", "Use a duration such as `10m`, `1h`, or `3d`, or use `clear`."));

        const duration = args[1];
        const reason = args.slice(2).join(" ") || "No reason provided";
        const bot = guild.members.get(client.user.id);
        try {
            const result = await timeoutMember({
                guild, actor, bot, target, duration, reason,
                maxDurationMs: config.moderation.maxTimeoutMs
            });
            if (!result.ok) return message.channel.createMessage(panel("Can't do that", result.reason));

            const action = result.cleared ? "timeout-clear" : "timeout";
            await audit(client, guild.id, target.id, actor.id, action, reason, result.durationMs);
            if (result.cleared) return message.channel.createMessage(panel("Timeout cleared", `<@${target.id}>'s timeout has been removed.`));
            return message.channel.createMessage(panel("Member timed out", `<@${target.id}> has been timed out for **${humanizeMs(result.durationMs)}**.\n**Reason:** ${reason}`));
        } catch (error) {
            return message.channel.createMessage(panel("Failed to time out", error.message));
        }
    }
};

function panel(title, content) {
    const outcomes = {
        "Missing permissions": [responseEmojis.warn, "Ask a server administrator to review the required permissions and role positions."],
        "Member not found": [responseEmojis.error, "Mention a member or provide their ID."],
        "Invalid duration": [responseEmojis.error, "Timeouts can last up to 28 days."],
        "Can't do that": [responseEmojis.warn, "Check the duration, permissions, and role positions before retrying."],
        "Timeout cleared": [responseEmojis.success, "Use the mod history command to review moderation actions."],
        "Member timed out": [responseEmojis.mute, "Use the mod history command to review moderation actions."],
        "Failed to time out": [responseEmojis.error, "Check the target, permissions, and bot role position before retrying."]
    };
    const [status, hint] = outcomes[title] || [responseEmojis.info, "Review the moderation action before retrying."];
    return { flags: 32768, components: [{ type: 17, components: [
        { type: 10, content: `## **${title}**` },
        { type: 14, divider: true, spacing: 1 },
        { type: 10, content: `${status} ${content}` },
        { type: 10, content: `-# Hint: ${hint}` }
    ] }] };
}
