"use strict";
const responseEmojis = require("../../../settings/emoji");

const { hasPermissions } = require("../../../functions/core/permissions");
const { getMusicSettings, setSearchSource } = require("../../../database/helpers/musicSettings");
const { SOURCES, findMusicSource } = require("../../../functions/music/musicSources");

function response(title, content, extra) {
    const outcomes = {
        "Missing permissions": [responseEmojis.warn, "Ask a server administrator to review the required permissions and role positions."],
        "Music search source": [responseEmojis.info, "Your source preference applies to new searches with `/play`."],
        "Unsupported source": [responseEmojis.error, "Choose one of the search sources offered by the command."],
        "Music source updated": [responseEmojis.music, "Your source preference applies to new searches with `/play`."]
    };
    const [status, hint] = outcomes[title] || [responseEmojis.info, "Your source preference applies to new searches with `/play`."];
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

module.exports = {
    data: {
        name: "setsource",
        description: "Set this server's default music search source.",
        default_member_permissions: "32",
        options: [{
            name: "source",
            description: "The service to search by default",
            type: 3,
            required: false,
            choices: SOURCES.map((source) => ({ name: source.name, value: source.value }))
        }]
    },

    async execute(client, interaction) {
        const guild = client.guilds.get(interaction.guildID);
        const actor = guild?.members.get(interaction.member.id) || interaction.member;
        if (!hasPermissions(actor, ["manageGuild"])) {
            return interaction.createMessage(response("Missing permissions", "You need the **Manage Server** permission to change this server's search source.", 0xED4245));
        }

        const value = interaction.data.options?.find((option) => option.name === "source")?.value;
        if (!value) {
            const current = findMusicSource(getMusicSettings(interaction.guildID).search_source);
            return interaction.createMessage(response("Music search source", `This server searches **${current?.name || "YouTube"}** by default. Use this command with a source to change it.`));
        }

        const source = findMusicSource(value);
        if (!source) {
            return interaction.createMessage(response("Unsupported source", "Choose one of the sources provided by the command.", 0xED4245));
        }

        setSearchSource(interaction.guildID, source.value);
        return interaction.createMessage(response("Music source updated", `New searches in this server will use **${source.name}** by default.`, 0x57F287));
    }
};
