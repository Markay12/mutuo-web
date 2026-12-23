//
//  store.js
//  Mutuo web
//
//  Holds friends, groups and expenses for the signed-in user, keeps them fresh,
//  and gives every page the actions it needs.
//  Use it in any component with:  const store = useStore();
//
//  Freshness: data reloads when you save something, when you come back to the
//  tab, and every 30 seconds. (Instant live updates can be added later.)
//

import { createContext, useContext, useState, useEffect, useMemo, useCallback, html } from "../lib/ui.js";
import { useAuth } from "./auth.js";
import { IS_DEMO } from "../lib/config.js";
import { createRemoteApi } from "../api/remote.js";
import { createDemoApi } from "../api/demo.js";


const StoreContext = createContext( null );

export function useStore()
{
    return useContext( StoreContext );
}


export function StoreProvider( { children } )
{
    const auth = useAuth();
    const accountId = auth.account.id;
    const accountName = auth.account.displayName;

    const [ snapshot, setSnapshot ] = useState( null );
    const [ error, setError ] = useState( null );

    // Real or demo backend, chosen once for this signed-in user.
    const api = useMemo(
        () => ( IS_DEMO ? createDemoApi( { id: accountId, name: accountName } ) : createRemoteApi( { id: accountId, name: accountName } ) ),
        [ accountId ] );


    // MARK: - Loading

    const refresh = useCallback( async () =>
    {
        try
        {
            setSnapshot( await api.loadSnapshot() );
            setError( null );
        }
        catch ( problem )
        {
            setError( problem.message );
        }
    }, [ api ] );

    useEffect( () =>
    {
        refresh();

        const timer = setInterval( refresh, 30000 );

        window.addEventListener( "focus", refresh );

        return () =>
        {
            clearInterval( timer );
            window.removeEventListener( "focus", refresh );
        };
    }, [ refresh ] );


    // MARK: - Value given to pages

    const value = useMemo( () =>
    {
        const people = snapshot ? snapshot.people : new Map();

        /// Finds a person by id. You always appear as "You".
        function personOf( id )
        {
            if ( id === accountId )
            {
                const photo = people.get( id )?.photo || null;
                const colorIndex = people.get( id )?.colorIndex || 0;

                return { id, name: "You", colorIndex, username: null, isPlaceholder: false, photo };
            }

            return people.get( id ) || { id, name: "Someone", colorIndex: 0, username: null, isPlaceholder: false };
        }

        /// Runs a change, then reloads so every screen shows the result.
        async function act( work )
        {
            await work();
            await refresh();
        }

        const friends = snapshot
            ? snapshot.friendIds.map( personOf ).sort( ( a, b ) => a.name.localeCompare( b.name ) )
            : [];

        return {
            meId: accountId,
            loaded: snapshot !== null,
            error,
            refresh,
            personOf,
            friends,
            incoming: snapshot ? snapshot.incoming : [],
            outgoing: snapshot ? snapshot.outgoing : [],
            groups: snapshot ? snapshot.groups : [],
            expenses: snapshot ? snapshot.expenses : [],

            saveExpense: ( expense, isNew ) => act( () => api.saveExpense( expense, isNew ) ),
            deleteExpense: ( id ) => act( () => api.deleteExpense( id ) ),
            createGroup: ( group ) => act( () => api.createGroup( group ) ),
            updateGroup: ( group, previousMemberIds ) => act( () => api.updateGroup( group, previousMemberIds ) ),
            deleteGroup: ( id ) => act( () => api.deleteGroup( id ) ),
            setPhoto: ( blob ) => act( () => api.setPhoto( blob ) ),
            setColor: ( colorIndex ) => act( () => api.setColor( colorIndex ) ),
            addPlaceholder: ( person ) => act( () => api.addPlaceholder( person ) ),
            searchUsers: ( text ) => api.searchUsers( text ),
            sendRequest: ( userId ) => act( () => api.sendRequest( userId ) ),
            acceptRequest: ( userId ) => act( () => api.acceptRequest( userId ) ),
            removeLink: ( userId ) => act( () => api.removeLink( userId ) )
        };
    }, [ snapshot, error, api, accountId, refresh ] );


    return html`<${ StoreContext.Provider } value=${ value }>${ children }<//>`;
}
