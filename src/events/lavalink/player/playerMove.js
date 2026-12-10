"use strict";

const logger = require("../../../functions/core/logger");

module.exports = {
    name: "playerMove",
    execute(client, player, oldChannelId, newChannelId) {
        logger.info(`Player in guild ${player.guildId} moved from ${oldChannelId} to ${newChannelId}.`);
    }
};
