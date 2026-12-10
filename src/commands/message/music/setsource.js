"use strict";
const responseEmojis = require("../../../settings/emoji");

const { hasPermissions } = require("../../../functions/core/permissions");
const { getMusicSettings, setSearchSource } = require("../../../database/helpers/musicSettings");
const { findMusicSource, sourceNames } = require("../../../functions/music/musicSources");

function reply(message, title, content, extra) {
    const outcomes = {
        "Missing permissions": [responseEmojis.warn, "Ask a server administrator to review the required permissions and role positions."],
        "Music search source": [responseEmojis.info, "Your source preference applies to new searches with `/play`."],
        "Unsupported source": [responseEmojis.error, "Choose one of the search sources offered by the command."],
        "Music source updated": [responseEmojis.music, "Your source preference applies to new searches with `/play`."]
    };
    const [status, hint] = outcomes[title] || [responseEmojis.info, "Your source preference applies to new searches with `/play`."];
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
    name: "setsource",
    aliases: ["source"],
    guildOnly: true,
    description: "Set this server's default music search source.",
    category: "music",
    permissions: { bot: [], user: ["Manage Guild"] },
    settings: { voice: false, player: false, current: false },
    devOnly: false,

    async execute(client, message, args) {
        if (!hasPermissions(message.member, ["manageGuild"])) {
            return reply(message, "Missing permissions", "You need the **Manage Server** permission to change this server's search source.", 0xED4245);
        }

        if (!args.length) {
            const current = findMusicSource(getMusicSettings(message.guildID).search_source);
            return reply(message, "Music search source", `This server searches **${current?.name || "YouTube"}** by default.\n\nAvailable sources: ${sourceNames()}.`);
        }

        const source = findMusicSource(args.join(" "));
        if (!source) {
            return reply(message, "Unsupported source", `Use one of: ${sourceNames()}.`, 0xED4245);
        }

        setSearchSource(message.guildID, source.value);
        return reply(message, "Music source updated", `New searches in this server will use **${source.name}** by default.`, 0x57F287);
    }
};
