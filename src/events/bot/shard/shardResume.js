"use strict";

const logger = require("../../../functions/core/logger");

module.exports = {
    name: "shardResume",
    execute(client, shardId) {
        const shard = client.shards.get(shardId);
        const guilds = [...client.guilds.values()].filter((guild) => guild.shard?.id === shardId).length;
        logger.shard("reconnect", shardId, { guilds, latency: shard?.latency, totalShards: client.shards.size });
    }
};
