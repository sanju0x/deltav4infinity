"use strict";

const db = require("../db");
const config = require("../../settings/config");

const statements = {
    get: db.prepare("SELECT * FROM music_settings WHERE guild_id = ?"),
    insertDefault: db.prepare(
        "INSERT OR IGNORE INTO music_settings (guild_id, volume) VALUES (?, ?)"
    ),
    setVolume: db.prepare("UPDATE music_settings SET volume = ? WHERE guild_id = ?"),
    setTwentyFourSeven: db.prepare("UPDATE music_settings SET twenty_four_seven = ? WHERE guild_id = ?"),
    setAutoplay: db.prepare("UPDATE music_settings SET autoplay = ? WHERE guild_id = ?"),
    setTwentyFourSevenChannel: db.prepare("UPDATE music_settings SET twenty_four_seven_channel_id = ? WHERE guild_id = ?"),
    setTextChannel: db.prepare("UPDATE music_settings SET text_channel_id = ? WHERE guild_id = ?"),
    setSearchSource: db.prepare("UPDATE music_settings SET search_source = ? WHERE guild_id = ?"),
    getTwentyFourSevenGuilds: db.prepare(
        "SELECT * FROM music_settings WHERE twenty_four_seven = 1 AND twenty_four_seven_channel_id IS NOT NULL"
    )
};

function getMusicSettings(guildId) {
    statements.insertDefault.run(guildId, config.defaultVolume);
    return statements.get.get(guildId);
}

function setVolume(guildId, volume) {
    getMusicSettings(guildId);
    statements.setVolume.run(volume, guildId);
}

function setTwentyFourSeven(guildId, enabled) {
    getMusicSettings(guildId);
    statements.setTwentyFourSeven.run(enabled ? 1 : 0, guildId);
}

function setAutoplay(guildId, enabled) {
    getMusicSettings(guildId);
    statements.setAutoplay.run(enabled ? 1 : 0, guildId);
}

function setTwentyFourSevenChannel(guildId, channelId) {
    getMusicSettings(guildId);
    statements.setTwentyFourSevenChannel.run(channelId, guildId);
}

function setTextChannel(guildId, channelId) {
    getMusicSettings(guildId);
    statements.setTextChannel.run(channelId, guildId);
}

function setSearchSource(guildId, source) {
    getMusicSettings(guildId);
    statements.setSearchSource.run(source, guildId);
}

function getTwentyFourSevenGuilds() {
    return statements.getTwentyFourSevenGuilds.all();
}

module.exports = {
    getMusicSettings,
    setVolume,
    setTwentyFourSeven,
    setAutoplay,
    setTwentyFourSevenChannel,
    setTextChannel,
    setSearchSource,
    getTwentyFourSevenGuilds
};
