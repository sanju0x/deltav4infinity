"use strict";

const logger = require("../../../functions/core/logger");
const config = require("../../../settings/config");
const { buildGuildLogPayload } = require("../../../functions/ui/guildLogPanel");

module.exports = {
    name: "guildDelete",

    async execute(client, guild) {
        logger.event(`Left guild "${guild.name || "Unknown"}" (${guild.id}) - now in ${client.guilds.size} guild(s).`);

        const channel = config.guildLeaveChannelId && client.getChannel(config.guildLeaveChannelId);
        if (!channel?.createMessage) return;
        await channel.createMessage(buildGuildLogPayload(guild, {
            joined: false,
            totalGuilds: client.guilds.size
        })).catch((error) => logger.warn(`Could not send guild-leave log: ${error.message}`));
    }
};
