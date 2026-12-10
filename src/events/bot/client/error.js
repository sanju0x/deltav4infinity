"use strict";

const logger = require("../../../functions/core/logger");

module.exports = {
    name: "error",

    execute(client, error, shardId) {
        const code = error?.code ? ` (${error.code})` : "";
        const shard = Number.isInteger(shardId) ? ` on shard #${shardId}` : "";
        logger.warn(`Discord gateway error${shard}${code}: ${error?.message || error}`);
    }
};
