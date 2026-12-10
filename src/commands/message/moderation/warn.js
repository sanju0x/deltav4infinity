"use strict";
const responseEmojis = require("../../../settings/emoji");

const { hasPermissions, canModerate } = require("../../../functions/core/permissions");
const { addWarning, countWarnings } = require("../../../database/helpers/moderation");
const { audit } = require("../../../functions/moderation/automod");
const { resolveMember } = require("../../../functions/core/prefixCommand");
module.exports = {
    name: "warn", aliases: [], description: "Warn a member and save the reason.", category: "moderation", permissions: { bot: [], user: ["Moderate Members"] }, settings: { voice: false, player: false, current: false }, devOnly: false, guildOnly: true,
    async execute(client, message, args) { const guild = client.guilds.get(message.guildID); const actor = guild.members.get(message.author.id); const target = resolveMember(guild, args[0]); if (!hasPermissions(actor, ["moderateMembers"])) return message.channel.createMessage(panel("Missing permissions", "You need **Moderate Members**.")); if (!target) return message.channel.createMessage(panel("Member not found", "Mention a member or provide their ID.")); const hierarchy = canModerate(guild, actor, target); if (!hierarchy.ok) return message.channel.createMessage(panel("Can't do that", hierarchy.reason)); const reason = args.slice(1).join(" ") || "No reason provided"; addWarning(guild.id, target.id, actor.id, reason); await audit(client, guild.id, target.id, actor.id, "warn", reason); return message.channel.createMessage(panel("Member warned", `<@${target.id}> was warned.\n**Reason:** ${reason}\n\n-# Total warnings: ${countWarnings(guild.id, target.id)}`)); }
};

function panel(title, content, extra) {
    const outcomes = {
        "Missing permissions": [responseEmojis.warn, "Ask a server administrator to review the required permissions and role positions."],
        "Member not found": [responseEmojis.error, "Check the arguments for `/warn` in `/help`."],
        "Can't do that": [responseEmojis.warn, "Ask a server administrator to review the required permissions and role positions."],
        "Member warned": [responseEmojis.warn_icon, "Use `/mod` history with the user ID to review moderation actions."]
    };
    const [status, hint] = outcomes[title] || [responseEmojis.info, "Use `/mod` history with the user ID to review moderation actions."];
    return {
        flags: 32768,
        components: [{ type: 17, components: [
            { type: 10, content: `## **${title}**` },
            { type: 14, divider: true, spacing: 1 },
            { type: 10, content: `${status} ${String(content).replace(/^-#\s?/gm, "")}` },

            { type: 10, content: `-# Hint: ${hint}` }
        ] }]
    };
}
