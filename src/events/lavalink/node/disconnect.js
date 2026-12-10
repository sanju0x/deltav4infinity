"use strict";

const logger = require("../../../functions/core/logger");

module.exports = {
    name: "disconnect",
    execute(client, node, reason) {
        logger.warn(`Lavalink node "${node.id}" disconnected.`, reason || "");
    }
};
