"use strict";
const responseEmojis = require("../../../settings/emoji");

const { moderate } = require("../../../functions/moderation/moderationTools");

const user = { name: "user", description: "Member", type: 6, required: true };
const reason = { name: "reason", description: "Audit reason", type: 3, max_length: 400 };
module.exports = {
    data: { name: "mod", description: "Moderation tools and case history", dm_permission: false,
        default_member_permissions: String(1n << 40n),
        options: [
            { name: "slowmode", description: "Set slowmode in this channel", type: 1, options: [{ name: "seconds", description: "0 disables slowmode", type: 4, required: true, min_value: 0, max_value: 21600 }, reason] },
            { name: "history", description: "View the last ten moderation cases", type: 1, options: [user] },
            { name: "clearwarnings", description: "Clear a member's warnings", type: 1, options: [user, reason] },
            { name: "unwarn", description: "Remove one warning", type: 1, options: [user, { name: "id", description: "Warning ID", type: 4, required: true, min_value: 1 }, reason] }
        ] },
    async execute(client, interaction) {
        await interaction.defer(64);
        const command = interaction.data.options[0];
        const args = Object.fromEntries((command.options || []).map(o => [o.name, o.value]));
        const content = await moderate(client, interaction.guildID, interaction.channel, interaction.member.id, command.name, args.user, args.seconds ?? args.id, args.reason);
        return interaction.createFollowup({ ...panel("Moderation", content), flags: 32768 | 64, allowedMentions: { everyone: false, users: false, roles: false } });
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
