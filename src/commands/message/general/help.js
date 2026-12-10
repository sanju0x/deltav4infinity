"use strict";

const config = require("../../../settings/config");
const { getGuildSettings } = require("../../../database/helpers/guildSettings");
const { panel } = require("../../interaction/general/help");

module.exports = {
    name: "help", aliases: ["commands"], description: "Browse commands by category with a dropdown menu.", category: "general",
    permissions: { bot: [], user: [] }, settings: { voice: false, player: false, current: false }, devOnly: false,
    async execute(client, message) {
        const prefix = message.guildID ? getGuildSettings(message.guildID).prefix || config.prefix : config.prefix;
        const { scheduleMessageTimeout } = require("../../../functions/core/interactionTimeout");
        const sent = await message.channel.createMessage({
            flags: 32768,
            allowedMentions: { users: false },
            components: [{ type: 17, components: panel(client, prefix, "home", message.author.id).components }]
        });
        scheduleMessageTimeout(sent, "help", prefix);
        return sent;
    }
};
