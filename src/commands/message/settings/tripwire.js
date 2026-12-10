const responseEmojis = require("../../../settings/emoji");
const { configure } = require("../../../functions/moderation/tripwire");
module.exports = {
    name: "tripwire", category: "settings", guildOnly: true, description: "Delete messages and moderate members in a selected channel.",
    async execute(client, message, [channel, action]) {
        const id = channel?.replace(/^<#(\d+)>$/, "$1");
        return message.channel.createMessage(cmdtripwireResponse(await configure(client, message.guildID, message.member, id, channel === "off" ? "off" : action)));
    }
};

function cmdtripwireResponse(content) {
    const success = /^Tripwire (?:enabled|disabled)/.test(content);
    const title = success ? (/disabled/.test(content) ? "Tripwire disabled" : "Tripwire enabled") : "Tripwire unavailable";
    const hint = success ? (/disabled/.test(content) ? "Configure a channel and action to enable the tripwire again." : "Keep the tripwire separate from channels used by members.") : "Server administrators can select a text channel and choose kick, timeout, ban, or off.";
    return { flags: 32768, components: [{ type: 17, components: [
            { type: 10, content: `## **${title}**` },
            { type: 14, divider: true, spacing: 1 },
            { type: 10, content: (success ? responseEmojis.success : responseEmojis.warn) + " " + content },

            { type: 10, content: `-# Hint: ${hint}` }
        ] }] };
}
