"use strict";

const logger = require("../../../functions/core/logger");
const emojis = require("../../../settings/emoji");

module.exports = {
    name: "trackError",

    async execute(client, player, track, payload) {
        logger.error(`Track error in guild ${player.guildId}:`, payload?.exception?.message || payload);

        const channel = client.getChannel(player.textChannelId);
        if (!channel) return;

        await channel
            .createMessage({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                            { type: 10, content: "## Playback error" },
                            { type: 14, divider: true, spacing: 1 },
                            { type: 10, content: `${emojis.error} Couldn't play **${track?.info?.title || "that track"}**, skipping to the next one.` }
                        ]
                    }
                ]
            })
            .catch(() => {});
    }
};
