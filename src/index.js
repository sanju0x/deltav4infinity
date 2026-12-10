"use strict";

const Eris = require("eris");
const { LavalinkManager } = require("lavalink-client");

const config = require("./settings/config");
const logger = require("./functions/core/logger");
const { startDatabaseBackups } = require("./functions/services/databaseBackup");
const { loadCommands } = require("./handler/commandHandler");
const { loadEvents } = require("./handler/eventHandler");
const { nativeAutoPlayFunction } = require("./functions/music/autoplay");

require("./database/db");

if (!config.token) {
    logger.error('Missing BOT_TOKEN. Copy .env.example to .env and fill it in.');
    process.exit(1);
}

const client = new Eris.Client(config.token, {
    intents: config.intents,
    restMode: true,
    autoShard: {
        targetGuildsPerShard: 450,
        maxGuildsPerShard: 500,
        checkInterval: 300000,
        cooldown: 900000
    }
});

require("./functions/services/trialExpiry").startTrialExpiry(client);
require("./functions/services/dashboardSync").startDashboardSync(client);
client.once("ready", () => require("./functions/moderation/tripwire").restoreWarnings(client));

client.lavalink = new LavalinkManager({
    nodes: config.lavalinkNodes,
    sendToShard: (guildId, payload) => {
        const guild = client.guilds.get(guildId);
        if (!guild) return;
        const shard = client.shards.get(guild.shard.id);
        if (!shard) return;
        shard.sendWS(payload.op, payload.d);
    },
    autoSkip: true,
    client: {
        id: config.clientId,
        username: "Bot"
    },
    playerOptions: {
        ...config.playerOptions,
        onEmptyQueue: {
            ...config.playerOptions.onEmptyQueue,
            autoPlayFunction: nativeAutoPlayFunction
        }
    },
    queueOptions: {
        maxPreviousTracks: 25
    }
});

client.on("rawWS", (packet) => {
    client.lavalink.sendRawData(packet);
});

loadCommands(client);
loadEvents(client);
startDatabaseBackups(client);

client.connect().catch((err) => {
    logger.error("Failed to connect to Discord:", err);
    process.exit(1);
});

process.on("unhandledRejection", (err) => logger.error("Unhandled promise rejection:", err));
process.on("uncaughtException", (err) => logger.error("Uncaught exception:", err));

module.exports = client;
