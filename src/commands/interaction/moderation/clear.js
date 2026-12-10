"use strict";
const responseEmojis = require("../../../settings/emoji");

const { hasPermissions } = require("../../../functions/core/permissions");
const { scheduleMessageDeletion } = require("../../../functions/core/messageCleanup");
const config = require("../../../settings/config");

module.exports = {
    data: {
        name: "clear",
        description: "Bulk delete recent messages in this channel.",
        default_member_permissions: String(1 << 13),
        options: [
            {
                name: "amount",
                description: `Number of messages to delete (1-${config.moderation.clearMaxAmount})`,
                type: 4,
                required: true,
                min_value: 1,
                max_value: config.moderation.clearMaxAmount
            },
            { name: "user", description: "Only delete messages from this member", type: 6, required: false }
        ]
    },

    async execute(client, interaction) {
        const guild = client.guilds.get(interaction.guildID);
        const actor = guild.members.get(interaction.member.id);

        if (!hasPermissions(actor, ["manageMessages"])) {
            return interaction.createMessage({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **Missing permissions**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.warn} You need the **Manage Messages** permission.` },
                        { type: 10, content: "-# Hint: Ask a server administrator to review the required permissions and role positions." }
                    ]
                    }
                ]
            });
        }

        const amount = interaction.data.options.find((o) => o.name === "amount").value;
        const userId = interaction.data.options?.find((o) => o.name === "user")?.value;

        await interaction.defer(64);

        try {
            const channel = interaction.channel;
            const messages = await channel.getMessages({ limit: 100 });
            const filtered = (userId ? messages.filter((m) => m.author.id === userId) : messages).slice(0, amount);

            await channel.deleteMessages(
                filtered.map((m) => m.id),
                "Bulk clear via /clear"
            );

            const reply = await interaction.createFollowup({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **Messages cleared**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.clear} Deleted **${filtered.length}** message(s)${userId ? ` from <@${userId}>` : ""}.` },
                        { type: 10, content: "-# Hint: Discord bulk deletion only supports messages less than 14 days old." }
                    ]
                    }
                ]
            });
            scheduleMessageDeletion(reply);
            return reply;
        } catch (err) {
            return interaction.createFollowup({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **Failed to clear**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.error} Messages older than 14 days can't be bulk deleted. ${err.message}` },
                        { type: 10, content: "-# Hint: Choose 1–100 messages; messages older than 14 days cannot be bulk deleted." }
                    ]
                    }
                ]
            });
        }
    }
};
