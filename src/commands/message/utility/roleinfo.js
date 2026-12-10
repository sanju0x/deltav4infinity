"use strict";
const responseEmojis = require("../../../settings/emoji");

module.exports = { name: "roleinfo", aliases: ["role"], guildOnly: true, description: "Show information about a server role.", category: "utility", permissions: { bot: [], user: [] }, settings: { voice: false, player: false, current: false }, devOnly: false, async execute(client, message, args) { const guild = client.guilds.get(message.guildID), id = String(args[0] || "").replace(/[<@&>]/g, ""), role = guild.roles.get(id); return message.channel.createMessage(panel(role ? "Role information" : "Role not found", role ? `**${role.name}**\nID: \`${role.id}\`\nMembers: \`${guild.members.filter((member) => member.roles.includes(role.id)).length}\`` : "Mention a role or provide its ID.")); } };

function panel(title, content, extra) {
    const outcomes = {

    };
    const [status, hint] = outcomes[title] || [responseEmojis.info, "Use `/serverinfo` for a server overview."];
    return {
        flags: 32768,
        components: [{ type: 17, components: [
            { type: 10, content: `## **${title}**` },
            { type: 14, divider: true, spacing: 1 },
            { type: 10, content: `${status} ${String(content).replace(/^-#\s?/gm, "")}` },
            ...(typeof extra === "string" ? [{ type: 12, items: [{ media: { url: extra } }] }] : []),
            { type: 10, content: `-# Hint: ${hint}` }
        ] }]
    };
}
