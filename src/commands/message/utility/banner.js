"use strict";
const responseEmojis = require("../../../settings/emoji");

const { resolveMember } = require("../../../functions/core/prefixCommand"); const { bannerUrl } = require("../../../functions/ui/utilityPanels");
module.exports = { name: "banner", aliases: [], guildOnly: true, description: "Show a user's profile banner.", category: "utility", permissions: { bot: [], user: [] }, settings: { voice: false, player: false, current: false }, devOnly: false, async execute(client, message, args) { const cached = (resolveMember(client.guilds.get(message.guildID), args[0]) || message.member).user; const user = await client.getRESTUser(cached.id).catch(() => cached); const url = bannerUrl(user); return message.channel.createMessage(panel("Banner", url ? `[Open banner](${url})` : "This user does not have a profile banner.", url)); } };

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
