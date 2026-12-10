"use strict";

const { loadCommands } = require("../../../handler/commandHandler");
const { loadEvents } = require("../../../handler/eventHandler");
const { recordMaintenanceRun } = require("../../../database/helpers/maintenanceRuns");
const logger = require("../../../functions/core/logger");

module.exports = {
    name: "reload",
    aliases: [],
    ownerOnly: true,
    description: "Reload all slash/prefix commands and event listeners.",

    async execute(client, message) {
        const commands = loadCommands(client);
        const events = loadEvents(client);
        recordMaintenanceRun(message.author.id, commands, events);
        logger.success(`Reload requested by ${message.author.id}: ${commands.interaction} slash, ${commands.message} prefix, ${events} events.`);
        return message.channel.createMessage({ flags: 32768, components: [{ type: 17, components: [{ type: 10, content: "## Reload complete" }, { type: 14, divider: true, spacing: 1 }, { type: 10, content: `Reloaded **${commands.interaction}** slash command(s), **${commands.message}** prefix command(s), and **${events}** event listener(s).` }] }] });
    }
};
