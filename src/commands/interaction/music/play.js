"use strict";
const responseEmojis = require("../../../settings/emoji");

const { voiceCheck } = require("../../../functions/core/permissions");
const { truncate } = require("../../../functions/core/format");
const { getMusicSettings } = require("../../../database/helpers/musicSettings");
const config = require("../../../settings/config");
const { updateNowPlayingMessage } = require("./nowplaying");

module.exports = {
    data: {
        name: "play",
        description: "Play a song or playlist from a search query or URL.",
        options: [
            {
                name: "query",
                description: "Song name, artist, or a URL (YouTube, Spotify, SoundCloud, ...)",
                type: 3,
                required: true
            }
        ]
    },

    async execute(client, interaction) {
        const guild = client.guilds.get(interaction.guildID);
        const member = guild?.members.get(interaction.member.id) || interaction.member;
        const query = interaction.data.options.find((o) => o.name === "query").value;

        const check = voiceCheck(guild, member);
        if (!check.ok) {
            return interaction.createMessage({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **Not in voice**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.warn} ${check.reason}` },
                        { type: 10, content: "-# Hint: Join a voice channel and use `/play` to start listening; use the player's channel to control existing playback." }
                    ]
                    }
                ]
            });
        }

        await interaction.defer();

        let player = client.lavalink.getPlayer(guild.id);
        if (!player) {
            const settings = getMusicSettings(guild.id);
            player = client.lavalink.createPlayer({
                guildId: guild.id,
                voiceChannelId: check.channelId,
                textChannelId: interaction.channel.id,
                selfDeaf: true,
                volume: settings.volume,
                instaUpdateFiltersFix: true
            });
        }
        if (!player.connected) await player.connect();

        const settings = getMusicSettings(guild.id);
        const source = settings.search_source || config.playerOptions.defaultSearchPlatform;
        const res = await player.search({ query, source }, interaction.member.user || interaction.member);

        if (!res || !res.tracks?.length) {
            return interaction.createFollowup({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **No results**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.warn} Couldn't find anything for \`${truncate(query, 200)}\`.` },
                        { type: 10, content: "-# Hint: Try a song title with the artist's name or a direct URL." }
                    ]
                    }
                ]
            });
        }

        let queueTitle;
        let queueDescription;
        const addedTrack = res.tracks[0];
        if (res.loadType === "playlist") {
            player.queue.add(res.tracks);
            queueTitle = "Playlist Queued";
            queueDescription = `${responseEmojis.success} **${truncate(res.playlist?.name || "Unknown playlist", 100)}** added to queue. Tracks: \`${res.tracks.length}\``;
        } else {
            const track = addedTrack;
            player.queue.add(track);
            const title = truncate(track.info.title || "Unknown track", 100);
            const song = track.info.uri ? `**[${title}](${track.info.uri})**` : `**${title}**`;
            queueTitle = "Track Queued";
            queueDescription = `${responseEmojis.success} ${song} added to queue. Artist: \`${truncate(track.info.author || "Unknown artist", 80)}\``;
        }

        if (!player.playing && !player.paused) await player.play();
        await updateNowPlayingMessage(client, player);

        return interaction.createFollowup({
            flags: 32768,
            components: [
                {
                    type: 17,
                    components: [
                        { type: 10, content: `### **${queueTitle}**` },
                        { type: 10, content: `> ${queueDescription}` }
                    ]
                }
            ]
        });
    }
};
