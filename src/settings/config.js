"use strict";

// Resolve the bot's environment independently of the launch directory (PM2/systemd).
require("dotenv").config({ path: require("node:path").join(__dirname, "..", "..", ".env") });

module.exports = {
    token: process.env.BOT_TOKEN,
    clientId: process.env.CLIENT_ID,
    prefix: process.env.PREFIX || "!",
    betaTesterRoleId: process.env.BETA_TESTER_ROLE_ID || "1575157161175285832",
    betaTesterGuildId: process.env.BETA_TESTER_GUILD_ID || "",
    ownerIds: (process.env.OWNER_IDS || "")
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean),

    embedColor: process.env.EMBED_COLOR || "#5865F2",
    emojis: require("./emoji"),
    defaultVolume: Number(process.env.DEFAULT_VOLUME) || 65,
    guildJoinChannelId: null,
    guildLeaveChannelId: null,

    intents: [
        "guilds",
        "guildVoiceStates",
        "guildMessages",
        "messageContent",
        "guildMessageReactions"
    ],

    lavalinkNodes: [
        {
            id: process.env.LAVALINK_ID || "Main Node",
            host: process.env.LAVALINK_HOST || "localhost",
            port: Number(process.env.LAVALINK_PORT) || 2333,
            authorization: process.env.LAVALINK_PASSWORD || "youshallnotpass",
            secure: process.env.LAVALINK_SECURE === "true",
            retryAmount: 10,
            retryDelay: 10_000
        }
    ],

    playerOptions: {
        applyVolumeAsFilter: false,
        clientBasedPositionUpdateInterval: 150,
        defaultSearchPlatform: "spsearch",
        volumeDecrementer: 0.75,
        onDisconnect: {
            autoReconnect: true,
            autoReconnectOnlyWithTracks: false,
            destroyPlayer: false
        },
        onEmptyQueue: {
            destroyAfterMs: 30_000
        }
    },

    moderation: {
        maxTimeoutMs: 28 * 24 * 60 * 60 * 1000,
        clearMaxAmount: 100,
        dmOnPunishment: true
    }
};
