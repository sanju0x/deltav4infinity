"use strict";

const SOURCES = [
    { name: "YouTube", value: "ytsearch", aliases: ["youtube", "yt", "ytsearch"] },
    { name: "YouTube Music", value: "ytmsearch", aliases: ["youtube music", "ytmusic", "ytm", "ytmsearch"] },
    { name: "Spotify", value: "spsearch", aliases: ["spotify", "sp", "spsearch"] },
    { name: "SoundCloud", value: "scsearch", aliases: ["soundcloud", "sc", "scsearch"] },
    { name: "Apple Music", value: "amsearch", aliases: ["apple music", "apple", "am", "amsearch"] },
    { name: "Deezer", value: "dzsearch", aliases: ["deezer", "dz", "dzsearch"] },
    { name: "JioSaavn", value: "jssearch", aliases: ["jiosaavn", "jio saavn", "jio", "js", "jssearch"] }
];

function findMusicSource(input) {
    const normalized = input?.trim().toLowerCase();
    return SOURCES.find((source) => source.value === normalized || source.aliases.includes(normalized));
}

function sourceNames() {
    return SOURCES.map((source) => source.name).join(", ");
}

module.exports = { SOURCES, findMusicSource, sourceNames };
