"use strict";
const responseEmojis = require("../../../settings/emoji");

const { hasPermissions } = require("../../../functions/core/permissions");
const { setPrefix } = require("../../../database/helpers/guildSettings");

function response(title, content, extra) {
    const outcomes = {
        "Missing permissions": [responseEmojis.warn, "Ask a server administrator to review the required permissions and role positions."],
        "Invalid prefix": [responseEmojis.error, "Choose 1–5 characters without spaces."],
        "Prefix updated": [responseEmojis.success, "The prefix applies to message commands in this server."]
    };
    let [status, hint] = outcomes[title] || [responseEmojis.info, "The prefix applies to message commands in this server."];
    const newPrefix = content.match(/prefix is now\s+`([^`]+)`/i)?.[1];
    if (newPrefix) hint = "Try `" + newPrefix + "help` with the new prefix.";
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

function validatePrefix(value) {
    const prefix = String(value || "").trim();
    if (!prefix || prefix.length > 5 || /\s/.test(prefix)) return null;
    return prefix;
}

module.exports = {
    data: {
        name: "setprefix",
        description: "Set the prefix used for commands in this server.",
        default_member_permissions: "32",
        options: [{ name: "prefix", description: "A 1–5 character prefix without spaces", type: 3, required: true, max_length: 5 }]
    },
    category: "settings",

    async execute(client, interaction) {
        const guild = client.guilds.get(interaction.guildID);
        const actor = guild?.members.get(interaction.member.id) || interaction.member;
        if (!hasPermissions(actor, ["manageGuild"])) {
            return interaction.createMessage(response("Missing permissions", "You need the **Manage Server** permission to change the command prefix."));
        }

        const prefix = validatePrefix(interaction.data.options?.find((option) => option.name === "prefix")?.value);
        if (!prefix) {
            return interaction.createMessage(response("Invalid prefix", "Use between 1 and 5 non-space characters."));
        }

        setPrefix(interaction.guildID, prefix);
        return interaction.createMessage(response("Prefix updated", `This server's command prefix is now \`${prefix}\`.`));
    }
};

