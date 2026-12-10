"use strict";
const responseEmojis = require("../../../settings/emoji");


const activity = require("../../../database/helpers/botActivity");
const config = require("../../../settings/config");
const logger = require("../../../functions/core/logger");
const { isOwner } = require("../../../functions/core/permissions");
const { getGuildSettings } = require("../../../database/helpers/guildSettings");
const { hasNoPrefixUser } = require("../../../database/helpers/noPrefixUsers");
const { isActive: hasActiveNoPrefixTrial } = require("../../../database/helpers/noPrefixTrials");
const { isMaintenanceEnabled } = require("../../../database/helpers/botSettings");
const { isBetaTester } = require("../../../functions/core/betaTester");
const { hasPermissions, voiceCheck } = require("../../../functions/core/permissions");


module.exports = {
    name: "messageCreate",

    async execute(client, message) {
        if (!message.author) return;
        const guildSettings = message.guildID && getGuildSettings(message.guildID);
        if (guildSettings?.tripwire_channel && guildSettings.tripwire_channel === message.channel?.id) {
            return require("../../../functions/moderation/tripwire").enforce(client, message, guildSettings.tripwire_action);
        }
        if (message.author.bot || !message.content) return;
        if (message.guildID && await require("../../../functions/moderation/automod").enforce(client, message)) return;

        const prefix = message.guildID ? guildSettings.prefix || config.prefix : config.prefix;
        const usesPrefix = message.content.startsWith(prefix);
        if (!usesPrefix && !client.messageCommands.has(message.content.trim().split(/\s+/)[0]?.toLowerCase())) return;
        const canUseNoPrefix = !usesPrefix && (hasNoPrefixUser(message.author.id) || await hasActiveNoPrefixTrial(message.author.id));
        if (!usesPrefix && !canUseNoPrefix) return;

        const content = usesPrefix ? message.content.slice(prefix.length) : message.content;
        const args = content.trim().split(/\s+/);
        const commandName = args.shift()?.toLowerCase();
        if (!commandName) return;

        const command = client.messageCommands.get(commandName);
        if (!command) return;
        if (await activity.blocked(message.author.id, message.guildID)) return;
        if (message.guildID && getGuildSettings(message.guildID).disabled_commands && require("../../../database/helpers/guildSettings").disabledCommands(message.guildID).includes(command.name)) return message.channel.createMessage(panel("Command disabled", "This command is disabled in this server."));

        const owner = isOwner(message.author.id);
        if (command.ownerOnly && !owner) return;

        if (isMaintenanceEnabled() && !owner && !await isBetaTester(client, message.author.id, message.member)) {
            return message.channel.createMessage({
                flags: 32768,
                components: [{ type: 17, components: [
                        { type: 10, content: "## **Under maintenance**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.warn} ${"The bot is currently under maintenance. Please try again later."}` },
                        { type: 10, content: "-# Hint: Try this command again after maintenance ends." }
                    ] }]
            });
        }

        logger.info(`Prefix command ${usesPrefix ? prefix : "[no-prefix]"}${commandName} run by ${message.author.tag || message.author.id} (${message.author.id})${message.guildID ? ` in ${message.guildID}` : " via DM"}.`);

        if (command.guildOnly && !message.guildID) {
            return message.channel.createMessage({
                flags: 32768,
                components: [
                    {
                        type: 17,
                        components: [
                        { type: 10, content: "## **Server only**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.warn} ${"That command only works inside a server."}` },
                        { type: 10, content: "-# Hint: Run this command inside a server." }
                    ]
                    }
                ]
            });
        }

        if (message.guildID && command.settings) {
            const guild = client.guilds.get(message.guildID);
            const member = guild.members.get(message.author.id) || message.member;
            const player = client.lavalink.getPlayer(message.guildID);
            const permissions = (value) => (value || []).map((permission) => ({
                "Manage Guild": "manageGuild", "Manage Messages": "manageMessages", "Kick Members": "kickMembers", "Ban Members": "banMembers", "Moderate Members": "moderateMembers", "Connect": "connect", "Speak": "speak"
            }[permission] || permission));
            if (!hasPermissions(member, permissions(command.permissions?.user))) return message.channel.createMessage(panel("Missing permissions", "You don't have the permissions required for that command."));
            if (!hasPermissions(guild.members.get(client.user.id), permissions(command.permissions?.bot))) return message.channel.createMessage(panel("Missing bot permissions", "I don't have the permissions required for that command."));
            if (command.settings.voice && !voiceCheck(guild, member, player?.voiceChannelId).ok) return message.channel.createMessage(panel("Voice required", "Join a voice channel first."));
            if (command.settings.player && !player) return message.channel.createMessage(panel("Nothing playing", "There is no active player in this server."));
            if (command.settings.current && !player?.queue?.current) return message.channel.createMessage(panel("Nothing playing", "There is no current track."));
        }

        try {
            activity.observe(client, message.author, message.guildID, command.name);
            await command.execute(client, message, args);
        } catch (err) {
            logger.error(`Error running prefix command "${commandName}":`, err);

            await message.channel
                .createMessage({
                    flags: 32768,
                    components: [
                        {
                            type: 17,
                            components: [
                        { type: 10, content: "## **Something went wrong**" },
                        { type: 14, divider: true, spacing: 1 },
                        { type: 10, content: `${responseEmojis.error} ${"Something went wrong running that command."}` },
                        { type: 10, content: "-# Hint: Try again in a moment; contact the bot team if the problem continues." }
                    ]
                        }
                    ]
                })
                .catch(() => {});
        }
    }
};


function panel(title, content, extra) {
    const outcomes = {
        "Command disabled": [responseEmojis.warn, "An administrator can enable this command with `/config`."],
        "Missing permissions": [responseEmojis.warn, "Ask a server administrator to review the required permissions and role positions."],
        "Missing bot permissions": [responseEmojis.warn, "Ask a server administrator to review the required permissions and role positions."],
        "Voice required": [responseEmojis.warn, "Join a voice channel and use `/play` to start listening; use the player's channel to control existing playback."],
        "Nothing playing": [responseEmojis.warn, "Join a voice channel and use `/play` to start listening; use the player's channel to control existing playback."]
    };
    const [status, hint] = outcomes[title] || [responseEmojis.info, "Use `/help` to review the available commands."];
    return {
        flags: 32768,
        components: [{ type: 17, components: [
            { type: 10, content: `## **${title}**` },
            { type: 14, divider: true, spacing: 1 },
            { type: 10, content: `${status} ${String(content).replace(/^-#\s?/gm, "")}` },
            ...(typeof extra === "string" ? [{ type: 12, items: [{ media: { url: extra } }] }] : []),
            { type: 10, content: `-# Hint: ${hint}` }
        ] }]
    };
}
