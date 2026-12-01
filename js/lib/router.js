//
//  router.js
//  FairShare web
//
//  A tiny router. Pages live after the # in the address, e.g.
//      #/friends        #/friends/<id>        #/groups/<id>        #/settings/profile
//  (Using # means the site works on any static host with no extra setup.)
//

import { useState, useEffect } from "./ui.js";


/// Returns the current path as pieces: "#/groups/abc" -> [ "groups", "abc" ]
export function useRoute()
{
    const [ hash, setHash ] = useState( window.location.hash );

    useEffect( () =>
    {
        const onChange = () =>
        {
            setHash( window.location.hash );
            window.scrollTo( 0, 0 );
        };

        window.addEventListener( "hashchange", onChange );

        return () => window.removeEventListener( "hashchange", onChange );
    }, [] );

    return hash.replace( /^#\/?/, "" ).split( "/" ).filter( Boolean );
}

/// Moves to another page, e.g. go( "/friends" )
export function go( path )
{
    window.location.hash = path;
}
