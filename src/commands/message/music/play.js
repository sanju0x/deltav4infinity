"use strict";
const responseEmojis = require("../../../settings/emoji");

const { voiceCheck } = require("../../../functions/core/permissions");
const { truncate } = require("../../../functions/core/format");
const { getMusicSettings } = require("../../../database/helpers/musicSettings");
const config = require("../../../settings/config");

const { updateNowPlayingMessage } = require("../../interaction/music/nowplaying");

module.exports = {
    name: "play",
    aliases: ["p"],
    description: "Play a song, playlist, or URL.",
    category: "music",
    permissions: { bot: ["Speak", "Connect"], user: ["Speak", "Connect"] },
    settings: { voice: true, player: false, current: false },
    devOnly: false,
    guildOnly: true,

    async execute(client, message, args) {
        const guild = client.guilds.get(message.guildID);
        const member = guild.members.get(message.author.id) || message.member;
        const check = voiceCheck(guild, member, client.lavalink.getPlayer(guild.id)?.voiceChannelId);
        if (!check.ok) return message.channel.createMessage(panel("Not in voice", check.reason, 0xed4245));
        const query = args.join(" ").trim();
        if (!query) return message.channel.createMessage(panel("Missing query", "Use `play <song, artist, or URL>`."));

        let player = client.lavalink.getPlayer(guild.id);
        const settings = getMusicSettings(guild.id);
        if (!player) {
            player = client.lavalink.createPlayer({ guildId: guild.id, voiceChannelId: check.channelId, textChannelId: message.channel.id, selfDeaf: true, volume: settings.volume, instaUpdateFiltersFix: true });
        }
        if (!player.connected) await player.connect();

        const source = settings.search_source || config.playerOptions.defaultSearchPlatform;
        const result = await player.search({ query, source }, message.author);
        if (!result?.tracks?.length) return message.channel.createMessage(panel("No results", `Couldn't find anything for \`${truncate(query, 180)}\`.`));

        let queueTitle;
        let queueDescription;
        if (result.loadType === "playlist") {
            player.queue.add(result.tracks);
            queueTitle = "Playlist Queued";
            queueDescription = `${responseEmojis.success} **${truncate(result.playlist?.name || "Unknown playlist", 100)}** added to queue. Tracks: \`${result.tracks.length}\``;
        } else {
            const track = result.tracks[0];
            player.queue.add(track);
            const title = truncate(track.info.title || "Unknown track", 100);
            const song = track.info.uri ? `**[${title}](${track.info.uri})**` : `**${title}**`;
            queueTitle = "Track Queued";
            queueDescription = `${responseEmojis.success} ${song} added to queue. Artist: \`${truncate(track.info.author || "Unknown artist", 80)}\``;
        }
        if (!player.playing && !player.paused) await player.play();
        await updateNowPlayingMessage(client, player);
        return message.channel.createMessage({
            flags: 32768,
            components: [{ type: 17, components: [
                { type: 10, content: `### **${queueTitle}**` },
                { type: 10, content: `> ${queueDescription}` }
            ] }]
        });
    }
};

function panel(title, content, extra) {
    const outcomes = {
        "Not in voice": [responseEmojis.warn, "Join a voice channel and use `/play` to start listening; use the player's channel to control existing playback."],
        "Missing query": [responseEmojis.error, "Try a more specific song name, artist, or a direct track URL."],
        "No results": [responseEmojis.warn, "Try a song title with the artist's name or a direct URL."],
        "Added to queue": [responseEmojis.queue, "Use `/queue` to see upcoming tracks."]
    };
    const [status, hint] = outcomes[title] || [responseEmojis.info, "Use `/queue` to see upcoming tracks."];
    return {
        flags: 32768,
        components: [{ type: 17, components: [
            { type: 10, content: `## **${title}**` },
            { type: 14, divider: true, spacing: 1 },
            { type: 10, content: `${status} ${String(content).replace(/^-#\s?/gm, "")}` },

            { type: 10, content: `-# Hint: ${hint}` }
        ] }]
    };
}
