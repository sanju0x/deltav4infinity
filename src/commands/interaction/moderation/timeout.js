"use strict";
const responseEmojis = require("../../../settings/emoji");

const { hasPermissions, canModerate, botCanModerate } = require("../../../functions/core/permissions");
const { parseDuration, humanizeMs } = require("../../../functions/core/format");
const { audit } = require("../../../functions/moderation/automod");
const config = require("../../../settings/config");

module.exports = {
    data: {
        name: "timeout",
        description: "Time out (mute) a member for a set duration.",
        default_member_permissions: String(1n << 40n),
        options: [
            { name: "user", description: "The member to time out", type: 6, required: true },
            {
                name: "duration",
                description: "Duration, e.g. 10m, 1h, 3d (max 28d). Omit to clear an existing timeout.",
                type: 3,
                required: false
            },
            { name: "reason", description: "Reason for the timeout", type: 3, required: false }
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
                        { type: 10, content: `${responseEmojis.warn} You need the **Moderate Members** (Timeout) permission.` },
                        { type: 10, content: "-# Hint: Ask a server administrator to review the required permissions and role positions." }
                    ]
                    }
                ]
            });
        }

        const userId = interaction.data.options.find((o) => o.name === "user").value;
        const durationRaw = interaction.data.options.find((o) => o.name === "duration")?.value;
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

        if (!durationRaw) {
            await target.edit({ communicationDisabledUntil: null }, reason);
            await audit(client, guild.id, userId, actor.id, "timeout-clear", reason);

            return interaction.createMessage({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **Timeout cleared**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.success} <@${userId}>'s timeout has been removed.` },
                        { type: 10, content: "-# Hint: Use `/mod` history with the user ID to review moderation actions." }
                    ]
                    }
                ]
            });
        }

        const ms = parseDuration(durationRaw);
        if (!ms || ms <= 0) {
            return interaction.createMessage({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **Invalid duration**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.error} Use something like \`10m\`, \`1h\`, \`3d\`.` },
                        { type: 10, content: "-# Hint: Use a duration such as 10m, 1h, or 3d, up to 28 days." }
                    ]
                    }
                ]
            });
        }

        if (ms > config.moderation.maxTimeoutMs) {
            return interaction.createMessage({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **Too long**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.error} Discord caps timeouts at 28 days.` },
                        { type: 10, content: "-# Hint: Use a duration such as 10m, 1h, or 3d, up to 28 days." }
                    ]
                    }
                ]
            });
        }

        try {
            const until = new Date(Date.now() + ms).toISOString();
            await target.edit({ communicationDisabledUntil: until }, reason);
            await audit(client, guild.id, userId, actor.id, "timeout", reason, ms);

            return interaction.createMessage({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **Member timed out**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.mute} <@${userId}> has been timed out for **${humanizeMs(ms)}**.\n**Reason:** ${reason}` },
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
                        { type: 10, content: "## **Failed to time out**" },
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
