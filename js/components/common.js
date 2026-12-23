//
//  common.js
//  Mutuo web
//
//  Small reusable pieces used by many screens:
//    Icon, Logo, Avatar, Section, EmptyState, BalanceLabel, Modal, SegControl, CurrencySelect
//

import { html, useEffect } from "../lib/ui.js";
import { formatMoney, CURRENCY_CODES } from "../lib/money.js";
import { PASSWORD_HINT } from "../lib/passwords.js";


// MARK: - Icons

/// Simple line icons (Feather icon paths, MIT license). Add more here as needed.
const ICON_PATHS =
{
    users:     "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M23 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75",
    grid:      "M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z",
    sliders:   "M4 21v-7 M4 10V3 M12 21v-9 M12 8V3 M20 21v-5 M20 12V3 M1 14h6 M9 8h6 M17 16h6",
    plus:      "M12 5v14 M5 12h14",
    back:      "M15 18l-6-6 6-6",
    forward:   "M9 18l6-6-6-6",
    search:    "M21 21l-4.35-4.35 M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16",
    userPlus:  "M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M8.5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M20 8v6 M23 11h-6",
    close:     "M18 6L6 18 M6 6l12 12",
    check:     "M20 6L9 17l-5-5",
    more:      "M12 12h.01 M19 12h.01 M5 12h.01",
    arrow:     "M5 12h14 M12 5l7 7-7 7",
    receipt:   "M4 2v20l3-2 3 2 3-2 3 2 3-2V2l-3 2-3-2-3 2-3-2-3 2z M8 8h8 M8 12h8",
    pin:       "M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6",
    swap:      "M17 1l4 4-4 4 M3 11V9a4 4 0 0 1 4-4h14 M7 23l-4-4 4-4 M21 13v2a4 4 0 0 1-4 4H3",
    person:    "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
    trash:     "M3 6h18 M8 6V4h8v2 M19 6l-1 14H6L5 6"
};

export function Icon( { name } )
{
    return html`
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
             stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d=${ ICON_PATHS[ name ] || "" } />
        </svg>`;
}


// MARK: - Logo

/// The Mutuo mark: two friends whose linked arms make an M. Drawn in the current
/// text color. Same geometry as icons/favicon.svg, cropped to the mark.
export function Logo()
{
    return html`
        <svg viewBox="10.75 10.75 42.5 42.5" fill="currentColor" aria-hidden="true">
            <circle cx="18" cy="16.5" r="5.75" />
            <circle cx="46" cy="16.5" r="5.75" />
            <path d="M18 49.5 V30 L32 42 L46 30 V49.5" fill="none" stroke="currentColor" stroke-width="7.5"
                  stroke-linecap="round" stroke-linejoin="round" />
        </svg>`;
}


// MARK: - Avatar

const AVATAR_COLORS = [ "#0A84FF", "#AF52DE", "#FF2D55", "#FF9500", "#00C7BE", "#34C759", "#5856D6", "#FF3B30" ];

export { AVATAR_COLORS };

/// Looks up a color. The number can come from somebody else's device, so any value must be safe.
export function avatarColor( index )
{
    const count = AVATAR_COLORS.length;

    return AVATAR_COLORS[ ( ( ( index || 0 ) % count ) + count ) % count ];
}

/// Background for a group's emoji: its own color, or a tint of the accent.
export function groupTint( group )
{
    return Number.isInteger( group.colorIndex ) ? { background: avatarColor( group.colorIndex ) + "66" } : {};
}

/// Up to two letters from a name.
export function initials( name )
{
    const letters = name.split( " " ).filter( Boolean ).slice( 0, 2 ).map( ( word ) => word[ 0 ] ).join( "" );

    return letters === "" ? "?" : letters.toUpperCase();
}

/// A person's photo, or a colored circle with their initials.
export function Avatar( { person, size = 44 } )
{
    const color = avatarColor( person.colorIndex );
    const style =
    {
        width: size + "px",
        height: size + "px",
        fontSize: Math.round( size * 0.38 ) + "px",
        background: `linear-gradient( 135deg, ${ color }, ${ color }99 )`
    };

    if ( person.photo )
    {
        return html`<div class="avatar" style=${ style }><img src=${ person.photo } alt="" /></div>`;
    }

    return html`<div class="avatar" style=${ style }>${ initials( person.name ) }</div>`;
}


// MARK: - Layout pieces

/// A titled glass card used to group content.
export function Section( { title, icon, children } )
{
    return html`
        <section class="glass card">
            <h3 class="section-title">
                ${ icon ? html`<${ Icon } name=${ icon } />` : null }
                <span>${ title }</span>
            </h3>
            <div class="stack">${ children }</div>
        </section>`;
}

export function EmptyState( { icon, title, message } )
{
    return html`
        <div class="glass empty">
            <${ Icon } name=${ icon } />
            <h3>${ title }</h3>
            <div class="muted">${ message }</div>
        </div>`;
}


// MARK: - Balances

/// Shows balances (one line per currency). Positive green, negative red.
export function BalanceLabel( { balances, positiveText = "owes you", negativeText = "you owe", align = "right" } )
{
    const entries = Object.keys( balances || {} )
        .filter( ( code ) => balances[ code ] !== 0 )
        .sort();

    if ( entries.length === 0 )
    {
        return html`<div class="amount caption" style=${ { textAlign: align } }>settled up</div>`;
    }

    return html`
        <div class="amount" style=${ { textAlign: align } }>
            ${ entries.map( ( code ) => html`
                <div key=${ code }>
                    <div class="label">${ balances[ code ] > 0 ? positiveText : negativeText }</div>
                    <div class=${ "value " + ( balances[ code ] > 0 ? "pos" : "neg" ) }>
                        ${ formatMoney( Math.abs( balances[ code ] ), code ) }
                    </div>
                </div>` ) }
        </div>`;
}


// MARK: - Controls

/// Segmented picker. options: [ { id, label } ]
export function SegControl( { options, value, onChange } )
{
    return html`
        <div class="seg">
            ${ options.map( ( option ) => html`
                <button key=${ option.id } type="button"
                        class=${ option.id === value ? "on" : "" }
                        onClick=${ () => onChange( option.id ) }>
                    ${ option.label }
                </button>` ) }
        </div>`;
}

/// A row of avatar colors to choose from.
export function ColorDots( { value, onChange, disabled } )
{
    return html`
        <div class="color-row">
            ${ AVATAR_COLORS.map( ( color, index ) => html`
                <button key=${ color } type="button" class=${ "color-dot " + ( value === index ? "on" : "" ) }
                        style=${ { background: color } } disabled=${ disabled }
                        aria-label=${ "Color " + ( index + 1 ) } aria-pressed=${ value === index }
                        onClick=${ () => onChange( index ) }></button>` ) }
        </div>`;
}

/// The line under a new-password field: the rule, then what is still wrong.
export function PasswordHint( { password, problem } )
{
    if ( password === "" )
    {
        return html`<div class="caption">${ PASSWORD_HINT }</div>`;
    }

    return html`<div class=${ "caption " + ( problem ? "neg" : "pos" ) }>${ problem || "Good password." }</div>`;
}

export function CurrencySelect( { value, onChange } )
{
    return html`
        <select class="field" style=${ { width: "auto" } } value=${ value }
                onChange=${ ( event ) => onChange( event.target.value ) }>
            ${ CURRENCY_CODES.map( ( code ) => html`<option key=${ code } value=${ code }>${ code }</option>` ) }
        </select>`;
}


// MARK: - Modal sheet

/// A sheet that slides up over the page. Closes on Escape or a tap outside.
export function Modal( { title, onClose, confirmLabel, onConfirm, confirmDisabled, children } )
{
    useEffect( () =>
    {
        function onKey( event )
        {
            if ( event.key === "Escape" )
            {
                onClose();
            }
        }

        window.addEventListener( "keydown", onKey );

        return () => window.removeEventListener( "keydown", onKey );
    }, [ onClose ] );

    return html`
        <div class="backdrop" onMouseDown=${ ( event ) => { if ( event.target === event.currentTarget ) { onClose(); } } }>
            <div class="sheet" role="dialog" aria-label=${ title }>
                <div class="sheet-head">
                    <button class="btn glassy small" type="button" onClick=${ onClose }>Cancel</button>
                    <div class="title">${ title }</div>
                    ${ confirmLabel
                        ? html`<button class="btn accent small" type="button" disabled=${ confirmDisabled } onClick=${ onConfirm }>${ confirmLabel }</button>`
                        : html`<span style=${ { width: "70px" } }></span>` }
                </div>
                <div class="stack">${ children }</div>
            </div>
        </div>`;
}
