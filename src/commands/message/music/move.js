"use strict";
const responseEmojis = require("../../../settings/emoji");

const { runVoiceCommand } = require("../../../functions/music/voiceCommands");

module.exports = {
    name: "move", category: "music", guildOnly: true, description: "Move playback to your voice channel when nobody is listening.",
    async execute(client, message) {
        const result = await runVoiceCommand(client, message.guildID, message.member, "move", message.channel.id);
        return message.channel.createMessage(moveResponse(result));
    }
};

function moveResponse(content) {
    const success = /^(?:Voice player (?:created|repaired)|Moved playback|Idle voice player recreated)/.test(content);
    const pending = /Waiting|reconnection requested|reconnecting|Please wait/.test(content);
    const title = success ? "Voice channel updated" : pending ? "Voice connection pending" : "Voice action unavailable";
    const hint = success ? "Use `/nowplaying` to check the current track." : "Join the player's voice channel and check that the bot can Connect and Speak.";
    return { flags: 32768, components: [{ type: 17, components: [
            { type: 10, content: `## **${title}**` },
            { type: 14, divider: true, spacing: 1 },
            { type: 10, content: (success ? responseEmojis.voice : responseEmojis.warn) + " " + content },

            { type: 10, content: `-# Hint: ${hint}` }
        ] }] };
}
