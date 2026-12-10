"use strict";
const responseEmojis = require("../../../settings/emoji");

const { moderate } = require("../../../functions/moderation/moderationTools");

module.exports = {
    name: "mod", category: "moderation", guildOnly: true, description: "Slowmode, warning removal and moderation history.",
    async execute(client, message, [action, target, value, ...rest]) {
        const userId = String(target || "").replace(/[<@!>]/g, "");
        const reason = (action === "clearwarnings" || action === "slowmode" ? [value, ...rest] : rest).filter(Boolean).join(" ").slice(0, 400) || undefined;
        const content = await moderate(client, message.guildID, message.channel, message.author.id, action, userId, action === "slowmode" ? target : value, reason);
        return message.channel.createMessage({ ...panel("Moderation", content), allowedMentions: { everyone: false, users: false, roles: false } });
    }
};

function panel(title, content) {
    const success = /^(?:Slowmode (?:set|disabled)|Removed )/.test(content);
    const history = /^Case #|^No moderation history/.test(content);
    title = success ? (/^Slowmode/.test(content) ? "Slowmode updated" : "Warnings updated") : history ? "Moderation history" : "Moderation action unavailable";
    const hint = history ? "Use `/warnings` to review a member's active warnings." : "Use `/mod history` with a user to review recent moderation actions.";
    return { flags: 32768, components: [{ type: 17, components: [
        { type: 10, content: `## **${title}**` },
        { type: 14, divider: true, spacing: 1 },
        { type: 10, content: `${success ? responseEmojis.gavel : history ? responseEmojis.info : responseEmojis.warn} ${content}` },
        { type: 10, content: `-# Hint: ${hint}` }
    ] }] };
}
