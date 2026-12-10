"use strict";

const JOIN_COLOR = 0x57F287;
const LEAVE_COLOR = 0xED4245;
const DELTA_LOGO = "<:deltalogo:1484506219858100304>";
const DELTA_REPLY = "<:delta_reply:1473695481791123520>";

function markdown(value) {
    return String(value || "Unknown").replace(/([\\`*_{}\[\]()#+\-.!|>])/g, "\\$1");
}

function guildIcon(guild) {
    if (typeof guild?.iconURL === "string" && guild.iconURL) return guild.iconURL;
    if (!guild?.id || !guild?.icon) return null;

    const extension = String(guild.icon).startsWith("a_") ? "gif" : "png";
    return `https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.${extension}?size=256`;
}

function creationTimestamp(guild) {
    const createdAt = guild?.createdAt instanceof Date
        ? guild.createdAt.getTime()
        : Number(guild?.createdAt);
    if (Number.isFinite(createdAt) && createdAt > 0) return Math.floor(createdAt / 1000);

    try {
        return Math.floor((Number(BigInt(guild.id) >> 22n) + 1420070400000) / 1000);
    } catch {
        return null;
    }
}

function valueOrUnknown(value) {
    return value ?? "Unknown";
}

function inlineCode(value) {
    return String(value ?? "Unknown").replace(/`/g, "'").replace(/[\r\n]+/g, " ").trim() || "Unknown";
}

function formattedCount(value) {
    return Number.isFinite(value) ? value.toLocaleString("en-US") : valueOrUnknown(value);
}

function ownerTag(guild) {
    const user = guild?.members?.get?.(guild?.ownerID)?.user;
    if (user?.tag) return user.tag;
    if (!user?.username) return "Unknown";
    return user.discriminator && user.discriminator !== "0"
        ? `${user.username}#${user.discriminator}`
        : user.username;
}

function creationDate(timestamp) {
    if (!timestamp) return "Unknown";
    const date = new Date(timestamp * 1_000);
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${String(date.getUTCDate()).padStart(2, "0")}/${months[date.getUTCMonth()]}/${date.getUTCFullYear()}`;
}

function buildGuildJoinComponents(guild, totalGuilds, icon, created) {
    const ownerId = inlineCode(guild?.ownerID);
    const details = {
        type: 10,
        content: [
            `- Name:\n-# ${DELTA_REPLY} \`${inlineCode(guild?.name)}\``,
            `- ID:\n-# ${DELTA_REPLY} \`${inlineCode(guild?.id)}\``,
            `- Owner:\n-# ${DELTA_REPLY} \`${inlineCode(ownerTag(guild))}\` (${ownerId})`,
            `- Member Count:\n-# ${DELTA_REPLY} \`${formattedCount(guild?.memberCount ?? guild?.members?.size)}\` Members`,
            `- Creation Date:\n-# ${DELTA_REPLY} \`${creationDate(created)}\``,
            `- Server Count:\n-# ${DELTA_REPLY} \`${formattedCount(totalGuilds)}\` Servers`
        ].join("\n")
    };

    return [
        { type: 10, content: `${DELTA_LOGO} **Joined a Guild !!**` },
        { type: 14 },
        icon ? {
            type: 9,
            components: [details],
            accessory: {
                type: 11,
                media: { url: icon },
                description: `${inlineCode(guild?.name)} server icon`
            }
        } : details,
        { type: 14 },
        { type: 10, content: "-# - Delta - Built By Delta & Sanju <3!" }
    ];
}

function buildGuildLogPayload(guild, { joined, totalGuilds }) {
    const icon = guildIcon(guild);
    const created = creationTimestamp(guild);

    if (joined) {
        return {
            flags: 32768,
            allowedMentions: { users: false },
            components: [{
                type: 17,
                accent_color: JOIN_COLOR,
                components: buildGuildJoinComponents(guild, totalGuilds, icon, created)
            }]
        };
    }

    const name = markdown(guild?.name);
    const owner = guild?.ownerID ? `<@${guild.ownerID}> \u2022 \`${guild.ownerID}\`` : "Unknown";
    const members = valueOrUnknown(guild?.memberCount ?? guild?.members?.size);
    const channels = valueOrUnknown(guild?.channels?.size);
    const roles = valueOrUnknown(guild?.roles?.size);
    const shard = valueOrUnknown(guild?.shard?.id);
    const status = "Server left";

    const header = {
        type: 10,
        content: `## \uD83D\uDCE4 ${status}\n**${name}**\n-# Server ID: \`${guild?.id || "Unknown"}\``
    };
    const components = [
        icon ? {
            type: 9,
            components: [header],
            accessory: {
                type: 11,
                media: { url: icon },
                description: `${name} server icon`
            }
        } : header,
        { type: 14, divider: true, spacing: 1 },
        { type: 10, content: `**Owner**\n${owner}` },
        { type: 10, content: `**Members:** \`${members}\`  \u2022  **Channels:** \`${channels}\`  \u2022  **Roles:** \`${roles}\`` },
        {
            type: 10,
            content: `-# ${created ? `Created <t:${created}:F> \u2022 ` : ""}Shard ${shard} \u2022 Total servers ${valueOrUnknown(totalGuilds)}`
        }
    ];

    return {
        flags: 32768,
        allowedMentions: { users: false },
        components: [{
            type: 17,
            accent_color: LEAVE_COLOR,
            components
        }]
    };
}

module.exports = { buildGuildLogPayload };
