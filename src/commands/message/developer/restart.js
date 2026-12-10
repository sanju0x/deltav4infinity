"use strict";

const logger = require("../../../functions/core/logger");

function hasActiveMusic(client) {
    return [...(client.lavalink?.players?.values?.() || [])].some((player) => player.playing || player.queue?.current);
}

function restartProcess(client, requestedBy) {
    logger.warn(`Restart requested by ${requestedBy}.`);
    setTimeout(() => process.exit(0), 500).unref();
}

module.exports = {
    name: "restart",
    aliases: [],
    ownerOnly: true,
    description: "Restart this bot cluster, asking for confirmation when music is active.",

    async execute(client, message) {
        if (!hasActiveMusic(client)) {
            await message.channel.createMessage({
                flags: 32768,
                components: [{ type: 17, components: [
                    { type: 10, content: "## Restarting" },
                    { type: 14, divider: true, spacing: 1 },
                    { type: 10, content: "-# No active music was found. Restarting now." }
                ] }]
            });
            restartProcess(client, message.author.id);
            return;
        }

        return message.channel.createMessage({
            flags: 32768,
            components: [{ type: 17, components: [
                { type: 10, content: "## Music is playing" },
                { type: 14, divider: true, spacing: 1 },
                { type: 10, content: "-# Restarting will interrupt active playback. Confirm to continue." },
                { type: 1, components: [
                    { type: 2, style: 4, label: "Restart anyway", custom_id: `developer:restart:${message.author.id}` }
                ] }
            ] }]
        });
    }
};

module.exports.restartProcess = restartProcess;
