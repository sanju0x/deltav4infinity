"use strict";

const logger = require("../../../functions/core/logger");

module.exports = {
    name: "error",
    execute(client, node, error, payload) {
        logger.error(`Lavalink node "${node?.id}" errored:`, error?.message || error);
        if (payload) logger.debug("Error payload:", payload);
    }
};
