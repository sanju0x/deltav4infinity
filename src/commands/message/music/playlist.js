const responseEmojis = require("../../../settings/emoji");
const { playlist } = require("../../../functions/music/playlists");
module.exports = {
    name: "playlist", category: "music", description: "Manage your personal playlists.", guildOnly: true,
    async execute(client, message, [action, name, ...args]) {
        const content = await playlist(client, message.guildID, message.channel.id, message.member, message.author, action, name, args.join(" "));
        return message.channel.createMessage(playlistReply(content, false, action));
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
