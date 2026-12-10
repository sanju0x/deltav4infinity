"use strict";

const path = require("node:path");
const { createCanvas, loadImage, GlobalFonts } = require("@napi-rs/canvas");
const { hasNoPrefixUser } = require("../../database/helpers/noPrefixUsers");

const FONT_FAMILY = "Delta UI";
try { GlobalFonts.registerFromPath(path.join(__dirname, "../../../assets/fonts/SegoeUI.ttf"), FONT_FAMILY); } catch {}

function avatarUrl(user, size = 1024) {
    return user?.dynamicAvatarURL?.("png", size) || user?.avatarURL || `https://cdn.discordapp.com/embed/avatars/${Number(user?.discriminator || 0) % 5}.png`;
}

function bannerUrl(user, size = 1024) {
    return user?.dynamicBannerURL?.("png", size) || (user?.banner ? `https://cdn.discordapp.com/banners/${user.id}/${user.banner}.png?size=${size}` : null);
}

async function loadRemoteImage(url) {
    if (!url) return null;
    try {
        const response = await fetch(url);
        return response.ok ? loadImage(Buffer.from(await response.arrayBuffer())) : null;
    } catch { return null; }
}

function cover(ctx, image, x, y, width, height) {
    const scale = Math.max(width / image.width, height / image.height);
    const drawWidth = image.width * scale;
    const drawHeight = image.height * scale;
    ctx.drawImage(image, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight);
}

function roundedRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
}

function dateText(value) {
    if (!value) return "Unknown";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "Unknown" : date.toLocaleDateString("en-US");
}

function fittedText(ctx, text, maxWidth, size, weight = 700) {
    let value = String(text || "Unknown User");
    ctx.font = `${weight} ${size}px "${FONT_FAMILY}"`;
    if (ctx.measureText(value).width <= maxWidth) return value;
    while (value.length > 1 && ctx.measureText(`${value}...`).width > maxWidth) value = value.slice(0, -1);
    return `${value}...`;
}

function drawShield(ctx, x, y, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - 18); ctx.lineTo(x + 19, y - 10); ctx.lineTo(x + 15, y + 13); ctx.lineTo(x, y + 23); ctx.lineTo(x - 15, y + 13); ctx.lineTo(x - 19, y - 10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#082219"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x - 7, y + 1); ctx.lineTo(x - 1, y + 7); ctx.lineTo(x + 9, y - 6); ctx.stroke();
    ctx.restore();
}

function drawAccountIcon(ctx, x, y) {
    ctx.save();
    ctx.strokeStyle = "#dce6ff"; ctx.fillStyle = "#dce6ff"; ctx.lineWidth = 7; ctx.lineCap = "round";
    roundedRect(ctx, x - 24, y - 12, 48, 31, 12); ctx.stroke();
    ctx.beginPath(); ctx.arc(x - 9, y + 4, 3.5, 0, Math.PI * 2); ctx.arc(x + 9, y + 4, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 16, y - 12); ctx.lineTo(x - 24, y - 23); ctx.moveTo(x + 16, y - 12); ctx.lineTo(x + 24, y - 23); ctx.stroke();
    ctx.restore();
}

function drawMemberIcon(ctx, x, y) {
    ctx.save(); ctx.fillStyle = "#dce6ff";
    ctx.beginPath(); ctx.arc(x - 9, y - 13, 11, 0, Math.PI * 2); ctx.arc(x + 15, y - 8, 8, 0, Math.PI * 2); ctx.fill();
    roundedRect(ctx, x - 29, y + 3, 41, 21, 12); ctx.fill();
    roundedRect(ctx, x + 7, y + 5, 25, 18, 10); ctx.fill();
    ctx.restore();
}

function drawDetailCard(ctx, { x, y, width, label, value, icon }) {
    ctx.save();
    const fill = ctx.createLinearGradient(x, y, x + width, y + 122);
    fill.addColorStop(0, "rgba(19, 27, 43, 0.96)"); fill.addColorStop(1, "rgba(11, 20, 30, 0.86)");
    ctx.fillStyle = fill; roundedRect(ctx, x, y, width, 122, 22); ctx.fill();
    ctx.strokeStyle = "rgba(128, 149, 187, 0.18)"; ctx.lineWidth = 2; roundedRect(ctx, x, y, width, 122, 22); ctx.stroke();
    ctx.fillStyle = "#47efad"; roundedRect(ctx, x, y + 11, 8, 100, 4); ctx.fill();
    const orb = ctx.createRadialGradient(x + 72, y + 61, 3, x + 72, y + 61, 48);
    orb.addColorStop(0, "#263253"); orb.addColorStop(1, "#151a2d");
    ctx.fillStyle = orb; ctx.beginPath(); ctx.arc(x + 72, y + 61, 47, 0, Math.PI * 2); ctx.fill();
    if (icon === "account") drawAccountIcon(ctx, x + 72, y + 61); else drawMemberIcon(ctx, x + 72, y + 61);
    ctx.fillStyle = "#aeb8d3"; ctx.font = `400 25px "${FONT_FAMILY}"`; ctx.fillText(label, x + 145, y + 54);
    ctx.fillStyle = "#f7f8ff"; ctx.font = `700 31px "${FONT_FAMILY}"`; ctx.fillText(value, x + 145, y + 100);
    ctx.restore();
}

async function userInfoPayload(member) {
    const user = member.user || member;
    const noPrefix = hasNoPrefixUser(user.id);
    const width = 1600, height = 660;
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext("2d");
    const [avatar, banner, logo] = await Promise.all([
        loadRemoteImage(avatarUrl(user, 512)),
        loadRemoteImage(bannerUrl(user, 2048)),
        loadImage(path.join(__dirname, "../../../assets/icon.svg")).catch(() => null)
    ]);

    const backdrop = ctx.createLinearGradient(0, 0, width, height);
    backdrop.addColorStop(0, "#13072a"); backdrop.addColorStop(0.52, "#080a19"); backdrop.addColorStop(1, "#120725");
    ctx.fillStyle = backdrop; ctx.fillRect(0, 0, width, height);
    if (banner) { ctx.save(); ctx.globalAlpha = 0.19; cover(ctx, banner, 0, 0, width, height); ctx.restore(); }

    for (const [x, y, radius, color] of [[115, 110, 270, "rgba(43, 255, 182, 0.15)"], [1495, 595, 270, "rgba(115, 39, 255, 0.20)"], [1470, 70, 220, "rgba(66, 27, 175, 0.15)"]]) {
        const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
        glow.addColorStop(0, color); glow.addColorStop(1, "rgba(0, 0, 0, 0)"); ctx.fillStyle = glow; ctx.fillRect(0, 0, width, height);
    }
    ctx.save(); ctx.strokeStyle = "rgba(104, 43, 201, 0.30)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(-60, 40, 260, 0.1, 1.25); ctx.stroke(); ctx.beginPath(); ctx.arc(1640, 620, 220, 3.3, 4.9); ctx.stroke(); ctx.restore();

    const panelX = 68, panelY = 90, panelW = 1464, panelH = 480;
    ctx.save(); ctx.shadowColor = "rgba(0, 0, 0, 0.52)"; ctx.shadowBlur = 36; ctx.shadowOffsetY = 18;
    ctx.fillStyle = "rgba(7, 11, 22, 0.86)"; roundedRect(ctx, panelX, panelY, panelW, panelH, 38); ctx.fill(); ctx.restore();
    const panelFill = ctx.createLinearGradient(panelX, panelY, panelX + panelW, panelY + panelH);
    panelFill.addColorStop(0, "rgba(11, 19, 31, 0.91)"); panelFill.addColorStop(0.62, "rgba(8, 11, 24, 0.88)"); panelFill.addColorStop(1, "rgba(17, 12, 39, 0.91)");
    ctx.fillStyle = panelFill; roundedRect(ctx, panelX, panelY, panelW, panelH, 38); ctx.fill();
    const border = ctx.createLinearGradient(panelX, panelY, panelX + panelW, panelY + panelH);
    border.addColorStop(0, "#83ffd1"); border.addColorStop(0.28, "#263d54"); border.addColorStop(0.72, "#32204f"); border.addColorStop(1, "#68ffd0");
    ctx.strokeStyle = border; ctx.lineWidth = 5; roundedRect(ctx, panelX, panelY, panelW, panelH, 38); ctx.stroke();

    const avatarX = 270, avatarY = 330, avatarRadius = 154;
    ctx.save(); ctx.shadowColor = "rgba(36, 255, 168, 0.44)"; ctx.shadowBlur = 34; ctx.strokeStyle = "#45f1ac"; ctx.lineWidth = 13; ctx.beginPath(); ctx.arc(avatarX, avatarY, avatarRadius + 8, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    ctx.fillStyle = "#070a12"; ctx.beginPath(); ctx.arc(avatarX, avatarY, avatarRadius, 0, Math.PI * 2); ctx.fill();
    if (avatar) { ctx.save(); ctx.beginPath(); ctx.arc(avatarX, avatarY, avatarRadius, 0, Math.PI * 2); ctx.clip(); cover(ctx, avatar, avatarX - avatarRadius, avatarY - avatarRadius, avatarRadius * 2, avatarRadius * 2); ctx.restore(); }
    ctx.strokeStyle = "#b7ff88"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(avatarX, avatarY, avatarRadius, 0, Math.PI * 2); ctx.stroke();

    if (logo) { ctx.save(); ctx.globalAlpha = 0.88; ctx.drawImage(logo, 1400, 135, 70, 70); ctx.restore(); }
    const displayName = fittedText(ctx, user.globalName || user.username, 690, 67);
    ctx.fillStyle = "#f6f7ff"; ctx.font = `700 67px "${FONT_FAMILY}"`; ctx.fillText(displayName, 510, 215);
    ctx.fillStyle = "#aeb8d3"; ctx.font = `400 31px "${FONT_FAMILY}"`; ctx.fillText(`@${user.username || "unknown"}  •  ID ${user.id}`, 510, 275);

    const detailsY = noPrefix ? 390 : 350;
    if (noPrefix) {
        ctx.save(); ctx.shadowColor = "rgba(46, 247, 164, 0.25)"; ctx.shadowBlur = 18;
        ctx.strokeStyle = "#2bd99a"; ctx.lineWidth = 3; roundedRect(ctx, 510, 300, 610, 66, 20); ctx.stroke(); ctx.restore();
        drawShield(ctx, 555, 333, "#57f2b2");
        ctx.fillStyle = "#57f2b2"; ctx.font = `700 29px "${FONT_FAMILY}"`; ctx.fillText("NO-PREFIX ACCESS ENABLED", 592, 344);
    }
    drawDetailCard(ctx, { x: 510, y: detailsY, width: 500, label: "Discord account", value: dateText(user.createdAt), icon: "account" });
    drawDetailCard(ctx, { x: 1030, y: detailsY, width: 430, label: "Server member since", value: dateText(member.joinedAt), icon: "member" });

    return {
        content: { flags: 32768, components: [{ type: 17, components: [{ type: 12, items: [{ media: { url: "attachment://userinfo.png" } }] }] }] },
        file: { file: canvas.toBuffer("image/png"), name: "userinfo.png" }
    };
}

function panel(title, content, mediaUrl) {
    const components = [{ type: 10, content: `## ${title}` }];
    if (mediaUrl) components.push({ type: 12, items: [{ media: { url: mediaUrl } }] });
    components.push({ type: 14, divider: true, spacing: 1 }, { type: 10, content: `-# ${content}` });
    return { flags: 32768, components: [{ type: 17, components }] };
}

module.exports = { avatarUrl, bannerUrl, userInfoPayload, panel };
