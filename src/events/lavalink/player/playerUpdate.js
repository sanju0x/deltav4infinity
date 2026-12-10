"use strict";

module.exports = {
    name: "playerUpdate",
    execute(client, oldPlayer, updatedPlayer) {
        const player = updatedPlayer || oldPlayer;
        if (!player?.guildId) return;
        player.set?.("lastPlayerUpdateAt", Date.now());
    }
};
