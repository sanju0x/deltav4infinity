"use strict";

const logger = require("../../../functions/core/logger");

module.exports = {
    name: "reconnecting",
    execute(client, node) {
        logger.warn(`Lavalink node "${node.id}" is attempting to reconnect...`);
    }
};
