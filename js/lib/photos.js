//
//  photos.js
//  Mutuo web
//
//  Profile photo helpers: cropping a picked picture, and fetching friends'
//  photos from the private "avatars" bucket.
//

import { supabase } from "./supabase.js";
import { pixelRect } from "./crop.js";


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

/// Opens a picked file, turned the right way up and ready for cropping.
export async function openPhoto( file )
{
    try
    {
        return await createImageBitmap( file );
    }
    catch ( problem )
    {
        throw new Error( "That file couldn't be read as a picture. Try a JPEG or PNG." );
    }
}

/// Draws the chosen part of a picture so it fills a square canvas.
export function drawCrop( canvas, bitmap, crop )
{
    const context = canvas.getContext( "2d" );
    const { x, y, length } = pixelRect( crop );

    // JPEG has no transparency: see-through pictures get a white background.
    context.fillStyle = "#FFFFFF";
    context.fillRect( 0, 0, canvas.width, canvas.height );

    context.imageSmoothingQuality = "high";
    context.drawImage( bitmap, x, y, length, length, 0, 0, canvas.width, canvas.height );
}

/// The chosen part of a picture as a small JPEG, ready to upload.
export async function cropToJpeg( bitmap, crop )
{
    const canvas = document.createElement( "canvas" );
    const side = Math.max( 1, Math.min( MAX_SIDE, Math.round( pixelRect( crop ).length ) ) );

    canvas.width = side;
    canvas.height = side;

    drawCrop( canvas, bitmap, crop );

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
