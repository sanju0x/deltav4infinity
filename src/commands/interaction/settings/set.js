"use strict";
const responseEmojis = require("../../../settings/emoji");

const { hasPermissions } = require("../../../functions/core/permissions");
module.exports = {
    data: { name: "set", description: "Configure server features", default_member_permissions: "32", dm_permission: false, options: [{ type: 1, name: "welcome", description: "Configure welcome, goodbye and automatic roles in Deltaweb" }] },
    category: "settings",
    async execute(client, interaction) {
        const guild = client.guilds.get(interaction.guildID);
        const member = guild?.members.get(interaction.member?.id) || interaction.member;
        if (!guild || (guild.ownerID !== member?.id && !hasPermissions(member, ["manageGuild"]))) return interaction.createMessage({ ...{ flags: 32768, components: [{ type: 17, components: [
            { type: 10, content: "## **Missing permissions**" },
            { type: 14, divider: true, spacing: 1 },
            { type: 10, content: responseEmojis.warn + " " + "Manage Server permission is required." },

            { type: 10, content: "-# Hint: Ask a server administrator to review your Manage Server permission." }
        ] }] }, flags: 32768 | 64 });
        const url = new URL(`/dashboard/servers/${guild.id}/welcome`, process.env.WEBSITE_URL || "https://delta-bot.online").href;
        return interaction.createMessage({ ...{ flags: 32768, components: [{ type: 17, components: [
            { type: 10, content: "## **Welcome settings**" },
            { type: 14, divider: true, spacing: 1 },
            { type: 10, content: responseEmojis.info + " " + "Customize welcome, goodbye and automatic roles in your Deltaweb server dashboard." },
            ...[{ type: 1, components: [{ type: 2, style: 5, label: "Open server dashboard", url }] }],
            { type: 10, content: "-# Hint: Changes apply to welcome messages, goodbye messages, and automatic roles." }
        ] }] }, flags: 32768 | 64 });
    }
};
