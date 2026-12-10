"use strict";

const logger = require("../../../functions/core/logger");

module.exports = {
    name: "shardDisconnect",
    execute(client, err, shardId) {
        const shard = client.shards.get(shardId);
        const guilds = [...client.guilds.values()].filter((guild) => guild.shard?.id === shardId).length;
        const reason = [err?.code, err?.message].filter(Boolean).join(" - ") || "No close reason provided";
        logger.shard("disconnect", shardId, { guilds, latency: shard?.latency, reason, totalShards: client.shards.size });
    }
};
