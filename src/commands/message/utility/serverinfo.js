"use strict";
const responseEmojis = require("../../../settings/emoji");

module.exports = { name: "serverinfo", aliases: ["server", "guildinfo"], guildOnly: true, description: "Show information about this server.", category: "utility", permissions: { bot: [], user: [] }, settings: { voice: false, player: false, current: false }, devOnly: false, async execute(client, message) { const guild = client.guilds.get(message.guildID); return message.channel.createMessage(panel("Server information", `**${guild.name}**\nMembers: \`${guild.memberCount}\`\nChannels: \`${guild.channels.size}\`\nRoles: \`${guild.roles.size}\`\nOwner: <@${guild.ownerID}>`)); } };

function panel(title, content, extra) {

    const status = responseEmojis.info;
    const hint = "Use `/roleinfo` or `/channelinfo` for more specific details.";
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
