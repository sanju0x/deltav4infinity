"use strict";
const { updateNowPlayingMessage } = require("./nowplaying");
const responseEmojis = require("../../../settings/emoji");

const { requirePlayer } = require("../../../functions/music/musicGuards");

module.exports = {
    data: { name: "resume", description: "Resume the paused track." },

    async execute(client, interaction) {
        const player = await requirePlayer(client, interaction);
        if (!player) return;

        if (!player.paused) {
            return interaction.createMessage({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **Already playing**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.warn} Playback isn't paused.` },
                        { type: 10, content: "-# Hint: Use `/pause` to pause playback again." }
                    ]
                    }
                ]
            });
        }

        await player.resume(); await updateNowPlayingMessage(client, player);

        return interaction.createMessage({
            flags: 32768,
            components: [
                {
                    type: 17,
                    components: [
                        { type: 10, content: "## **Playback resumed**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.resume} Playback resumed.` },
                        { type: 10, content: "-# Hint: Use `/pause` to pause playback again." }
                    ]
                }
            ]
        });
    }
};
