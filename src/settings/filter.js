"use strict";

module.exports = {
    presets: {
        clear: {
            label: "Clear / Reset",
            apply: async (player) => player.filterManager.resetFilters()
        },
        bassboost: {
            label: "Bass Boost",
            apply: async (player) =>
                player.filterManager.setEQ(
                    player.filterManager.equalizerBands?.length
                        ? player.filterManager.equalizerBands
                        : [
                              { band: 0, gain: 0.25 },
                              { band: 1, gain: 0.25 },
                              { band: 2, gain: 0.2 },
                              { band: 3, gain: 0.15 },
                              { band: 4, gain: 0.1 }
                          ]
                )
        },
        nightcore: {
            label: "Nightcore",
            apply: async (player) => player.filterManager.toggleNightcore()
        },
        vaporwave: {
            label: "Vaporwave",
            apply: async (player) => player.filterManager.toggleVaporwave()
        },
        karaoke: {
            label: "Karaoke",
            apply: async (player) => player.filterManager.toggleKaraoke()
        },
        "8d": {
            label: "8D",
            apply: async (player) => player.filterManager.toggleRotation()
        },
        tremolo: {
            label: "Tremolo",
            apply: async (player) => player.filterManager.toggleTremolo()
        },
        vibrato: {
            label: "Vibrato",
            apply: async (player) => player.filterManager.toggleVibrato()
        },
        lowpass: {
            label: "Low Pass",
            apply: async (player) => player.filterManager.toggleLowPass()
        }
    },

        order: [
        "clear",
        "bassboost",
        "nightcore",
        "vaporwave",
        "karaoke",
        "8d",
        "tremolo",
        "vibrato",
        "lowpass"
    ]
};
