//
//  crop.js
//  Mutuo web
//
//  The math behind moving and zooming a photo inside a square frame.
//  No UI here, so it can be tested. Keep in step with Mutuo/Models/PhotoCrop.swift.
//
//  A crop is { width, height, side, zoom, x, y }:
//    width, height   the picture's size in pixels
//    side            the square frame on screen
//    zoom            1 fits the picture's shorter side exactly to the frame
//    x, y            how far the picture's center sits from the frame's center
//

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 5;

function clamp( value, low, high )
{
    return Math.min( Math.max( value, low ), high );
}

export function startCrop( width, height, side )
{
    return { width, height, side, zoom: 1, x: 0, y: 0 };
}

/// Screen pixels per picture pixel.
function scaleOf( crop )
{
    return crop.side / Math.min( crop.width, crop.height ) * crop.zoom;
}

/// Moves the picture, stopping where the frame would show an empty edge.
export function moveCrop( crop, x, y )
{
    const limitX = ( crop.width * scaleOf( crop ) - crop.side ) / 2;
    const limitY = ( crop.height * scaleOf( crop ) - crop.side ) / 2;

    return { ...crop, x: clamp( x, -limitX, limitX ), y: clamp( y, -limitY, limitY ) };
}

/// Zooms while keeping the same spot in the middle of the frame.
export function zoomCrop( crop, newZoom )
{
    const zoom = clamp( newZoom, MIN_ZOOM, MAX_ZOOM );
    const ratio = zoom / crop.zoom;

    return moveCrop( { ...crop, zoom }, crop.x * ratio, crop.y * ratio );
}

/// The part of the picture inside the frame, in pixels.
export function pixelRect( crop )
{
    const scale = scaleOf( crop );
    const length = crop.side / scale;

    return {
        x: ( crop.width - length ) / 2 - crop.x / scale,
        y: ( crop.height - length ) / 2 - crop.y / scale,
        length
    };
}
