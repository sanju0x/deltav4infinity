"use strict";

const { getPlayer } = require("../../../functions/core/prefixCommand");
const { buildQueuePayload } = require("../../interaction/music/queue");

module.exports = {
    name: "queue",
    aliases: ["q"],
    description: "Show the current queue.",
    category: "music",
    permissions: { bot: [], user: [] },
    settings: { voice: false, player: true, current: false },
    devOnly: false,
    async execute(client, message, args) {
        const player = await getPlayer(client, message, { requireVoiceMatch: false });
        if (!player) return;
        const requestedPage = Number(args[0]) || 1;
        return message.channel.createMessage(buildQueuePayload(client, player, requestedPage, message.author.id));
    }
};
