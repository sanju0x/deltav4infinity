"use strict";

const logger = require("../../../functions/core/logger");

module.exports = {
    name: "trackEnd",
    async execute(client, player, track, payload) {
        logger.debug(`Track ended in guild ${player.guildId}: ${track?.info?.title} (${payload?.reason})`);
        // Preserve the panel between tracks. trackStart edits it for the next
        // track; queueEnd/playerDestroy remove it when playback actually ends.
    }
};
