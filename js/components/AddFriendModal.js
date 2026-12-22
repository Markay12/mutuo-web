//
//  AddFriendModal.js
//  Mutuo web
//
//  Add a friend two ways:
//    - "Find on Mutuo": search people with accounts and send a request.
//    - "Add by name": a local-only friend, for people who don't use the app.
//

import { html, useState, useEffect } from "../lib/ui.js";
import { Modal, Section, Avatar, SegControl, AVATAR_COLORS } from "./common.js";
import { useStore } from "../state/store.js";
import { friendlyError } from "../state/auth.js";
import { newId } from "../lib/id.js";


const MODES = [ { id: "find", label: "Find on Mutuo" }, { id: "local", label: "Add by name" } ];


export function AddFriendModal( { onClose } )
{
    const store = useStore();

    const [ mode, setMode ] = useState( "find" );

    // Search state
    const [ query, setQuery ] = useState( "" );
    const [ results, setResults ] = useState( [] );
    const [ searching, setSearching ] = useState( false );
    const [ message, setMessage ] = useState( "" );

    // Local friend state
    const [ name, setName ] = useState( "" );
    const [ colorIndex, setColorIndex ] = useState( 1 );


    // MARK: - Search (runs 0.35s after the last keystroke)

    useEffect( () =>
    {
        const trimmed = query.trim();

        if ( trimmed.length < 2 )
        {
            setResults( [] );

            return undefined;
        }

        let cancelled = false;

        const timer = setTimeout( async () =>
        {
            setSearching( true );
            setMessage( "" );

            try
            {
                const found = await store.searchUsers( trimmed );

                if ( !cancelled )
                {
                    setResults( found );
                }
            }
            catch ( problem )
            {
                if ( !cancelled )
                {
                    setMessage( "Search failed. Check your connection and try again." );
                }
            }

            if ( !cancelled )
            {
                setSearching( false );
            }
        }, 350 );

        return () =>
        {
            cancelled = true;
            clearTimeout( timer );
        };
    }, [ query ] );


    // MARK: - Actions

    async function send( user )
    {
        setMessage( "" );

        try
        {
            if ( store.incoming.some( ( p ) => p.id === user.id ) )
            {
                await store.acceptRequest( user.id );
            }
            else
            {
                await store.sendRequest( user.id );
            }
        }
        catch ( problem )
        {
            setMessage( friendlyError( problem ) );
        }
    }

    async function addLocal()
    {
        try
        {
            await store.addPlaceholder( { id: newId(), name: name.trim(), colorIndex } );
            onClose();
        }
        catch ( problem )
        {
            setMessage( friendlyError( problem ) );
        }
    }

    /// Button or label that depends on the relationship with this person.
    function statusFor( user )
    {
        if ( store.friends.some( ( p ) => p.id === user.id ) )
        {
            return html`<span class="pos" style=${ { fontWeight: 600 } }>Friends</span>`;
        }

        if ( store.outgoing.some( ( p ) => p.id === user.id ) )
        {
            return html`<span class="muted">Requested</span>`;
        }

        const label = store.incoming.some( ( p ) => p.id === user.id ) ? "Accept" : "Add";

        return html`<button class="btn accent small" type="button" onClick=${ () => send( user ) }>${ label }</button>`;
    }


    // MARK: - Screen

    const draftPerson = { id: "draft", name: name.trim() || "?", colorIndex };

    return html`
        <${ Modal } title="Add Friend" onClose=${ onClose }
                    confirmLabel=${ mode === "local" ? "Add" : null }
                    confirmDisabled=${ name.trim() === "" } onConfirm=${ addLocal }>

            <${ SegControl } options=${ MODES } value=${ mode } onChange=${ setMode } />

            ${ mode === "find"
                ? html`
                    <${ Section } title="Search by username" icon="search">
                        <input class="field" placeholder="Type at least 2 letters" value=${ query } autocapitalize="off"
                               onInput=${ ( e ) => setQuery( e.target.value ) } />
                    <//>

                    ${ message ? html`<div class="error-text">${ message }</div>` : null }
                    ${ searching ? html`<div class="spin"></div>` : null }

                    ${ !searching && results.length === 0 && query.trim().length >= 2
                        ? html`<div class="caption" style=${ { textAlign: "center" } }>No one found. Check the spelling, or add them by name instead.</div>`
                        : null }

                    ${ results.map( ( user ) => html`
                        <div key=${ user.id } class="glass row-card" style=${ { cursor: "default" } }>
                            <${ Avatar } person=${ user } size=${ 44 } />
                            <div class="grow">
                                <div class="row-title">${ user.name }</div>
                                <div class="caption">@${ user.username }</div>
                            </div>
                            ${ statusFor( user ) }
                        </div>` ) }`
                : html`
                    <div style=${ { display: "grid", placeItems: "center" } }><${ Avatar } person=${ draftPerson } size=${ 88 } /></div>
                    <div class="caption" style=${ { textAlign: "center" } }>
                        Local friends only exist in your list. Use this for people who don't have Mutuo.
                    </div>

                    <${ Section } title="Name" icon="person">
                        <input class="field" placeholder="Friend's name" value=${ name } onInput=${ ( e ) => setName( e.target.value ) } />
                    <//>

                    <${ Section } title="Color" icon="person">
                        <div class="color-row">
                            ${ AVATAR_COLORS.map( ( color, index ) => html`
                                <button key=${ color } type="button" class=${ "color-dot " + ( colorIndex === index ? "on" : "" ) }
                                        style=${ { background: color } } aria-label=${ "Color " + ( index + 1 ) }
                                        onClick=${ () => setColorIndex( index ) }></button>` ) }
                        </div>
                    <//>

                    ${ message ? html`<div class="error-text">${ message }</div>` : null }` }
        <//>`;
}
