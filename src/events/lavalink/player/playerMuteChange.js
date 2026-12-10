"use strict";

const logger = require("../../../functions/core/logger");

module.exports = {
    name: "playerMuteChange",
    execute(client, player, selfMuted, serverMuted) {
        logger.info(`Player mute state changed in guild ${player.guildId}: self=${selfMuted}, server=${serverMuted}.`);
    }
};
