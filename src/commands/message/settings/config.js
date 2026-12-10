"use strict";
const responseEmojis = require("../../../settings/emoji");

const { setCommandDisabled } = require("../../../database/helpers/guildSettings"); 
module.exports = { name: "config", aliases: ["commandconfig"], guildOnly: true, description: "Enable or disable a Utility or Moderation command.", category: "settings", permissions: { bot: [], user: ["Manage Guild"] }, settings: { voice: false, player: false, current: false }, devOnly: false, async execute(client, message, args) { const name = String(args[0] || "").toLowerCase(), action = String(args[1] || "").toLowerCase(), command = client.messageCommands.get(name); if (!command || !["utility", "moderation"].includes(command.category) || !["enable", "disable"].includes(action)) return message.channel.createMessage(panel("Config usage", "Use `config <command> <enable|disable>` for a Utility or Moderation command.")); setCommandDisabled(message.guildID, command.name, action === "disable"); return message.channel.createMessage(panel("Configuration updated", `\`${command.name}\` is now **${action}d**.`)); } };

function panel(title, content, extra) {
    const outcomes = {
        "Config usage": [responseEmojis.info, "Use `/help` to find available Utility and Moderation commands."],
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
