"use strict";

module.exports = {
    name: "node",
    aliases: ["nodes", "lavalink"],
    description: "Show Lavalink node status, players, latency and resource usage.",
    category: "general",
    permissions: { bot: [], user: [] },
    settings: { voice: false, player: false, current: false },
    devOnly: false,

    async execute(client, message) {
        const panel = client.interactionCommands.get("node");
        return message.channel.createMessage(panel.buildPayload(client));
    }
};
