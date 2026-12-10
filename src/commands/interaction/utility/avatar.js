"use strict";
const responseEmojis = require("../../../settings/emoji");

const { avatarUrl } = require("../../../functions/ui/utilityPanels");
module.exports = { data: { name: "avatar", description: "Show a user's avatar.", options: [{ name: "user", description: "User to inspect", type: 6, required: false }] }, category: "utility", async execute(client, interaction) { const id = interaction.data.options?.find((o) => o.name === "user")?.value || interaction.member.id; const user = client.guilds.get(interaction.guildID)?.members.get(id)?.user || interaction.member.user; return interaction.createMessage(panel("Avatar", `[Open avatar](${avatarUrl(user)})`, avatarUrl(user))); } };

function panel(title, content, extra) {

    const status = responseEmojis.info;
    const hint = "Use `/banner` to see this user's banner, if available.";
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
