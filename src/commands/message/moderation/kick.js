"use strict";
const responseEmojis = require("../../../settings/emoji");

const { hasPermissions, canModerate, botCanModerate } = require("../../../functions/core/permissions");
const { audit } = require("../../../functions/moderation/automod");
const { resolveMember } = require("../../../functions/core/prefixCommand");
module.exports = {
    name: "kick", aliases: [], description: "Kick a member from the server.", category: "moderation", permissions: { bot: ["Kick Members"], user: ["Kick Members"] }, settings: { voice: false, player: false, current: false }, devOnly: false, guildOnly: true,
    async execute(client, message, args) { const guild = client.guilds.get(message.guildID); const actor = guild.members.get(message.author.id); const target = resolveMember(guild, args[0]); if (!hasPermissions(actor, ["kickMembers"])) return message.channel.createMessage(panel("Missing permissions", "You need **Kick Members**.")); if (!target) return message.channel.createMessage(panel("Member not found", "Mention a member or provide their ID.")); const bot = guild.members.get(client.user.id); const a = canModerate(guild, actor, target); const b = botCanModerate(guild, bot, target); if (!a.ok || !b.ok) return message.channel.createMessage(panel("Can't do that", a.ok ? b.reason : a.reason)); await guild.kickMember(target.id, args.slice(1).join(" ") || "No reason provided"); await audit(client, guild.id, target.id, actor.id, "kick", args.slice(1).join(" ")); return message.channel.createMessage(panel("Member kicked", `<@${target.id}> was kicked.`)); }
};

function panel(title, content, extra) {
    const outcomes = {
        "Missing permissions": [responseEmojis.warn, "Ask a server administrator to review the required permissions and role positions."],
        "Member not found": [responseEmojis.error, "Check the target, your permissions, and the bot's role position before retrying."],
        "Can't do that": [responseEmojis.warn, "Ask a server administrator to review the required permissions and role positions."],
        "Member kicked": [responseEmojis.kick, "Use `/mod` history with the user ID to review moderation actions."]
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
