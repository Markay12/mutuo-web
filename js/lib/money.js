//
//  money.js
//  FairShare web
//
//  Money is stored as whole CENTS (integers) so adding amounts never
//  produces rounding errors like 0.1 + 0.2 = 0.30000000000000004.
//

export const CURRENCY_CODES =
[
    "USD", "EUR", "GBP", "CAD", "AUD", "JPY", "CHF", "CNY",
    "INR", "MXN", "BRL", "KRW", "SEK", "NZD", "SGD", "HKD"
];


/// 12.5 (dollars) -> 1250 (cents)
export function toCents( dollars )
{
    return Math.round( Number( dollars ) * 100 );
}

/// 1250 (cents) -> 12.5 (dollars)
export function toDollars( cents )
{
    return cents / 100;
}

/// Example: formatMoney( 1250, "USD" ) -> "$12.50"
export function formatMoney( cents, code )
{
    try
    {
        return new Intl.NumberFormat( undefined, { style: "currency", currency: code } ).format( cents / 100 );
    }
    catch ( error )
    {
        return ( cents / 100 ).toFixed( 2 ) + " " + code;
    }
}

/// Reads text typed by the user ("12.50", "12,50"). Returns 0 if not a number.
export function parseMoney( text )
{
    const cleaned = String( text ).trim().replace( ",", "." );
    const value = Number( cleaned );

    if ( !isFinite( value ) || cleaned === "" )
    {
        return 0;
    }

    return toCents( value );
}
