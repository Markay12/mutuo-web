//
//  CropModal.js
//  Mutuo web
//
//  Adjust a photo before it is saved: drag to move, pinch / scroll / slide to zoom.
//

import { html, useState, useEffect, useRef } from "../lib/ui.js";
import { Modal } from "./common.js";
import { startCrop, moveCrop, zoomCrop, MIN_ZOOM, MAX_ZOOM } from "../lib/crop.js";
import { drawCrop, cropToJpeg } from "../lib/photos.js";


/// Side of the crop frame on screen, in CSS pixels.
const SIDE = 280;

/// How far one press of an arrow key moves the photo.
const KEY_STEP = 10;

const ARROWS = { ArrowLeft: [ -1, 0 ], ArrowRight: [ 1, 0 ], ArrowUp: [ 0, -1 ], ArrowDown: [ 0, 1 ] };


/// `bitmap` comes from openPhoto( ). onSave gets the finished JPEG.
export function CropModal( { bitmap, onClose, onSave } )
{
    const canvas = useRef( null );
    const fingers = useRef( new Map() );    // pointer id -> { x, y }

    const [ crop, setCrop ] = useState( () => startCrop( bitmap.width, bitmap.height, SIDE ) );
    const [ busy, setBusy ] = useState( false );


    // MARK: - Drawing

    useEffect( () =>
    {
        const pixels = Math.round( SIDE * Math.min( window.devicePixelRatio || 1, 3 ) );

        canvas.current.width = pixels;
        canvas.current.height = pixels;

        drawCrop( canvas.current, bitmap, crop );
    }, [ bitmap, crop ] );

    // Added by hand because the page would scroll unless the listener can cancel it.
    useEffect( () =>
    {
        const target = canvas.current;

        function onWheel( event )
        {
            event.preventDefault();
            setCrop( ( old ) => zoomCrop( old, old.zoom * Math.exp( -event.deltaY * 0.002 ) ) );
        }

        target.addEventListener( "wheel", onWheel, { passive: false } );

        return () => target.removeEventListener( "wheel", onWheel );
    }, [] );


    // MARK: - Fingers and mouse

    function onDown( event )
    {
        event.currentTarget.setPointerCapture( event.pointerId );
        fingers.current.set( event.pointerId, { x: event.clientX, y: event.clientY } );
    }

    function onMove( event )
    {
        const before = fingers.current.get( event.pointerId );

        if ( !before )
        {
            return;
        }

        const now = { x: event.clientX, y: event.clientY };
        const other = [ ...fingers.current ].find( ( [ id ] ) => id !== event.pointerId );

        fingers.current.set( event.pointerId, now );

        // Two fingers: zoom by how much further apart they are
        if ( other )
        {
            const distance = ( point ) => Math.max( 1, Math.hypot( point.x - other[ 1 ].x, point.y - other[ 1 ].y ) );
            const ratio = distance( now ) / distance( before );

            setCrop( ( old ) => zoomCrop( old, old.zoom * ratio ) );

            return;
        }

        setCrop( ( old ) => moveCrop( old, old.x + now.x - before.x, old.y + now.y - before.y ) );
    }

    function onUp( event )
    {
        fingers.current.delete( event.pointerId );
    }

    function onKey( event )
    {
        const arrow = ARROWS[ event.key ];

        if ( arrow )
        {
            event.preventDefault();
            setCrop( ( old ) => moveCrop( old, old.x + arrow[ 0 ] * KEY_STEP, old.y + arrow[ 1 ] * KEY_STEP ) );
        }
    }


    // MARK: - Screen

    async function save()
    {
        setBusy( true );
        onSave( await cropToJpeg( bitmap, crop ) );
    }

    return html`
        <${ Modal } title="Adjust Photo" onClose=${ onClose } confirmLabel="Use Photo" confirmDisabled=${ busy } onConfirm=${ save }>
            <div class="crop-frame" style=${ { width: SIDE + "px", height: SIDE + "px" } }>
                <canvas ref=${ canvas } tabindex="0" role="img" aria-label="Photo to crop. Use the arrow keys to move it."
                        onPointerDown=${ onDown } onPointerMove=${ onMove } onPointerUp=${ onUp } onPointerCancel=${ onUp }
                        onKeyDown=${ onKey }></canvas>
            </div>

            <input class="crop-zoom" type="range" min=${ MIN_ZOOM } max=${ MAX_ZOOM } step="0.01" value=${ crop.zoom } aria-label="Zoom"
                   onInput=${ ( e ) => { const zoom = Number( e.target.value ); setCrop( ( old ) => zoomCrop( old, zoom ) ); } } />

            <div class="caption" style=${ { textAlign: "center" } }>Drag to move. Pinch, scroll or use the slider to zoom.</div>
        <//>`;
}
