"use strict";

const changing = new Set();

async function runVoiceCommand(client, guildId, member, command, textChannelId) {
    const guild = client.guilds.get(guildId);
    const destination = guild?.channels.get(member?.voiceState?.channelID);
    if (!destination) return "Join a voice channel first.";
    let player = client.lavalink.getPlayer(guildId);
    const track = player?.queue.current;
    if (changing.has(guildId)) return "A voice change is already in progress. Please wait.";
    changing.add(guildId);
    try {
        const permissions = destination.permissionsOf(client.user.id);
        if (!permissions.has("connect") || !permissions.has("speak")) return "I need Connect and Speak permissions in your voice channel.";
        if (!player) {
            const settings = require("../../database/helpers/musicSettings").getMusicSettings(guildId);
            player = client.lavalink.createPlayer({ guildId, voiceChannelId: destination.id, textChannelId, selfDeaf: true, volume: settings.volume });
            await player.connect();
            return "Voice player created in <#" + destination.id + ">.";
        }
        if (command === "move") {
            if (destination.id === player.voiceChannelId) return "I am already in your voice channel.";
            const { twenty_four_seven, twenty_four_seven_channel_id } = require("../../database/helpers/musicSettings").getMusicSettings(guildId);
            if (twenty_four_seven && destination.id !== twenty_four_seven_channel_id) return "24/7 mode keeps me in <#" + twenty_four_seven_channel_id + ">. Turn it off with /247 before moving me.";
            const source = guild.channels.get(player.voiceChannelId);
            if (track && !source?.voiceMembers) return "I could not check who is listening in my voice channel.";
            if (track && [...source.voiceMembers.values()].some(listener => !listener.bot && !listener.user?.bot)) {
                return "Someone is listening in my voice channel. Please wait until they leave.";
            }
            await player.changeVoiceState({ voiceChannelId: destination.id, selfMute: player.options.selfMute, selfDeaf: player.options.selfDeaf });
            return "Moved playback to <#" + destination.id + ">.";
        }
        if (destination.id !== player.voiceChannelId) return "Join my voice channel to repair playback.";
        if (!track) {
            // Retain the local queue/settings, recreate the idle remote player and refresh Discord voice.
            if (!player.node.connected) return "The audio node is reconnecting. Please try again shortly.";
            if (player.get("internal_nodeChanging")) return "The player is changing nodes. Please wait.";
            player.set("internal_nodeChanging", true);
            try {
                await player.node.destroyPlayer(guildId);
                await player.connect();
                const voice = { ...player.voice, channelId: player.voiceChannelId };
                if (voice.token && voice.endpoint && voice.sessionId) {
                    await player.node.updatePlayer({ guildId, playerOptions: { voice, volume: player.lavalinkVolume, paused: false } });
                    player.paused = false;
                    player.playing = false;
                    await player.filterManager.applyPlayerFilters();
                } else return "Voice reconnection requested in <#" + destination.id + ">. Waiting for Discord to send a voice session.";
                return "Idle voice player recreated in <#" + destination.id + ">.";
            } finally { player.set("internal_nodeChanging", false); }
        }
        const voice = { ...player.voice, channelId: player.voiceChannelId };
        if (!voice.token || !voice.endpoint || !voice.sessionId || !player.node.connected || !track.encoded) {
            return "The voice connection is still unavailable. Please try again once it reconnects.";
        }
        // Recreate the remote audio player while retaining the local queue and Discord voice session.
        const seekable = track.info.isSeekable && !track.info.isStream;
        const position = player.paused ? player.lastPosition : player.position;
        const volume = player.volume;
        const options = {
            voice, track: { encoded: track.encoded, userData: track.userData },
            volume: player.lavalinkVolume, paused: player.paused,
            ...(seekable && { position: Math.max(0, Math.min(track.info.duration, position)) })
        };
        // Lavalink uses this guard during player migration to keep cleanup events from advancing the queue.
        if (player.get("internal_nodeChanging")) return "The player is changing nodes. Please wait.";
        player.set("internal_nodeChanging", true);
        try {
            await player.node.destroyPlayer(guildId);
            player.set("repairTrackStart", { track, paused: options.paused });
            await player.node.updatePlayer({ guildId, playerOptions: options });
            player.volume = volume;
            await player.filterManager.applyPlayerFilters();
        } catch (error) {
            player.set("repairTrackStart", null);
            throw error;
        } finally {
            player.set("internal_nodeChanging", false);
        }
        return seekable ? "Voice player repaired at the saved playback position." : "Voice player repaired. This source resumes without seeking.";
    } finally {
        changing.delete(guildId);
    }
}

module.exports = { runVoiceCommand };
