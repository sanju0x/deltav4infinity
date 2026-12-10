"use strict";

async function fetchLyrics(title, artist) {
    try {
        const params = new URLSearchParams({ track_name: title || "", artist_name: artist || "" });
        const response = await fetch(`https://lrclib.net/api/search?${params.toString()}`);
        if (!response.ok) return null;
        const results = await response.json();
        const match = results.find((entry) => entry.plainLyrics) || results[0];
        return match?.plainLyrics || match?.syncedLyrics || null;
    } catch {
        return null;
    }
}

module.exports = { fetchLyrics };
