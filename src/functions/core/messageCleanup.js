"use strict";

function scheduleMessageDeletion(message, delayMs = 3000) {
    const timer = setTimeout(async () => {
        try {
            await message?.delete?.();
        } catch {
            // The reply may already have been removed or become inaccessible.
        }
    }, delayMs);
    timer.unref?.();
    return timer;
}

module.exports = { scheduleMessageDeletion };
