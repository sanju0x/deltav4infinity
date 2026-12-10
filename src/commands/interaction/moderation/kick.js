"use strict";
const responseEmojis = require("../../../settings/emoji");

const { hasPermissions, canModerate, botCanModerate } = require("../../../functions/core/permissions");
const { audit } = require("../../../functions/moderation/automod");
const config = require("../../../settings/config");

module.exports = {
    data: {
        name: "kick",
        description: "Kick a member from the server.",
        default_member_permissions: String(1 << 1),
        options: [
            { name: "user", description: "The member to kick", type: 6, required: true },
            { name: "reason", description: "Reason for the kick", type: 3, required: false }
        ]
    },

    async execute(client, interaction) {
        const guild = client.guilds.get(interaction.guildID);
        const actor = guild.members.get(interaction.member.id);

        if (!hasPermissions(actor, ["kickMembers"])) {
            return interaction.createMessage({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **Missing permissions**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.warn} You need the **Kick Members** permission.` },
                        { type: 10, content: "-# Hint: Ask a server administrator to review the required permissions and role positions." }
                    ]
                    }
                ]
            });
        }

        const userId = interaction.data.options.find((o) => o.name === "user").value;
        const reason = interaction.data.options.find((o) => o.name === "reason")?.value || "No reason provided";
        const target = guild.members.get(userId);

        if (!target) {
            return interaction.createMessage({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **Not found**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.error} That user isn't in this server.` },
                        { type: 10, content: "-# Hint: Check the target, your permissions, and the bot's role position before retrying." }
                    ]
                    }
                ]
            });
        }

        const hierarchyCheck = canModerate(guild, actor, target);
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

        const botCheck = botCanModerate(guild, guild.members.get(client.user.id), target);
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

        try {
            if (config.moderation.dmOnPunishment) {
                await target.user
                    .getDMChannel()
                    .then((dm) =>
                        dm.createMessage({
                            flags: 32768,
                            components: [
                                {
                                    type: 17,
                                    components: [
                        { type: 10, content: "## **You were kicked**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.info} You were kicked from **${guild.name}**.\n**Reason:** ${reason}` },
                        { type: 10, content: "-# Hint: Use `/mod` history with the user ID to review moderation actions." }
                    ]
                                }
                            ]
                        })
                    )
                    .catch(() => {});
            }

            await target.kick(reason);
            await audit(client, guild.id, userId, actor.id, "kick", reason);

            return interaction.createMessage({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **Member kicked**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.kick} <@${userId}> has been kicked.\n**Reason:** ${reason}` },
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
                        { type: 10, content: "## **Failed to kick**" },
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
