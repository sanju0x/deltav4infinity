"use strict";

const logger = require("../../../functions/core/logger");

module.exports = {
    name: "playerDisconnect",
    execute(client, player, voiceChannelId) {
        logger.warn(
            `Player in guild ${player.guildId} disconnected from voice channel ${voiceChannelId || player.voiceChannelId || "unknown"}; auto-reconnect is enabled.`
        );
    }
};
