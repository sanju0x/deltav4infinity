"use strict";
const responseEmojis = require("../../../settings/emoji");

const { requirePlayer } = require("../../../functions/music/musicGuards");
const { setVolume } = require("../../../database/helpers/musicSettings");
const { updateNowPlayingMessage } = require("./nowplaying");

module.exports = {
    data: {
        name: "volume",
        description: "Set or view the player volume.",
        options: [
            {
                name: "level",
                description: "Volume percentage (0-150)",
                type: 4,
                required: false,
                min_value: 0,
                max_value: 150
            }
        ]
    },

    async execute(client, interaction) {
        const player = await requirePlayer(client, interaction);
        if (!player) return;

        const level = interaction.data.options?.find((o) => o.name === "level")?.value;

        if (level === undefined) {
            return interaction.createMessage({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **Volume**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${player.volume === 0 ? responseEmojis.volumeMute : responseEmojis.volumeUp} Current volume: \`${player.volume}%\`` },
                        { type: 10, content: "-# Hint: Keep the volume comfortable for everyone in the voice channel." }
                    ]
                    }
                ]
            });
        }

        await player.setVolume(level);
        setVolume(interaction.guildID, level);
        await updateNowPlayingMessage(client, player);

        return interaction.createMessage({
            flags: 32768,
            components: [
                {
                    type: 17,
                    components: [
                        { type: 10, content: "## **Volume set**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${level === 0 ? responseEmojis.volumeMute : responseEmojis.volumeUp} Volume is now \`${level}%\`.` },
                        { type: 10, content: "-# Hint: Keep the volume comfortable for everyone in the voice channel." }
                    ]
                }
            ]
        });
    }
};
