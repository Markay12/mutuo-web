//
//  themes.js
//  Mutuo web
//
//  The same six themes as the iPhone app, plus System / Light / Dark.
//  Themes work by setting CSS variables on the page (see css/styles.css).
//  To add a theme: add an entry below, nothing else is needed.
//

import { readableAccent, textOnAccent } from "./accent.js";


export const THEMES =
{
    ocean:
    {
        name: "Ocean",    accent: "#0A84FF",
        light: { top: "#E6F2FF", bottom: "#CFE4FF", glow: "#5AC8FA" },
        dark:  { top: "#06121F", bottom: "#0B2540", glow: "#0A84FF" }
    },
    sunset:
    {
        name: "Sunset",   accent: "#FF6B3D",
        light: { top: "#FFF0E6", bottom: "#FFD9C7", glow: "#FF9F0A" },
        dark:  { top: "#1F0C08", bottom: "#3A1410", glow: "#FF453A" }
    },
    forest:
    {
        name: "Forest",   accent: "#30B565",
        light: { top: "#E9F7EE", bottom: "#CDEBD8", glow: "#34C759" },
        dark:  { top: "#07160D", bottom: "#0E2A1A", glow: "#30D158" }
    },
    grape:
    {
        name: "Grape",    accent: "#8E5BFF",
        light: { top: "#F1EBFF", bottom: "#DCCFFF", glow: "#BF5AF2" },
        dark:  { top: "#120A24", bottom: "#24123F", glow: "#8E5BFF" }
    },
    rose:
    {
        name: "Rose",     accent: "#FF4D7D",
        light: { top: "#FFEAF0", bottom: "#FFD0DD", glow: "#FF6482" },
        dark:  { top: "#20080F", bottom: "#3D1020", glow: "#FF375F" }
    },
    graphite:
    {
        name: "Graphite", accent: "#5E6C84",
        light: { top: "#F2F2F7", bottom: "#DADADF", glow: "#8E8E93" },
        dark:  { top: "#0B0B0D", bottom: "#1C1C20", glow: "#636366" }
    }
};

export const APPEARANCES = [ "system", "light", "dark" ];

const STORAGE_KEY = "mutuo.settings";

/// The key used before the app was renamed, so saved preferences carry over.
const OLD_STORAGE_KEY = "fairshare.settings";


/// Default preferences.
function defaults()
{
    return { theme: "ocean", accent: null, appearance: "system", currency: "USD" };
}

/// Reads saved preferences from this browser.
export function loadSettings()
{
    try
    {
        const saved = JSON.parse( localStorage.getItem( STORAGE_KEY ) || localStorage.getItem( OLD_STORAGE_KEY ) || "{}" );

        return { ...defaults(), ...saved };
    }
    catch ( error )
    {
        return defaults();
    }
}

export function saveSettings( settings )
{
    localStorage.setItem( STORAGE_KEY, JSON.stringify( settings ) );
}

/// Decides whether the page is currently dark.
export function isDark( appearance )
{
    if ( appearance === "dark" )
    {
        return true;
    }

    if ( appearance === "light" )
    {
        return false;
    }

    return window.matchMedia( "(prefers-color-scheme: dark)" ).matches;
}

/// Pushes the chosen theme into CSS variables so the whole page restyles.
export function applyTheme( settings )
{
    const theme = THEMES[ settings.theme ] || THEMES.ocean;
    const dark = isDark( settings.appearance );
    const palette = dark ? theme.dark : theme.light;
    const root = document.documentElement;

    // Your own accent (adjusted so it stays readable) or the theme's
    const accent = settings.accent ? readableAccent( settings.accent, dark ) : theme.accent;

    root.style.setProperty( "--accent", accent );
    root.style.setProperty( "--on-accent", settings.accent ? textOnAccent( accent ) : "#FFFFFF" );
    root.style.setProperty( "--bg-top", palette.top );
    root.style.setProperty( "--bg-bottom", palette.bottom );
    root.style.setProperty( "--glow", palette.glow );
    root.dataset.scheme = dark ? "dark" : "light";
}
