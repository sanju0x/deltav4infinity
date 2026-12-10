"use strict";

const responseEmojis = require("../../../settings/emoji");
const config = require("../../../settings/config");
const { hasPermissions } = require("../../../functions/core/permissions");
const { resolveMember } = require("../../../functions/core/prefixCommand");
const { banMember } = require("../../../functions/moderation/prefixActions");
const { audit } = require("../../../functions/moderation/automod");

module.exports = {
    name: "ban", aliases: [], description: "Ban a member from the server.", category: "moderation",
    permissions: { bot: ["Ban Members"], user: ["Ban Members"] },
    settings: { voice: false, player: false, current: false }, devOnly: false, guildOnly: true,

    async execute(client, message, args) {
        const guild = client.guilds.get(message.guildID);
        const actor = guild.members.get(message.author.id);
        if (!hasPermissions(actor, ["banMembers"])) return message.channel.createMessage(panel("Missing permissions", "You need **Ban Members**."));

        const target = resolveMember(guild, args[0]);
        if (!target) return message.channel.createMessage(panel("Member not found", "Mention a member or provide their ID."));

        const reason = args.slice(1).join(" ") || "No reason provided";
        const bot = guild.members.get(client.user.id);
        try {
            const result = await banMember({ guild, actor, bot, target, reason });
            if (!result.ok) return message.channel.createMessage(panel("Can't do that", result.reason));

            if (config.moderation.dmOnPunishment && target.user) {
                await target.user.getDMChannel()
                    .then((dm) => dm.createMessage(panel("You were banned", `You were banned from **${guild.name}**.\n**Reason:** ${reason}`)))
                    .catch(() => {});
            }
            await audit(client, guild.id, target.id, actor.id, "ban", reason);
            return message.channel.createMessage(panel("Member banned", `<@${target.id}> has been banned.\n**Reason:** ${reason}`));
        } catch (error) {
            return message.channel.createMessage(panel("Failed to ban", error.message));
        }
    }
};

function panel(title, content) {
    const outcomes = {
        "Missing permissions": [responseEmojis.warn, "Ask a server administrator to review the required permissions and role positions."],
        "Member not found": [responseEmojis.error, "Mention a member or provide their ID."],
        "Can't do that": [responseEmojis.warn, "Ask a server administrator to review the required permissions and role positions."],
        "Member banned": [responseEmojis.ban, "Use the unban command with the user ID to revoke the ban."],
        "You were banned": [responseEmojis.info, "Contact the server's moderation team if you need more information."],
        "Failed to ban": [responseEmojis.error, "Check the target, permissions, and bot role position before retrying."]
    };
    const [status, hint] = outcomes[title] || [responseEmojis.info, "Review the moderation action before retrying."];
    return { flags: 32768, components: [{ type: 17, components: [
        { type: 10, content: `## **${title}**` },
        { type: 14, divider: true, spacing: 1 },
        { type: 10, content: `${status} ${content}` },
        { type: 10, content: `-# Hint: ${hint}` }
    ] }] };
}
