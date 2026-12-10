"use strict";
const responseEmojis = require("../../../settings/emoji");

module.exports = { data: { name: "channelinfo", description: "Show information about a channel.", options: [{ name: "channel", description: "Channel to inspect", type: 7, required: false }] }, category: "utility", async execute(client, interaction) { const id = interaction.data.options?.find((o) => o.name === "channel")?.value || interaction.channel.id, channel = client.getChannel(id); return interaction.createMessage(panel("Channel information", `**#${channel.name || "unknown"}**\nID: \`${channel.id}\`\nType: \`${channel.type}\`\nCreated: <t:${Math.floor((Number(BigInt(channel.id) >> 22n) + 1420070400000) / 1000)}:R>`)); } };

function panel(title, content, extra) {

    const status = responseEmojis.info;
    const hint = "Use `/serverinfo` for a server overview.";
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
