"use strict";

const MUSIC_EMOJI = "<a:Music:1430442729648816209>";

async function setStatus(client, player, status) {
    if (!player?.voiceId || typeof client?.setVoiceChannelStatus !== "function") return false;
    try {
        await client.setVoiceChannelStatus(player.voiceId, status);
        return true;
    } catch {
        return false;
    }
}

function setPlayingVoiceStatus(client, player, track) {
    const title = track?.info?.title || "Unknown track";
    const author = track?.info?.author || "Unknown artist";
    return setStatus(client, player, `${MUSIC_EMOJI} • **${title} - by ${author}**`);
}

function setIdleVoiceStatus(client, player, prefix) {
    return setStatus(client, player, `/play • ${prefix}play to vibe with Delta`);
}

module.exports = { setPlayingVoiceStatus, setIdleVoiceStatus };
