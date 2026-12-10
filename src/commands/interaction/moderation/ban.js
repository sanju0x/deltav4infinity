"use strict";
const responseEmojis = require("../../../settings/emoji");

const { hasPermissions, canModerate, botCanModerate } = require("../../../functions/core/permissions");
const { audit } = require("../../../functions/moderation/automod");
const config = require("../../../settings/config");

module.exports = {
    data: {
        name: "ban",
        description: "Ban a member from the server.",
        default_member_permissions: String(1 << 2),
        options: [
            { name: "user", description: "The member to ban", type: 6, required: true },
            { name: "reason", description: "Reason for the ban", type: 3, required: false },
            {
                name: "delete_days",
                description: "Days of message history to delete (0-7)",
                type: 4,
                required: false,
                min_value: 0,
                max_value: 7
            }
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

        const userId = interaction.data.options.find((o) => o.name === "user").value;
        const reason = interaction.data.options.find((o) => o.name === "reason")?.value || "No reason provided";
        const deleteDays = interaction.data.options.find((o) => o.name === "delete_days")?.value || 0;

        const targetMember = guild.members.get(userId);

        if (targetMember) {
            const hierarchyCheck = canModerate(guild, actor, targetMember);
            if (!hierarchyCheck.ok) {
                return interaction.createMessage({
                    flags: 32768,
                    components: [
                        {
                            type: 17,
                            components: [
                        { type: 10, content: "## **Can't do that**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.warn} ${hierarchyCheck.reason}` },
                        { type: 10, content: "-# Hint: Ask a server administrator to review the required permissions and role positions." }
                    ]
                        }
                    ]
                });
            }

            const botCheck = botCanModerate(guild, guild.members.get(client.user.id), targetMember);
            if (!botCheck.ok) {
                return interaction.createMessage({
                    flags: 32768,
                    components: [
                        {
                            type: 17,
                            components: [
                        { type: 10, content: "## **Can't do that**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.warn} ${botCheck.reason}` },
                        { type: 10, content: "-# Hint: Ask a server administrator to review the required permissions and role positions." }
                    ]
                        }
                    ]
                });
            }
        }

        try {
            if (config.moderation.dmOnPunishment && targetMember) {
                await targetMember.user
                    .getDMChannel()
                    .then((dm) =>
                        dm.createMessage({
                            flags: 32768,
                            components: [
                                {
                                    type: 17,
                                    components: [
                        { type: 10, content: "## **You were banned**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.info} You were banned from **${guild.name}**.\n**Reason:** ${reason}` },
                        { type: 10, content: "-# Hint: Use `/unban` with the user ID to revoke the ban." }
                    ]
                                }
                            ]
                        })
                    )
                    .catch(() => {});
            }

            await guild.banMember(userId, deleteDays, reason);
            await audit(client, guild.id, userId, actor.id, "ban", reason);

            return interaction.createMessage({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **Member banned**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.ban} <@${userId}> has been banned.\n**Reason:** ${reason}` },
                        { type: 10, content: "-# Hint: Use `/unban` with the user ID to revoke the ban." }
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
                        { type: 10, content: "## **Failed to ban**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.error} ${err.message}` },
                        { type: 10, content: "-# Hint: Check the target, your permissions, and the bot's role position before retrying." }
                    ]
                    }
                ]
            });
        }
    }
};
