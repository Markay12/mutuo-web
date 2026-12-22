//
//  photos.js
//  Mutuo web
//
//  Profile photo helpers: shrinking a picked picture, and fetching friends'
//  photos from the private "avatars" bucket.
//

import { supabase } from "./supabase.js";


const BUCKET = "avatars";

/// Longest side of an uploaded photo, in pixels (same as the iPhone app).
const MAX_SIDE = 400;

/// Photos already fetched: person id -> { version, url }
const cache = new Map();


/// Where a person's photo is stored.
function photoPath( id )
{
    return `${ id }/avatar.jpg`;
}

/// Turns any picked picture into a small JPEG.
export async function shrinkPhoto( file )
{
    let bitmap;

    try
    {
        bitmap = await createImageBitmap( file );
    }
    catch ( problem )
    {
        throw new Error( "That file couldn't be read as a picture. Try a JPEG or PNG." );
    }

    const scale = Math.min( 1, MAX_SIDE / Math.max( bitmap.width, bitmap.height ) );
    const canvas = document.createElement( "canvas" );

    canvas.width = Math.round( bitmap.width * scale );
    canvas.height = Math.round( bitmap.height * scale );
    canvas.getContext( "2d" ).drawImage( bitmap, 0, 0, canvas.width, canvas.height );

    return new Promise( ( resolve ) => canvas.toBlob( resolve, "image/jpeg", 0.8 ) );
}

/// The address to show for someone's photo, or null if they have none.
/// `version` changes whenever they replace it.
export async function photoUrl( id, version )
{
    const saved = cache.get( id );

    if ( saved && saved.version === version )
    {
        return saved.url;
    }

    if ( saved )
    {
        URL.revokeObjectURL( saved.url );
        cache.delete( id );
    }

    if ( !version )
    {
        return null;
    }

    const result = await supabase.storage.from( BUCKET ).download( photoPath( id ) );

    // A photo that fails to load shows initials and is tried again next refresh.
    if ( result.error )
    {
        return null;
    }

    const url = URL.createObjectURL( result.data );

    cache.set( id, { version, url } );

    return url;
}

/// Uploads (or with null, removes) your own photo and records when it changed.
export async function saveMyPhoto( id, blob )
{
    const bucket = supabase.storage.from( BUCKET );

    const stored = blob
        ? await bucket.upload( photoPath( id ), blob, { contentType: "image/jpeg", cacheControl: "0", upsert: true } )
        : await bucket.remove( [ photoPath( id ) ] );

    if ( stored.error )
    {
        throw new Error( stored.error.message );
    }

    const marked = await supabase
        .from( "people" )
        .update( { avatar_updated_at: blob ? new Date().toISOString() : null } )
        .eq( "id", id );

    if ( marked.error )
    {
        throw new Error( marked.error.message );
    }
}
