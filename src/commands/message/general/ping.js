"use strict";
const responseEmojis = require("../../../settings/emoji");

const { performance } = require("node:perf_hooks");

module.exports = {
    name: "ping",
    description: "Check API roundtrip, websocket, shard and service latency.",
    category: "general",
    permissions: { bot: [], user: [] },
    settings: { voice: false, player: false, current: false },
    devOnly: false,

    async execute(client, message) {
        const panel = client.interactionCommands.get("ping");

        const start = performance.now();
        const sent = await message.channel.createMessage({
            flags: 32768,
            components: [{ type: 17, components: [
                        { type: 10, content: "## **Pinging...**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.info} Pinging...` },
                        { type: 10, content: "-# Hint: Use `/stats` for bot and player statistics." }
                    ] }]
        });
        const roundtripMs = performance.now() - start;

        const payload = await panel.buildPayload(client, {
            guildId: message.guildID,
            roundtripLabel: "Message roundtrip",
            roundtripMs,
            eventDelayMs: Date.now() - message.timestamp
        });

        return sent.edit(payload);
    }
};

