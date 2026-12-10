"use strict";

const logger = require("../../../functions/core/logger");

module.exports = {
    name: "playerSocketClosed",
    execute(client, player, payload) {
        logger.warn(`Discord voice socket closed for guild ${player.guildId}.`, payload || "");
    }
};
