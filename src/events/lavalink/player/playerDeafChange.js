"use strict";

const logger = require("../../../functions/core/logger");

module.exports = {
    name: "playerDeafChange",
    execute(client, player, selfDeafed, serverDeafed) {
        logger.info(`Player deaf state changed in guild ${player.guildId}: self=${selfDeafed}, server=${serverDeafed}.`);
    }
};
