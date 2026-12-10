"use strict";
const responseEmojis = require("../../../settings/emoji");

const { resolveMember } = require("../../../functions/core/prefixCommand"); const { userInfoPayload } = require("../../../functions/ui/utilityPanels");
module.exports = { name: "userinfo", aliases: ["ui", "whois"], guildOnly: true, description: "Show a user's profile card and no-prefix status.", category: "utility", permissions: { bot: [], user: [] }, settings: { voice: false, player: false, current: false }, devOnly: false, async execute(client, message, args) { const member = resolveMember(client.guilds.get(message.guildID), args[0]) || message.member; const payload = await userInfoPayload(member); return message.channel.createMessage({ flags: 32768, components: [{ type: 17, components: [
            { type: 10, content: "## **User information**" },
            { type: 14, divider: true, spacing: 1 },
            { type: 10, content: responseEmojis.info + " " + "The requested profile is shown below." },
            ...payload.content.components[0].components,
            { type: 10, content: "-# Hint: Use `/avatar` or `/banner` to view this user's profile images." }
        ] }] }, [payload.file]); } };
