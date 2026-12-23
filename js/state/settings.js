//
//  settings.js
//  Mutuo web
//
//  Theme, light/dark and default currency. Saved in this browser and applied
//  to the page whenever they change (or when the computer switches to dark mode).
//  Use it in any component with:  const settings = useSettings();
//

import { createContext, useContext, useState, useEffect, useMemo, html } from "../lib/ui.js";
import { loadSettings, saveSettings, applyTheme } from "../lib/themes.js";


const SettingsContext = createContext( null );

export function useSettings()
{
    return useContext( SettingsContext );
}


export function SettingsProvider( { children } )
{
    const [ settings, setSettings ] = useState( loadSettings );

    // Restyle the page and remember the choice.
    useEffect( () =>
    {
        applyTheme( settings );
        saveSettings( settings );

        // "System" appearance should follow the computer live.
        const query = window.matchMedia( "(prefers-color-scheme: dark)" );
        const onChange = () => applyTheme( settings );

        query.addEventListener( "change", onChange );

        return () => query.removeEventListener( "change", onChange );
    }, [ settings ] );

    const value = useMemo( () => ( {
        ...settings,
        setTheme: ( theme ) => setSettings( ( old ) => ( { ...old, theme } ) ),
        setAccent: ( accent ) => setSettings( ( old ) => ( { ...old, accent } ) ),    // null = the theme's
        setAppearance: ( appearance ) => setSettings( ( old ) => ( { ...old, appearance } ) ),
        setCurrency: ( currency ) => setSettings( ( old ) => ( { ...old, currency } ) )
    } ), [ settings ] );

    return html`<${ SettingsContext.Provider } value=${ value }>${ children }<//>`;
}
