"use strict";
const responseEmojis = require("../../../settings/emoji");

const { setCommandDisabled } = require("../../../database/helpers/guildSettings"); 
module.exports = { data: { name: "config", description: "Enable or disable a Utility or Moderation command.", default_member_permissions: "32", options: [{ name: "command", description: "Command name", type: 3, required: true }, { name: "enabled", description: "Whether the command is enabled", type: 5, required: true }] }, category: "settings", async execute(client, interaction) { const name = interaction.data.options.find((o) => o.name === "command").value.toLowerCase(), enabled = interaction.data.options.find((o) => o.name === "enabled").value, command = client.interactionCommands.get(name); if (!command || !["utility", "moderation"].includes(command.category)) return interaction.createMessage(panel("Unavailable command", "Choose a Utility or Moderation command.")); setCommandDisabled(interaction.guildID, name, !enabled); return interaction.createMessage(panel("Configuration updated", `\`${name}\` is now **${enabled ? "enabled" : "disabled"}**.`)); } };

function panel(title, content, extra) {
    const outcomes = {
        "Unavailable command": [responseEmojis.error, "Choose an existing Utility or Moderation command."],
        "Configuration updated": [responseEmojis.success, "Use `/help` to find available Utility and Moderation commands."]
    };
    const [status, hint] = outcomes[title] || [responseEmojis.info, "Use `/help` to find available Utility and Moderation commands."];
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
