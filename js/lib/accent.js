//
//  accent.js
//  Mutuo web
//
//  Keeps a custom accent color usable. Any color can be picked, so a very pale or
//  very dark one is nudged until it stands out from the background, and text on
//  top of it switches between white and black.
//  Colors are "#RRGGBB". Keep in step with Mutuo/Theme/AccentRules.swift.
//

/// The least contrast allowed (1 = invisible, 21 = black on white).
/// About what the built-in themes have.
const MIN_CONTRAST = 2.6;

const WHITE = "#FFFFFF";
const BLACK = "#14161A";
const DARK_BACKGROUND = "#14202E";


/// The picked color, darkened (light mode) or lightened (dark mode) only as far as needed.
export function readableAccent( picked, dark )
{
    const background = dark ? DARK_BACKGROUND : WHITE;
    const target = dark ? WHITE : BLACK;

    for ( let step = 0; step <= 20; step++ )
    {
        const color = mix( picked, target, step / 20 );

        if ( contrast( color, background ) >= MIN_CONTRAST )
        {
            return color;
        }
    }

    return target;
}

/// Text color for a button filled with the accent.
export function textOnAccent( accent )
{
    return contrast( WHITE, accent ) >= MIN_CONTRAST ? WHITE : BLACK;
}


// MARK: - Color math

function channels( color )
{
    return [ 1, 3, 5 ].map( ( start ) => parseInt( color.slice( start, start + 2 ), 16 ) );
}

function mix( a, b, amount )
{
    const from = channels( a );
    const to = channels( b );

    return "#" + from
        .map( ( value, i ) => Math.round( value + ( to[ i ] - value ) * amount ).toString( 16 ).padStart( 2, "0" ) )
        .join( "" )
        .toUpperCase();
}

/// Relative luminance and contrast ratio, as defined by WCAG.
function luminance( color )
{
    const [ r, g, b ] = channels( color ).map( ( value ) =>
    {
        const part = value / 255;

        return part <= 0.04045 ? part / 12.92 : Math.pow( ( part + 0.055 ) / 1.055, 2.4 );
    } );

    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast( a, b )
{
    const light = Math.max( luminance( a ), luminance( b ) );
    const dark = Math.min( luminance( a ), luminance( b ) );

    return ( light + 0.05 ) / ( dark + 0.05 );
}
