const responseEmojis = require("../../../settings/emoji");
const { playlist } = require("../../../functions/music/playlists");
const name = { name: "name", description: "Playlist name", type: 3, required: true, max_length: 32 };
const descriptions = { create: "Create a playlist", delete: "Delete a playlist", add: "Save a song or URL", addcurrent: "Save the current track", edit: "Rename a playlist", load: "Queue a playlist", list: "List your playlists" };
module.exports = {
    data: { name: "playlist", description: "Manage your personal playlists.", dm_permission: false,
        options: Object.entries(descriptions).map(([action, description]) => {
            const options = action === "list" ? [{ name: "page", description: "Page number", type: 4, min_value: 1 }] : [name];
            if (action === "add" || action === "edit") options.push({ name: "value", type: 3, required: true, description: action === "add" ? "Song name or URL" : "New playlist name" });
            return { name: action, description, type: 1, options };
        }) },
    async execute(client, interaction) {
        await interaction.defer(64);
        const command = interaction.data.options[0];
        const args = Object.fromEntries((command.options || []).map(option => [option.name, option.value]));
        try {
            const content = await playlist(client, interaction.guildID, interaction.channel.id, interaction.member, interaction.member.user, command.name, args.name || args.page, args.value);
            return interaction.createFollowup(playlistReply(content, true, command.name));
        } catch (error) {
            require("../../../functions/core/logger").error("Playlist command failed:", error);
            return interaction.createFollowup(playlistReply("Could not complete that playlist action. Please try again shortly.", true));
        }
    }
};

function playlistReply(content, ephemeral = false, action) {
    const success = /^(?:Created |Playlist (?:deleted|renamed)|Track added|Queued [1-9])/.test(content);
    const listing = action === "list" && /\(\d+ tracks\)/.test(content);
    const title = success ? ({ create: "Playlist created", delete: "Playlist deleted", edit: "Playlist renamed", load: "Playlist loaded", add: "Track saved", addcurrent: "Current track saved" }[action] || "Playlist updated") : listing ? "Your playlists" : "Playlist result";
    const loaded = content.match(/Queued (\d+) of (\d+) tracks/);
    const hint = loaded && Number(loaded[1]) < Number(loaded[2]) ? "Unplayable tracks were skipped; check their saved names or URLs." : action === "load" && success ? "Use `/queue` to review the loaded tracks." : listing ? "Use `/playlist load` with a name to start listening." : "Use `/playlist list` to review your saved playlists.";
    return {
        flags: 32768 | (ephemeral ? 64 : 0),
        allowedMentions: { everyone: false, users: false, roles: false },
        components: [{ type: 17, components: [
            { type: 10, content: `## **${title}**` },
            { type: 14, divider: true, spacing: 1 },
            { type: 10, content: `${success ? responseEmojis.success : listing ? responseEmojis.info : responseEmojis.warn} ${content}` },
            { type: 10, content: `-# Hint: ${hint}` }
        ] }]
    };
}
