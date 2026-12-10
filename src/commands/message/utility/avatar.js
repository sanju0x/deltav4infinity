"use strict";
const responseEmojis = require("../../../settings/emoji");

const { resolveMember } = require("../../../functions/core/prefixCommand"); const { avatarUrl } = require("../../../functions/ui/utilityPanels");
module.exports = { name: "avatar", aliases: ["av"], guildOnly: true, description: "Show a user's avatar.", category: "utility", permissions: { bot: [], user: [] }, settings: { voice: false, player: false, current: false }, devOnly: false, async execute(client, message, args) { const user = (resolveMember(client.guilds.get(message.guildID), args[0]) || message.member).user; const url = avatarUrl(user); return message.channel.createMessage(panel("Avatar", `[Open avatar](${url})`, url)); } };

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
