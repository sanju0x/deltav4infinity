"use strict";
const { updateNowPlayingMessage } = require("./nowplaying");
const responseEmojis = require("../../../settings/emoji");

const { requirePlayer } = require("../../../functions/music/musicGuards");

module.exports = {
    data: { name: "pause", description: "Pause the current track." },

    async execute(client, interaction) {
        const player = await requirePlayer(client, interaction);
        if (!player) return;

        if (player.paused) {
            return interaction.createMessage({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **Already paused**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.info} Playback is already paused.` },
                        { type: 10, content: "-# Hint: Use `/resume` to keep listening." }
                    ]
                    }
                ]
            });
        }

        await player.pause(); await updateNowPlayingMessage(client, player);

        return interaction.createMessage({
            flags: 32768,
            components: [
                {
                    type: 17,
                    components: [
                        { type: 10, content: "## **Playback paused**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.pause} Playback paused.` },
                        { type: 10, content: "-# Hint: Use `/resume` when you are ready to continue." }
                    ]
                }
            ]
        });
    }
};
