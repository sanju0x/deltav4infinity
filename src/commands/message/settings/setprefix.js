"use strict";
const responseEmojis = require("../../../settings/emoji");

const { setPrefix } = require("../../../database/helpers/guildSettings");

function reply(message, title, content, extra) {
    const outcomes = {
        "Invalid prefix": [responseEmojis.error, "Choose 1–5 characters without spaces."],
        "Prefix updated": [responseEmojis.success, "The prefix applies to message commands in this server."]
    };
    let [status, hint] = outcomes[title] || [responseEmojis.info, "The prefix applies to message commands in this server."];
    const newPrefix = content.match(/prefix is now\s+`([^`]+)`/i)?.[1];
    if (newPrefix) hint = "Try `" + newPrefix + "help` with the new prefix.";
    return message.channel.createMessage({
        flags: 32768,
        components: [{ type: 17, components: [
            { type: 10, content: `## **${title}**` },
            { type: 14, divider: true, spacing: 1 },
            { type: 10, content: `${status} ${String(content).replace(/^-#\s?/gm, "")}` },

            { type: 10, content: `-# Hint: ${hint}` }
        ] }]
    });
}

module.exports = {
    name: "setprefix",
    aliases: ["prefix"],
    guildOnly: true,
    description: "Set the prefix used for commands in this server.",
    category: "settings",
    permissions: { bot: [], user: ["Manage Guild"] },
    settings: { voice: false, player: false, current: false },
    devOnly: false,

    async execute(client, message, args) {
        const prefix = String(args[0] || "").trim();
        if (!prefix || prefix.length > 5 || /\s/.test(prefix)) {
            return reply(message, "Invalid prefix", "Use between 1 and 5 non-space characters. Example: `setprefix !`");
        }

        setPrefix(message.guildID, prefix);
        return reply(message, "Prefix updated", `This server's command prefix is now \`${prefix}\`.`);
    }
};

