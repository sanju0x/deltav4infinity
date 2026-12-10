"use strict";
const responseEmojis = require("../../../settings/emoji");

module.exports = { name: "channelinfo", aliases: ["channel"], guildOnly: true, description: "Show information about a channel.", category: "utility", permissions: { bot: [], user: [] }, settings: { voice: false, player: false, current: false }, devOnly: false, async execute(client, message, args) { const id = String(args[0] || message.channel.id).replace(/[<#>]/g, ""), channel = client.getChannel(id); return message.channel.createMessage(panel(channel ? "Channel information" : "Channel not found", channel ? `**#${channel.name || "unknown"}**\nID: \`${channel.id}\`\nType: \`${channel.type}\`` : "Mention a channel or provide its ID.")); } };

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
