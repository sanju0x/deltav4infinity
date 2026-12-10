"use strict";

// Keep these shared SQL configuration values aligned with the dashboard schema.
// This copy ships with the bot so the website can be deployed independently.
const MUSIC_SOURCES = [
    { value: "ytsearch", name: "YouTube" }, { value: "ytmsearch", name: "YouTube Music" },
    { value: "spsearch", name: "Spotify" }, { value: "scsearch", name: "SoundCloud" },
    { value: "amsearch", name: "Apple Music" }, { value: "dzsearch", name: "Deezer" },
    { value: "jssearch", name: "JioSaavn" }
];
const IMAGE_HOSTS = ["cdn.discordapp.com", "media.discordapp.net", "i.imgur.com", "images.unsplash.com", "media.giphy.com", "i.giphy.com", "media.tenor.com"];

function imageUrl(value) {
    if (typeof value !== "string" || value.length > 2048) throw new Error("Image URL is too long.");
    if (!value) return "";
    let url;
    try { url = new URL(value); } catch { throw new Error("Enter a valid image URL."); }
    if (url.protocol !== "https:" || !IMAGE_HOSTS.includes(url.hostname) || url.username || url.password || (url.port && url.port !== "443")) {
        throw new Error(`Use an HTTPS image link from ${IMAGE_HOSTS.join(", ")}.`);
    }
    return url.href;
}

module.exports = { MUSIC_SOURCES, IMAGE_HOSTS, imageUrl };
