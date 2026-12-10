"use strict";
const responseEmojis = require("../../../settings/emoji");

const { requirePlayer } = require("../../../functions/music/musicGuards");

module.exports = {
    data: { name: "previous", description: "Play the previous track again." },

    async execute(client, interaction) {
        const player = await requirePlayer(client, interaction);
        if (!player) return;

        const previous = await player.queue.shiftPrevious();
        if (!previous) {
            return interaction.createMessage({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **No previous track**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.warn} There's nothing to go back to.` },
                        { type: 10, content: "-# Hint: Use `/nowplaying` to check the current track." }
                    ]
                    }
                ]
            });
        }

        await player.play({ clientTrack: previous });

        return interaction.createMessage({
            flags: 32768,
            components: [
                {
                    type: 17,
                    components: [
                        { type: 10, content: "## **Playing previous track**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.previous} Now playing: ${previous.info.title}` },
                        { type: 10, content: "-# Hint: Use `/nowplaying` to check the current track." }
                    ]
                }
            ]
        });
    }
};
