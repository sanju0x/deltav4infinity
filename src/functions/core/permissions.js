"use strict";

function isOwner(userId) {
    const config = require("../../settings/config");
    return config.ownerIds.includes(userId);
}

function hasPermissions(member, perms = []) {
    if (!member || !member.permissions) return false;
    if (member.permissions.has("administrator")) return true;
    return perms.every((perm) => member.permissions.has(perm));
}

function canModerate(guild, actor, target) {
    if (!target) return { ok: false, reason: "That member could not be found." };
    if (target.id === guild.ownerID) return { ok: false, reason: "You can't moderate the server owner." };
    if (target.id === actor.id) return { ok: false, reason: "You can't moderate yourself." };

    const actorTop = highestRolePosition(guild, actor);
    const targetTop = highestRolePosition(guild, target);

    if (guild.ownerID !== actor.id && actorTop <= targetTop) {
        return { ok: false, reason: "You can't moderate someone with an equal or higher role than you." };
    }
    return { ok: true };
}

function botCanModerate(guild, botMember, target) {
    if (target.id === guild.ownerID) return { ok: false, reason: "I can't moderate the server owner." };
    const botTop = highestRolePosition(guild, botMember);
    const targetTop = highestRolePosition(guild, target);
    if (botTop <= targetTop) {
        return { ok: false, reason: "That member's highest role is above (or equal to) mine." };
    }
    return { ok: true };
}

function highestRolePosition(guild, member) {
    if (!member.roles || member.roles.length === 0) return 0;
    return member.roles.reduce((max, roleId) => {
        const role = guild.roles.get(roleId);
        return role && role.position > max ? role.position : max;
    }, 0);
}

function voiceCheck(guild, member, botVoiceChannelId) {
    const memberVoiceState = member.voiceState;
    if (!memberVoiceState || !memberVoiceState.channelID) {
        return { ok: false, reason: "You need to be in a voice channel first." };
    }
    if (botVoiceChannelId && memberVoiceState.channelID !== botVoiceChannelId) {
        return { ok: false, reason: "You need to be in the same voice channel as me." };
    }
    return { ok: true, channelId: memberVoiceState.channelID };
}

module.exports = {
    isOwner,
    hasPermissions,
    canModerate,
    botCanModerate,
    voiceCheck,
    highestRolePosition
};
