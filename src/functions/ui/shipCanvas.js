"use strict";

const path = require("node:path");
const { createCanvas, loadImage } = require("@napi-rs/canvas");

const WIDTH = 1400;
const HEIGHT = 720;

async function loadAvatar(url) { return url ? loadImage(url).catch(() => null) : null; }
function cover(ctx, image) { const scale = Math.max(WIDTH / image.width, HEIGHT / image.height); const w = image.width * scale; const h = image.height * scale; ctx.drawImage(image, (WIDTH - w) / 2, (HEIGHT - h) / 2, w, h); }
function fitText(ctx, text, maxWidth, size, weight = 700) { do { ctx.font = `${weight} ${size}px sans-serif`; size -= 2; } while (size > 17 && ctx.measureText(text).width > maxWidth); }
function pill(ctx, x, y, w, h, fill, stroke) { ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); } }

function drawAvatar(ctx, image, x, y, radius, accent) {
    ctx.save();
    ctx.shadowColor = accent;
    ctx.shadowBlur = 34;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(x, y, radius + 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#291424";
    ctx.beginPath();
    ctx.arc(x, y, radius + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.clip();
    if (image) {
        const side = Math.min(image.width, image.height);
        ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, x - radius, y - radius, radius * 2, radius * 2);
    } else {
        const fallback = ctx.createLinearGradient(x - radius, y - radius, x + radius, y + radius);
        fallback.addColorStop(0, "#7b315f"); fallback.addColorStop(1, "#32152d");
        ctx.fillStyle = fallback; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    ctx.restore();
}

function drawHeart(ctx, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(0, size * .34);
    ctx.bezierCurveTo(-size * .62, -size * .08, -size * .48, -size * .62, 0, -size * .34);
    ctx.bezierCurveTo(size * .48, -size * .62, size * .62, -size * .08, 0, size * .34);
    const gradient = ctx.createLinearGradient(-size / 2, -size / 2, size / 2, size / 2);
    gradient.addColorStop(0, "#ff8ec8"); gradient.addColorStop(1, "#ff4f91");
    ctx.fillStyle = gradient;
    ctx.shadowColor = "#ff5ca0";
    ctx.shadowBlur = 28;
    ctx.fill();
    ctx.restore();
}

async function shipCard(first, second, score) {
    const canvas = createCanvas(WIDTH, HEIGHT);
    const ctx = canvas.getContext("2d");
    const [leftAvatar, rightAvatar, art] = await Promise.all([loadAvatar(first.avatar), loadAvatar(second.avatar), loadImage(path.join(__dirname, "../../../assets/social/ship-bg.png")).catch(() => null)]);

    const base = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    base.addColorStop(0, "#210d20"); base.addColorStop(.5, "#491631"); base.addColorStop(1, "#1d1027");
    ctx.fillStyle = base; ctx.fillRect(0, 0, WIDTH, HEIGHT);
    if (art) { ctx.save(); ctx.globalAlpha = .32; cover(ctx, art); ctx.restore(); }
    const veil = ctx.createLinearGradient(0, 0, WIDTH, 0);
    veil.addColorStop(0, "rgba(20,7,20,.78)"); veil.addColorStop(.5, "rgba(41,8,30,.30)"); veil.addColorStop(1, "rgba(20,7,28,.78)");
    ctx.fillStyle = veil; ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.strokeStyle = "rgba(255,255,255,.11)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(54, 48, 1292, 624, 34); ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#ff9cca"; ctx.font = "700 17px sans-serif"; ctx.fillText("DELTA COMPATIBILITY LAB  /  MATCH 01", 700, 98);
    ctx.fillStyle = "#fff7fb"; ctx.font = "800 54px sans-serif"; ctx.fillText("DUO ANALYSIS", 700, 160);

    ctx.strokeStyle = "rgba(255,139,194,.28)"; ctx.lineWidth = 3; ctx.setLineDash([10, 14]);
    ctx.beginPath(); ctx.moveTo(446, 342); ctx.lineTo(954, 342); ctx.stroke(); ctx.setLineDash([]);
    for (let x = 500; x <= 900; x += 80) { ctx.fillStyle = "rgba(255,158,205,.45)"; ctx.beginPath(); ctx.arc(x, 342, 4, 0, Math.PI * 2); ctx.fill(); }

    drawAvatar(ctx, leftAvatar, 320, 342, 152, "rgba(255,117,182,.62)");
    drawAvatar(ctx, rightAvatar, 1080, 342, 152, "rgba(179,116,255,.62)");
    drawHeart(ctx, 700, 322, 88);

    pill(ctx, 600, 390, 200, 112, "rgba(19,6,18,.75)", "rgba(255,157,205,.34)");
    ctx.fillStyle = "#ffffff"; ctx.font = "800 70px sans-serif"; ctx.fillText(`${score}%`, 700, 468);

    const people = [[first.name || "User one", 320, "#ff9ccb"], [second.name || "User two", 1080, "#cfadff"]];
    for (const [name, x, accent] of people) {
        ctx.fillStyle = accent; ctx.font = "700 14px sans-serif"; ctx.fillText(x < 700 ? "PROFILE A" : "PROFILE B", x, 554);
        ctx.fillStyle = "#fff8fc"; fitText(ctx, name, 320, 30); ctx.fillText(name, x, 593);
    }
    pill(ctx, 510, 620, 380, 32, "rgba(255,255,255,.07)");
    const meter = ctx.createLinearGradient(510, 0, 890, 0); meter.addColorStop(0, "#ff70ad"); meter.addColorStop(1, "#b782ff");
    pill(ctx, 510, 620, Math.max(32, 380 * score / 100), 32, meter);
    ctx.fillStyle = "rgba(255,255,255,.68)"; ctx.font = "700 12px sans-serif"; ctx.fillText("SYNC RATE", 700, 642);
    ctx.textAlign = "left";

    return { content: { flags: 32768, components: [{ type: 17, components: [{ type: 12, items: [{ media: { url: "attachment://ship-card.png" } }] }] }] }, file: { file: canvas.toBuffer("image/png"), name: "ship-card.png" } };
}

module.exports = { shipCard };
