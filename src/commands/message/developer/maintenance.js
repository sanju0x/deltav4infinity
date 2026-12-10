"use strict";

const { isMaintenanceEnabled, setMaintenanceEnabled } = require("../../../database/helpers/botSettings");

module.exports = {
    name: "maintenance",
    aliases: ["maint"],
    ownerOnly: true,
    description: "View or change the persistent bot maintenance mode.",

    async execute(client, message, args) {
        const action = args[0]?.toLowerCase();
        if (!action || action === "status") {
            return message.channel.createMessage({ flags: 32768, components: [{ type: 17, components: [{ type: 10, content: "## Maintenance status" }, { type: 14, divider: true, spacing: 1 }, { type: 10, content: `Maintenance mode is currently **${isMaintenanceEnabled() ? "on" : "off"}**.` }] }] });
        }

        if (!["on", "off"].includes(action)) {
            return message.channel.createMessage({ flags: 32768, components: [{ type: 17, components: [{ type: 10, content: "## Maintenance usage" }, { type: 14, divider: true, spacing: 1 }, { type: 10, content: "Use `maintenance on`, `maintenance off`, or `maintenance status`." }] }] });
        }

        const enabled = action === "on";
        setMaintenanceEnabled(enabled);

        return message.channel.createMessage({
            flags: 32768,
            components: [{
                type: 17,
                components: [
                    { type: 10, content: `## Maintenance ${enabled ? "enabled" : "disabled"}` },
                    { type: 14, divider: true, spacing: 1 },
                    { type: 10, content: enabled ? "-# The bot will now tell command users that it is under maintenance." : "-# Commands are available again." }
                ]
            }]
        });
    }
};
