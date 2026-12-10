"use strict";
const responseEmojis = require("../../../settings/emoji");

const { hasPermissions } = require("../../../functions/core/permissions");
const { getWarnings } = require("../../../database/helpers/moderation");
const { moderate } = require("../../../functions/moderation/moderationTools");

module.exports = {
    data: {
        name: "warnings",
        description: "View or clear a member's warnings.",
        default_member_permissions: String(1n << 40n),
        options: [
            { name: "user", description: "The member to check", type: 6, required: true },
            {
                name: "clear",
                description: "Clear all of this member's warnings",
                type: 5,
                required: false
            }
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
        const shouldClear = interaction.data.options?.find((o) => o.name === "clear")?.value;

        if (shouldClear) {
            const content = await moderate(client, guild.id, interaction.channel, actor.id, "clearwarnings", userId);
            return interaction.createMessage({ ...panel("Warnings", content), flags: 32768 | 64, allowedMentions: { everyone: false, users: false, roles: false } });

        }

        const warnings = getWarnings(guild.id, userId);
        if (!warnings.length) {
            return interaction.createMessage({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **No warnings**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.info} <@${userId}> has no warnings.` },
                        { type: 10, content: "-# Hint: Use `/mod` unwarn with the user and warning ID to remove an entry." }
                    ]
                    }
                ]
            });
        }

        const components = [
                        { type: 10, content: "## **Warnings**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.info} Warnings for <@${userId}>` }
                    ];

        warnings.slice(0, 15).forEach((w) => {
            components.push({
                type: 10,
                content: `**#${w.id}** • <t:${Math.floor(w.created_at / 1000)}:R> • by <@${w.moderator_id}>\n${w.reason}`
            });
        });

        if (warnings.length > 15) {
            components.push({ type: 10, content: `-# ...and ${warnings.length - 15} more.` });
        }

        return interaction.createMessage({
            flags: 32768,
            components: [
                {
                    type: 17,
                    components: [...components, { type: 10, content: "-# Hint: Use `/mod` unwarn with the user and warning ID to remove an entry." }]
                }
            ]
        });
    }
};

function panel(title, content, extra) {

    const status = responseEmojis.info;
    const hint = "Use `/mod` unwarn with the user and warning ID to remove an entry.";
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
