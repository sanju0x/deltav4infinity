"use strict";
const responseEmojis = require("../../../settings/emoji");

const { requirePlayer } = require("../../../functions/music/musicGuards");
const { removeNowPlayingMessage } = require("./nowplaying");

module.exports = {
    data: { name: "stop", description: "Stop playback, clear the queue, and leave the voice channel." },

    async execute(client, interaction) {
        const player = await requirePlayer(client, interaction);
        if (!player) return;

        // destroy() does not guarantee a trackEnd event, so remove the panel here too.
        await removeNowPlayingMessage(client, player);
        player.set("skipTwentyFourSevenReconnect", true);
        await player.destroy();

        return interaction.createMessage({
            flags: 32768,
            components: [
                {
                    type: 17,
                    components: [
                        { type: 10, content: "## **Stopped**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.stop} Cleared the queue and left the voice channel.` },
                        { type: 10, content: "-# Hint: Use `/play` to start a new queue." }
                    ]
                }
            ]
        });
    }
};
