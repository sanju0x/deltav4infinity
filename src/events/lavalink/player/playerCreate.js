"use strict";

const logger = require("../../../functions/core/logger");

module.exports = {
    name: "playerCreate",
    execute(client, player) {
        logger.debug(`Created player for guild ${player.guildId}.`);
    }
};
