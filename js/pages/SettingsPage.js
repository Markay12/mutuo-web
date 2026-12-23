//
//  SettingsPage.js
//  Mutuo web
//
//  Tab 3: your account card, theme, light/dark and default currency.
//

import { html } from "../lib/ui.js";
import { Icon, Avatar, Section, SegControl, CurrencySelect } from "../components/common.js";
import { useAuth } from "../state/auth.js";
import { useStore } from "../state/store.js";
import { useSettings } from "../state/settings.js";
import { THEMES, APPEARANCES } from "../lib/themes.js";
import { IS_DEMO } from "../lib/config.js";


const APPEARANCE_OPTIONS = APPEARANCES.map( ( id ) => ( { id, label: id.charAt( 0 ).toUpperCase() + id.slice( 1 ) } ) );


export function SettingsPage()
{
    const auth = useAuth();
    const settings = useSettings();
    const account = auth.account;
    const store = useStore();
    const { photo, colorIndex } = store.personOf( store.meId );

    return html`
        <div class="stack">
            <h1 class="page-title">Settings</h1>

            <${ Section } title="Account" icon="person">
                <a class="row" href="#/settings/profile" style=${ { color: "inherit", textDecoration: "none" } }>
                    <${ Avatar } person=${ { name: account.displayName, colorIndex, photo } } size=${ 52 } />
                    <div class="grow">
                        <div class="row-title">${ account.displayName }</div>
                        <div class="muted">@${ account.username }</div>
                        <div class="caption">${ account.email }</div>
                    </div>
                    <span class="muted" style=${ { width: "18px" } }><${ Icon } name="forward" /></span>
                </a>
            <//>

            <${ Section } title="Theme" icon="sliders">
                <div class="theme-grid">
                    ${ Object.keys( THEMES ).map( ( id ) => html`
                        <button key=${ id } type="button" class=${ "swatch " + ( settings.theme === id ? "on" : "" ) }
                                onClick=${ () => settings.setTheme( id ) }>
                            <span class="dot" style=${ { background: `linear-gradient( 135deg, ${ THEMES[ id ].accent }, ${ THEMES[ id ].light.glow } )` } }></span>
                            ${ THEMES[ id ].name }
                        </button>` ) }
                </div>
            <//>

            <${ Section } title="Accent color" icon="sliders">
                <label class="row">
                    <span class="grow">Buttons and highlights</span>
                    <input class="color-well" type="color" value=${ settings.accent || THEMES[ settings.theme ].accent }
                           onInput=${ ( e ) => settings.setAccent( e.target.value.toUpperCase() ) } />
                </label>
                ${ settings.accent
                    ? html`<button class="btn glassy small" type="button" onClick=${ () => settings.setAccent( null ) }>Use the theme's color</button>`
                    : html`<div class="caption">Using the ${ THEMES[ settings.theme ].name } theme's color.</div>` }
            <//>

            <${ Section } title="Appearance" icon="sliders">
                <${ SegControl } options=${ APPEARANCE_OPTIONS } value=${ settings.appearance } onChange=${ settings.setAppearance } />
            <//>

            <${ Section } title="Default currency" icon="swap">
                <div class="row">
                    <span class="grow">New expenses start in</span>
                    <${ CurrencySelect } value=${ settings.currency } onChange=${ settings.setCurrency } />
                </div>
            <//>

            ${ IS_DEMO ? html`
                <${ Section } title="Demo mode" icon="receipt">
                    <div class="caption">You are using sample data. Changes are not saved and disappear when you reload.</div>
                <//>` : null }
        </div>`;
}
