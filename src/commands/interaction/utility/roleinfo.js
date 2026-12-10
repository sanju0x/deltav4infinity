"use strict";
const responseEmojis = require("../../../settings/emoji");

module.exports = { data: { name: "roleinfo", description: "Show information about a server role.", options: [{ name: "role", description: "Role to inspect", type: 8, required: true }] }, category: "utility", async execute(client, interaction) { const guild = client.guilds.get(interaction.guildID), id = interaction.data.options.find((o) => o.name === "role").value, role = guild.roles.get(id); return interaction.createMessage(panel("Role information", `**${role.name}**\nID: \`${role.id}\`\nMembers: \`${guild.members.filter((member) => member.roles.includes(role.id)).length}\`\nColor: \`${role.color ? `#${role.color.toString(16).padStart(6, "0")}` : "Default"}\``)); } };

function panel(title, content, extra) {

    const status = responseEmojis.info;
    const hint = "Use `/serverinfo` for a server overview.";
    return {
        flags: 32768,
        components: [{ type: 17, components: [
            { type: 10, content: `## **${title}**` },
            { type: 14, divider: true, spacing: 1 },
            { type: 10, content: `${status} ${String(content).replace(/^-#\s?/gm, "")}` },
            ...(typeof extra === "string" ? [{ type: 12, items: [{ media: { url: extra } }] }] : []),
            { type: 10, content: `-# Hint: ${hint}` }
        ] }]
    };
}
