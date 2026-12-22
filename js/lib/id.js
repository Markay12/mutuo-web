//
//  id.js
//  Mutuo web
//
//  Makes ids for new expenses, groups and friends.
//
//  crypto.randomUUID() only exists on secure (https) pages, so on a plain
//  http:// address saving silently failed. crypto.getRandomValues() works on both.
//


/// A random (version 4) UUID, e.g. "3b241101-e2bb-4255-8caf-4136c566a962".
export function newId()
{
    if ( crypto.randomUUID )
    {
        return crypto.randomUUID();
    }

    const bytes = crypto.getRandomValues( new Uint8Array( 16 ) );

    // The two fixed fields that mark it as a version 4 UUID.
    bytes[ 6 ] = ( bytes[ 6 ] & 0x0f ) | 0x40;
    bytes[ 8 ] = ( bytes[ 8 ] & 0x3f ) | 0x80;

    const hex = [ ...bytes ].map( ( b ) => b.toString( 16 ).padStart( 2, "0" ) ).join( "" );

    return `${ hex.slice( 0, 8 ) }-${ hex.slice( 8, 12 ) }-${ hex.slice( 12, 16 ) }-${ hex.slice( 16, 20 ) }-${ hex.slice( 20 ) }`;
}
