"use strict";

const logger = require("../../../functions/core/logger");

module.exports = {
    name: "trackStuck",
    async execute(client, player, track) {
        logger.warn(`Track got stuck in guild ${player.guildId}: ${track?.info?.title}. Skipping.`);
        try {
            await player.skip();
        } catch (err) {
            logger.error("Failed to skip stuck track:", err);
        }
    }
};
