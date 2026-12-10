"use strict";
const responseEmojis = require("../../../settings/emoji");

const { hasPermissions } = require("../../../functions/core/permissions");
const { audit } = require("../../../functions/moderation/automod");

module.exports = {
    data: {
        name: "unban",
        description: "Unban a user by ID.",
        default_member_permissions: String(1 << 2),
        options: [
            { name: "user_id", description: "The user ID to unban", type: 3, required: true },
            { name: "reason", description: "Reason for the unban", type: 3, required: false }
        ]
    },

    async execute(client, interaction) {
        const guild = client.guilds.get(interaction.guildID);
        const actor = guild.members.get(interaction.member.id);

        if (!hasPermissions(actor, ["banMembers"])) {
            return interaction.createMessage({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **Missing permissions**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.warn} You need the **Ban Members** permission.` },
                        { type: 10, content: "-# Hint: Ask a server administrator to review the required permissions and role positions." }
                    ]
                    }
                ]
            });
        }

        const userId = interaction.data.options.find((o) => o.name === "user_id").value;
        const reason = interaction.data.options.find((o) => o.name === "reason")?.value || "No reason provided";

        try {
            await guild.unbanMember(userId, reason);
            await audit(client, guild.id, userId, actor.id, "unban", reason);

            return interaction.createMessage({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **Member unbanned**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.unban} <@${userId}> has been unbanned.\n**Reason:** ${reason}` },
                        { type: 10, content: "-# Hint: Use `/mod` history with the user ID to review moderation actions." }
                    ]
                    }
                ]
            });
        } catch (err) {
            return interaction.createMessage({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **Failed to unban**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.error} Make sure that user ID is actually banned, and is a valid snowflake.` },
                        { type: 10, content: "-# Hint: Check the target, your permissions, and the bot's role position before retrying." }
                    ]
                    }
                ]
            });
        }
    }
};
