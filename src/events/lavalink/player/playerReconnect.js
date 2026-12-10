"use strict";

const logger = require("../../../functions/core/logger");

module.exports = {
    name: "playerReconnect",
    execute(client, player, voiceChannelId) {
        logger.info(`Player in guild ${player.guildId} reconnected to ${voiceChannelId || player.voiceChannelId}.`);
    }
};
