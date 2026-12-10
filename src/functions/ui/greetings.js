"use strict";
const db = require("../../database/db");
const { imageUrl } = require("./dashboardConfig");
const { highestRolePosition, hasPermissions } = require("../core/permissions");
const logger = require("../core/logger");
db.exec("CREATE TABLE IF NOT EXISTS greetings (guild_id TEXT PRIMARY KEY, config TEXT NOT NULL)");

function saveGreetings(guildId, config) {
    db.prepare("INSERT INTO greetings VALUES (?, ?) ON CONFLICT(guild_id) DO UPDATE SET config = excluded.config").run(guildId, JSON.stringify(config || {}));
}
function format(text, guild, user, mention = true) {
    const count = guild.memberCount || 0;
    const suffix = count % 100 >= 11 && count % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" }[count % 10] || "th");
    const values = { user: mention ? `<@${user.id}>` : user.username, username: user.username || "Member",
        server: guild.name, count: String(count), memberpositions: count + suffix, userid: user.id };
    return String(text || "").replace(/\{(user|username|server|count|memberpositions|userid)\}/g, (_, key) => values[key]);
}
async function loadRemoteImage(value) {
    const response = await fetch(imageUrl(value), { redirect: "error", signal: AbortSignal.timeout(8000) });
    if (!response.ok || !/^image\/(png|jpeg|webp|gif)(;|$)/i.test(response.headers.get("content-type") || "")) throw new Error("Use a PNG, JPEG, WebP or GIF image.");
    const chunks = []; let size = 0;
    for await (const chunk of response.body) {
        size += chunk.length;
        if (size > 8 * 1024 * 1024) throw new Error("Image exceeds 8 MB.");
        chunks.push(Buffer.from(chunk));
    }
    return require("@napi-rs/canvas").loadImage(Buffer.concat(chunks));
}
async function renderCard(config, guild, user) {
    const { createCanvas } = require("@napi-rs/canvas");
    const canvas = createCanvas(1000, 360);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = config.backgroundColor || "#182032";
    ctx.fillRect(0, 0, 1000, 360);
    if (config.backgroundImage) {
        const image = await loadRemoteImage(config.backgroundImage);
        const scale = Math.max(1000 / image.width, 360 / image.height);
        ctx.drawImage(image, (1000 - image.width * scale) / 2, (360 - image.height * scale) / 2, image.width * scale, image.height * scale);
    }
    if (config.avatar) {
        const url = user.dynamicAvatarURL?.("png", 256) || user.avatarURL;
        const avatar = url && await loadRemoteImage(url).catch(() => null);
        if (avatar) {
            const x = (config.avatarX ?? 16) * 10, y = (config.avatarY ?? 50) * 3.6;
            ctx.save();
            if (config.avatarShape !== "square") {
                ctx.beginPath();
                ctx.arc(x, y, 70, 0, 2 * Math.PI);
                ctx.clip();
            }
            ctx.drawImage(avatar, x - 70, y - 70, 140, 140);
            ctx.restore();
        }
    }
    const fontSize = Math.min(80, Math.max(16, Number(config.fontSize) || 44));
    ctx.font = `${fontSize}px sans-serif`;
    ctx.fillStyle = config.textColor || "#ffffff";
    ctx.textBaseline = "middle";
    const lines = format(config.canvasText, guild, user, false).slice(0, 600).split("\n").slice(0, 5);
    const images = new Map();
    for (let index = 0; index < lines.length; index++) {
        const parts = lines[index].split(/(<a?:\w+:\d+>)/g);
        const widths = parts.map(part => /^<a?:\w+:\d+>$/.test(part) ? fontSize : ctx.measureText(part).width);
        let x = (config.textX ?? 50) * 10 - widths.reduce((total, width) => total + width, 0) / 2;
        const y = (config.textY ?? 50) * 3.6 + (index - (lines.length - 1) / 2) * fontSize * 1.25;
        for (let partIndex = 0; partIndex < parts.length; partIndex++) {
            const emoji = parts[partIndex].match(/^<a?:\w+:(\d+)>$/);
            if (emoji) {
                if (!images.has(emoji[1])) images.set(emoji[1], loadRemoteImage(`https://cdn.discordapp.com/emojis/${emoji[1]}.png`).catch(() => null));
                const image = await images.get(emoji[1]);
                if (image) ctx.drawImage(image, x, y - fontSize / 2, fontSize, fontSize);
            } else ctx.fillText(parts[partIndex], x, y);
            x += widths[partIndex];
        }
    }
    return canvas.toBuffer("image/png");
}
async function greet(client, guild, member, kind) {
    const row = db.prepare("SELECT config FROM greetings WHERE guild_id = ?").get(guild.id);
    const settings = row ? JSON.parse(row.config) : {};
    const user = member.user || member;
    if (kind === "welcome") {
        const role = guild.roles.get(user.bot ? settings.botRole : settings.autoRole);
        const bot = guild.members.get(client.user.id);
        if (role && !role.managed && role.id !== guild.id && hasPermissions(bot, ["manageRoles"]) && role.position < highestRolePosition(guild, bot)) {
            await client.addGuildMemberRole(guild.id, member.id, role.id, "Automatic join role").catch(error => logger.warn(`Join role failed for ${guild.id}: ${error.message}`));
        }
    }
    const config = settings[kind];
    if (config?.enabled !== true || !guild.channels.has(config.channelId)) return;
    const content = format(config.message, guild, user).slice(0, 2000);
    const message = { allowedMentions: { users: kind === "welcome" ? [user.id] : [], roles: false, everyone: false } };
    let file;
    if (config.canvas) {
        try { file = await renderCard(config, guild, user); }
        catch (error) { logger.warn(`Greeting canvas failed for ${guild.id}: ${error.message}`); }
    }
    if (!file && !content.trim() && !(config.format === "components" && config.blocks?.length)) return;
    const name = `${kind}.png`;
    const url = `attachment://${name}`;
    if (config.format === "components") {
        const components = [];
        let remaining = 4000;
        if (config.blocks?.length) {
            for (const block of config.blocks.slice(0, 11)) {
                const text = format(block.text, guild, user).slice(0, Math.min(2000, remaining));
                if (block.type === "canvas" && file) components.push({ type: 12, items: [{ media: { url } }] });
                else if (block.type === "separator") components.push({ type: 14, divider: block.divider, spacing: block.spacing === 2 ? 2 : 1 });
                else if (block.type === "image" || block.type === "section") {
                    let media;
                    try { media = imageUrl(block.url); } catch { continue; }
                    if (!media) continue;
                    const description = typeof block.description === "string" ? block.description.slice(0, 1024) : "";
                    const image = { media: { url: media } };
                    if (description.trim()) image.description = description;
                    if (block.type === "image") components.push({ type: 12, items: [image] });
                    else if (text.trim()) {
                        components.push({ type: 9, components: [{ type: 10, content: text }], accessory: { type: 11, ...image } });
                        remaining -= text.length;
                    }
                } else if (block.type === "text" && text.trim()) { components.push({ type: 10, content: text }); remaining -= text.length; }
            }
        } else if (content.trim()) components.push({ type: 10, content });
        if (file && !config.blocks?.some(block => block.type === "canvas")) components.push({ type: 12, items: [{ media: { url } }] });
        if (!components.length || components.every(block => block.type === 14)) return;
        message.flags = 32768;
        message.components = [{ type: 17, ...(config.accentColor === "" ? {} : { accent_color: parseInt(config.accentColor?.slice(1) || "5865f2", 16) }), components }];
    } else if (config.format === "embed") {
        const embed = {};
        if (content.trim()) embed.description = content;
        if (file) embed.image = { url };
        message.embeds = [embed];
    } else message.content = content;
    if (file) return client.createMessage(config.channelId, message, { file, name });
    return client.createMessage(config.channelId, message);
}
module.exports = { saveGreetings, greet, format, renderCard };
