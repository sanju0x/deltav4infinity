"use strict";

const logger = require("../../../functions/core/logger");
const { restoreTwentyFourSevenPlayers } = require("../../../functions/music/twentyFourSeven");

module.exports = {
    name: "connect",
    async execute(client, node) {
        logger.success(`Lavalink node "${node.id}" connected.`);
        await restoreTwentyFourSevenPlayers(client);
    }
};
