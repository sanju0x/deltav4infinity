"use strict";

const config = require("../../../settings/config");
const { getGuildSettings } = require("../../../database/helpers/guildSettings");
const { scheduleMessageTimeout } = require("../../../functions/core/interactionTimeout");

module.exports = {
    name: "stats",
    aliases: ["botstats", "botinfo", "statistics"],
    description: "Show bot statistics: cluster, shards, servers, users, players and host.",
    category: "general",
    permissions: { bot: [], user: [] },
    settings: { voice: false, player: false, current: false },
    devOnly: false,

    async execute(client, message) {
        const panel = client.interactionCommands.get("stats");
        const prefix = message.guildID ? getGuildSettings(message.guildID).prefix || config.prefix : config.prefix;
        const sent = await message.channel.createMessage(panel.buildPayload(client, "overview", message.author.id));
        scheduleMessageTimeout(sent, "stats", prefix);
        return sent;
    }
};
