//
//  emoji.js
//  Mutuo web
//
//  Picks the emoji out of whatever was typed. Same rule as Emoji.swift.
//

const IS_EMOJI = /\p{Emoji_Presentation}|\p{Emoji}\uFE0F/u;

/// The last emoji in some text, or null if there is none.
export function lastEmoji( text )
{
    // Splits the way a person sees it, so 👨‍👩‍👧 stays one emoji.
    const pieces = typeof Intl !== "undefined" && Intl.Segmenter
        ? [ ...new Intl.Segmenter( undefined, { granularity: "grapheme" } ).segment( text ) ].map( ( s ) => s.segment )
        : [ text ];

    return pieces.filter( ( piece ) => IS_EMOJI.test( piece ) ).pop() || null;
}
