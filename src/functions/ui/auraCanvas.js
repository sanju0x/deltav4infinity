"use strict";

const path = require("node:path");
const { createCanvas, loadImage } = require("@napi-rs/canvas");

const WIDTH = 1400;
const HEIGHT = 720;

function cover(ctx, image) {
    const scale = Math.max(WIDTH / image.width, HEIGHT / image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    ctx.drawImage(image, (WIDTH - width) / 2, (HEIGHT - height) / 2, width, height);
}

function roundedRect(ctx, x, y, width, height, radius, fill, stroke) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
}

function fitText(ctx, text, maxWidth, startSize, weight = 600) {
    let size = startSize;
    do { ctx.font = `${weight} ${size}px sans-serif`; size -= 2; } while (size > 18 && ctx.measureText(text).width > maxWidth);
}

function drawGrid(ctx) {
    ctx.save();
    ctx.strokeStyle = "rgba(125, 239, 255, .055)";
    ctx.lineWidth = 1;
    for (let x = 40; x < WIDTH; x += 56) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, HEIGHT); ctx.stroke(); }
    for (let y = 24; y < HEIGHT; y += 56) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WIDTH, y); ctx.stroke(); }
    ctx.restore();
}

async function auraCanvas(target, score, line) {
    const canvas = createCanvas(WIDTH, HEIGHT);
    const ctx = canvas.getContext("2d");
    const art = await loadImage(path.join(__dirname, "../../../assets/social/aura-bg.png")).catch(() => null);

    const base = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    base.addColorStop(0, "#03141e");
    base.addColorStop(0.55, "#082a39");
    base.addColorStop(1, "#071824");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    if (art) { ctx.save(); ctx.globalAlpha = 0.34; cover(ctx, art); ctx.restore(); }
    ctx.fillStyle = "rgba(1, 12, 20, .68)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    drawGrid(ctx);

    const glow = ctx.createRadialGradient(1065, 356, 35, 1065, 356, 360);
    glow.addColorStop(0, "rgba(91, 234, 255, .26)");
    glow.addColorStop(0.45, "rgba(44, 187, 219, .09)");
    glow.addColorStop(1, "rgba(44, 187, 219, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(680, 0, 720, HEIGHT);

    ctx.lineWidth = 1.5;
    roundedRect(ctx, 54, 48, 1292, 624, 34, "rgba(4, 22, 32, .72)", "rgba(142, 241, 255, .22)");
    ctx.fillStyle = "#69eaff";
    ctx.fillRect(54, 48, 8, 624);

    ctx.fillStyle = "#77eaff";
    ctx.font = "700 18px sans-serif";
    ctx.letterSpacing = "4px";
    ctx.fillText("DELTA SOCIAL LAB  /  ENERGY PROFILE", 108, 112);
    ctx.letterSpacing = "0px";
    ctx.fillStyle = "#f3fdff";
    ctx.font = "800 76px sans-serif";
    ctx.fillText("AURA", 104, 210);
    const auraWidth = ctx.measureText("AURA").width;
    ctx.fillStyle = "rgba(229, 250, 255, .55)";
    ctx.font = "300 76px sans-serif";
    ctx.fillText("SCAN", 104 + auraWidth + 22, 210);

    roundedRect(ctx, 108, 250, 490, 76, 18, "rgba(104, 234, 255, .08)", "rgba(104, 234, 255, .16)");
    ctx.fillStyle = "#93aeb6";
    ctx.font = "700 15px sans-serif";
    ctx.fillText("SUBJECT", 136, 280);
    ctx.fillStyle = "#ecfbff";
    fitText(ctx, target, 430, 28, 600);
    ctx.fillText(target, 136, 311);

    ctx.fillStyle = "#7f9aa3";
    ctx.font = "700 15px sans-serif";
    ctx.fillText("SIGNATURE CLASS", 108, 405);
    ctx.fillStyle = "#ffffff";
    fitText(ctx, line, 500, 42, 650);
    ctx.fillText(line, 108, 454);
    ctx.fillStyle = "#94adb5";
    ctx.font = "24px sans-serif";
    ctx.fillText("Live resonance analysis", 108, 497);

    const cx = 1057;
    const cy = 355;
    for (const [radius, alpha] of [[252, .08], [218, .13], [184, .18]]) {
        ctx.strokeStyle = `rgba(106, 235, 255, ${alpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();
    }
    ctx.strokeStyle = "rgba(255,255,255,.12)";
    ctx.lineWidth = 24;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, cy, 150, -Math.PI * 0.75, Math.PI * 0.75);
    ctx.stroke();
    ctx.strokeStyle = "#69eaff";
    ctx.shadowColor = "#69eaff";
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.arc(cx, cy, 150, -Math.PI * 0.75, -Math.PI * 0.75 + Math.PI * 1.5 * score / 100);
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 126px sans-serif";
    ctx.fillText(String(score), cx, cy + 38);
    ctx.fillStyle = "#78eaff";
    ctx.font = "700 17px sans-serif";
    ctx.fillText("RESONANCE", cx, cy + 86);
    ctx.fillStyle = "rgba(227, 250, 255, .48)";
    ctx.font = "18px sans-serif";
    ctx.fillText("100 MAX", cx, cy + 116);
    ctx.textAlign = "left";

    roundedRect(ctx, 108, 576, 490, 40, 20, "rgba(255,255,255,.055)");
    const bar = ctx.createLinearGradient(108, 0, 598, 0);
    bar.addColorStop(0, "#397d90");
    bar.addColorStop(1, "#70efff");
    roundedRect(ctx, 108, 576, Math.max(40, 490 * score / 100), 40, 20, bar);
    ctx.fillStyle = "rgba(255,255,255,.72)";
    ctx.font = "700 14px sans-serif";
    ctx.fillText("ENERGY CALIBRATION", 122, 602);

    return { content: { flags: 32768, components: [{ type: 17, components: [{ type: 12, items: [{ media: { url: "attachment://aura-card.png" } }] }] }] }, file: { file: canvas.toBuffer("image/png"), name: "aura-card.png" } };
}

module.exports = { auraCanvas };
