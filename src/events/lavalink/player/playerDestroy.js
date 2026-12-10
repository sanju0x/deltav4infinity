"use strict";

const logger = require("../../../functions/core/logger");
const { stopNowPlayingUpdates } = require("../track/trackStart");

async function removeNowPlayingMessage(client, player) {
    stopNowPlayingUpdates(player);
    const messageId = player.get("nowPlayingMessageId");
    if (!messageId) return;

    player.set("nowPlayingMessageId", null);
    const channel = client.getChannel(player.textChannelId);
    if (!channel) return;

    await channel.deleteMessage(messageId).catch(error => {
        logger.debug(`Could not remove now-playing panel ${messageId}: ${error.message}`);
    });
}

module.exports = {
    name: "playerDestroy",
    async execute(client, player) {
        await removeNowPlayingMessage(client, player);
    }
};
