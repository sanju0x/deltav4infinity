"use strict";
const responseEmojis = require("../../../settings/emoji");

const { bannerUrl } = require("../../../functions/ui/utilityPanels");
module.exports = { data: { name: "banner", description: "Show a user's profile banner.", options: [{ name: "user", description: "User to inspect", type: 6, required: false }] }, category: "utility", async execute(client, interaction) { const id = interaction.data.options?.find((o) => o.name === "user")?.value || interaction.member.id; const cached = client.guilds.get(interaction.guildID)?.members.get(id)?.user || interaction.member.user; const user = await client.getRESTUser(id).catch(() => cached); const url = bannerUrl(user); return interaction.createMessage(panel("Banner", url ? `[Open banner](${url})` : "This user does not have a profile banner.", url)); } };

function panel(title, content, extra) {

    const status = responseEmojis.info;
    const hint = "Use `/avatar` to view this user's profile image.";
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
