"use strict";

const logger = require("../../../functions/core/logger");
const config = require("../../../settings/config");
const { getGuildSettings } = require("../../../database/helpers/guildSettings");
const { getMusicSettings } = require("../../../database/helpers/musicSettings");
const { buildGuildLogPayload } = require("../../../functions/ui/guildLogPanel");

module.exports = {
    name: "guildCreate",
    async execute(client, guild) {
        getGuildSettings(guild.id);
        getMusicSettings(guild.id);
        logger.event(`Joined guild "${guild.name}" (${guild.id}) - now in ${client.guilds.size} guild(s).`);

        const channel = config.guildJoinChannelId && client.getChannel(config.guildJoinChannelId);
        if (!channel?.createMessage) return;
        await channel.createMessage(buildGuildLogPayload(guild, {
            joined: true,
            totalGuilds: client.guilds.size
        })).catch((error) => logger.warn(`Could not send guild-join log: ${error.message}`));
    }
};
