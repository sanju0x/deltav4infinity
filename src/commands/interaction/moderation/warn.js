"use strict";
const responseEmojis = require("../../../settings/emoji");

const { hasPermissions, canModerate } = require("../../../functions/core/permissions");
const { addWarning, countWarnings } = require("../../../database/helpers/moderation");
const { audit } = require("../../../functions/moderation/automod");
const config = require("../../../settings/config");

module.exports = {
    data: {
        name: "warn",
        description: "Warn a member. Warnings are stored and viewable with /warnings.",
        default_member_permissions: String(1n << 40n),
        options: [
            { name: "user", description: "The member to warn", type: 6, required: true },
            { name: "reason", description: "Reason for the warning", type: 3, required: true }
        ]
    },

    async execute(client, interaction) {
        const guild = client.guilds.get(interaction.guildID);
        const actor = guild.members.get(interaction.member.id);

        if (!hasPermissions(actor, ["moderateMembers"])) {
            return interaction.createMessage({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **Missing permissions**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.warn} You need the **Moderate Members** permission.` },
                        { type: 10, content: "-# Hint: Ask a server administrator to review the required permissions and role positions." }
                    ]
                    }
                ]
            });
        }

        const userId = interaction.data.options.find((o) => o.name === "user").value;
        const reason = interaction.data.options.find((o) => o.name === "reason").value;
        const target = guild.members.get(userId);

        if (target) {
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
        }

        addWarning(guild.id, userId, actor.id, reason);
        await audit(client, guild.id, userId, actor.id, "warn", reason);
        const total = countWarnings(guild.id, userId);

        if (config.moderation.dmOnPunishment && target) {
            await target.user
                .getDMChannel()
                .then((dm) =>
                    dm.createMessage({
                        flags: 32768,
                        components: [
                            {
                                type: 17,
                                components: [
                        { type: 10, content: "## **You received a warning**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.info} You were warned in **${guild.name}**.\n**Reason:** ${reason}` },
                        { type: 10, content: "-# Hint: Use `/mod` history with the user ID to review moderation actions." }
                    ]
                            }
                        ]
                    })
                )
                .catch(() => {});
        }

        return interaction.createMessage({
            flags: 32768,
            components: [
                {
                    type: 17,
                    components: [
                        { type: 10, content: "## **Member warned**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.warn_icon} <@${userId}> has been warned.\n**Reason:** ${reason}` },
                        { type: 10, content: `This user now has ${total} warning(s).` },
                        { type: 10, content: "-# Hint: Use `/mod` history with the user ID to review moderation actions." }
                    ]
                }
            ]
        });
    }
};
