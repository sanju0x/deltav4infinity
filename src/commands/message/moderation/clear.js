"use strict";
const responseEmojis = require("../../../settings/emoji");

const config = require("../../../settings/config");
const { hasPermissions } = require("../../../functions/core/permissions");
const { scheduleMessageDeletion } = require("../../../functions/core/messageCleanup");

module.exports = {
    name: "clear", aliases: ["purge"], description: "Delete recent messages in this channel.", category: "moderation", permissions: { bot: ["Manage Messages"], user: ["Manage Messages"] }, settings: { voice: false, player: false, current: false }, devOnly: false, guildOnly: true,
    async execute(client, message, args) { const guild = client.guilds.get(message.guildID); const actor = guild.members.get(message.author.id); if (!hasPermissions(actor, ["manageMessages"])) return message.channel.createMessage(panel("Missing permissions", "You need **Manage Messages**.")); const amount = Number(args[0]); if (!Number.isInteger(amount) || amount < 1 || amount > config.moderation.clearMaxAmount) return message.channel.createMessage(panel("Invalid amount", `Choose a number from 1 to ${config.moderation.clearMaxAmount}.`)); const messages = await message.channel.getMessages({ limit: Math.min(100, amount + 1) }); const ids = messages.slice(0, amount + 1).map((item) => item.id); await message.channel.deleteMessages(ids, `Bulk clear by ${message.author.id}`); const reply = await message.channel.createMessage(panel("Messages cleared", `Deleted **${Math.max(0, ids.length - 1)}** message(s).`)); scheduleMessageDeletion(reply); return reply; }
};

function panel(title, content, extra) {
    const outcomes = {
        "Missing permissions": [responseEmojis.warn, "Ask a server administrator to review the required permissions and role positions."],
        "Invalid amount": [responseEmojis.error, "Choose 1–100 messages; messages older than 14 days cannot be bulk deleted."],
        "Messages cleared": [responseEmojis.clear, "Discord bulk deletion only supports messages less than 14 days old."]
    };
    const [status, hint] = outcomes[title] || [responseEmojis.success, "Discord bulk deletion only supports messages less than 14 days old."];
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
