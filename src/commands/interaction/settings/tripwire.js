const responseEmojis = require("../../../settings/emoji");
const { configure } = require("../../../functions/moderation/tripwire");
module.exports = {
    data: { name: "tripwire", description: "Configure automatic moderation in a tripwire channel.", default_member_permissions: "8", dm_permission: false,
        options: [{ name: "action", description: "Moderation action (timeout lasts ten minutes)", type: 3, required: true,
            choices: ["kick","timeout","ban","off"].map(value => ({ name: value, value })) },
            { name: "channel", description: "Channel to monitor", type: 7, channel_types: [0,5] }] },
    async execute(client, interaction) {
        await interaction.defer(64);
        const options = Object.fromEntries(interaction.data.options.map(option => [option.name, option.value]));
        const result = await configure(client, interaction.guildID, interaction.member, options.channel, options.action);
        return interaction.createFollowup({ ...cmdtripwireResponse(result), flags: 32768 | 64 });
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
