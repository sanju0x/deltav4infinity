"use strict";
const responseEmojis = require("../../../settings/emoji");

const { userInfoPayload } = require("../../../functions/ui/utilityPanels");
module.exports = { data: { name: "userinfo", description: "Show a user's profile card and no-prefix status.", options: [{ name: "user", description: "User to inspect", type: 6, required: false }] }, category: "utility", async execute(client, interaction) { const id = interaction.data.options?.find((o) => o.name === "user")?.value || interaction.member.id; const member = client.guilds.get(interaction.guildID)?.members.get(id) || interaction.member; const payload = await userInfoPayload(member); return interaction.createMessage({ flags: 32768, components: [{ type: 17, components: [
            { type: 10, content: "## **User information**" },
            { type: 14, divider: true, spacing: 1 },
            { type: 10, content: responseEmojis.info + " " + "The requested profile is shown below." },
            ...payload.content.components[0].components,
            { type: 10, content: "-# Hint: Use `/avatar` or `/banner` to view this user's profile images." }
        ] }] }, [payload.file]); } };
