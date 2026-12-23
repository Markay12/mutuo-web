//
//  auth.js
//  Mutuo web
//
//  Who is signed in. Same accounts as the iPhone app (Supabase email + password).
//  Use it in any component with:  const auth = useAuth();
//

import { createContext, useContext, useState, useEffect, useMemo, html } from "../lib/ui.js";
import { supabase } from "../lib/supabase.js";
import { IS_DEMO } from "../lib/config.js";
import { passwordProblem } from "../lib/passwords.js";


const AuthContext = createContext( null );

export function useAuth()
{
    return useContext( AuthContext );
}


/// Same username rule as the database: 3-20 letters, numbers or underscores.
export function isValidUsername( name )
{
    return /^[a-z0-9_]{3,20}$/.test( name );
}

/// Turns Supabase errors into text a person can read.
export function friendlyError( error )
{
    const text = ( error && error.message ) ? error.message : String( error );

    if ( /invalid login/i.test( text ) )
    {
        return "Email or password is incorrect.";
    }

    if ( /already registered/i.test( text ) )
    {
        return "That email already has an account. Try signing in.";
    }

    if ( /email not confirmed/i.test( text ) )
    {
        return "Please confirm your email first. Check your inbox.";
    }

    if ( /duplicate key/i.test( text ) )
    {
        return "That username is taken. Try another.";
    }

    return text;
}

/// Pulls the fields we care about out of a Supabase user.
function readAccount( user )
{
    const meta = user.user_metadata || {};

    return {
        id: user.id,
        email: user.email || "",
        displayName: meta.display_name || meta.username || ( user.email || "Me" ).split( "@" )[ 0 ],
        username: meta.username || ""
    };
}


export function AuthProvider( { children } )
{
    // undefined = still checking for a saved login
    const [ session, setSession ] = useState( undefined );
    const [ demoAccount, setDemoAccount ] = useState(
        { id: "demo-me", email: "demo@example.com", displayName: "Demo", username: "demo" } );


    // Restore the saved login, then listen for sign-in / sign-out / profile changes.
    useEffect( () =>
    {
        if ( IS_DEMO )
        {
            return undefined;
        }

        supabase.auth.getSession().then( ( { data } ) => setSession( data.session ) );

        const { data } = supabase.auth.onAuthStateChange( ( event, newSession ) => setSession( newSession ) );

        return () => data.subscription.unsubscribe();
    }, [] );


    const value = useMemo( () =>
    {
        let status = "loading";
        let account = null;

        if ( IS_DEMO )
        {
            status = "in";
            account = demoAccount;
        }
        else if ( session === null )
        {
            status = "out";
        }
        else if ( session )
        {
            status = "in";
            account = readAccount( session.user );
        }


        // MARK: - Actions

        async function signUp( { email, password, username, displayName } )
        {
            const clean = username.toLowerCase().trim();

            if ( !isValidUsername( clean ) )
            {
                throw new Error( "Usernames are 3-20 characters: letters, numbers or underscores." );
            }

            const problem = passwordProblem( password, { email, username: clean } );

            if ( problem )
            {
                throw new Error( problem );
            }

            // Check first so the error message is friendly.
            const check = await supabase.rpc( "username_available", { name: clean } );

            if ( check.error )
            {
                throw new Error( check.error.message );
            }

            if ( !check.data )
            {
                throw new Error( "That username is taken. Try another." );
            }

            const result = await supabase.auth.signUp( {
                email: email.trim(),
                password,
                options: { data: { username: clean, display_name: displayName.trim() || clean } }
            } );

            if ( result.error )
            {
                throw result.error;
            }

            return result.data.session ? "signedIn" : "needsConfirmation";
        }

        async function signIn( email, password )
        {
            const result = await supabase.auth.signInWithPassword( { email: email.trim(), password } );

            if ( result.error )
            {
                throw result.error;
            }
        }

        async function signOut()
        {
            if ( IS_DEMO )
            {
                window.location.href = window.location.pathname;

                return;
            }

            await supabase.auth.signOut();
        }

        async function updateDisplayName( name )
        {
            const trimmed = name.trim();

            if ( trimmed === "" )
            {
                throw new Error( "Please enter a name." );
            }

            if ( IS_DEMO )
            {
                setDemoAccount( { ...demoAccount, displayName: trimmed } );

                return;
            }

            const first = await supabase.from( "people" ).update( { display_name: trimmed } ).eq( "id", account.id );

            if ( first.error )
            {
                throw first.error;
            }

            const second = await supabase.auth.updateUser( { data: { display_name: trimmed } } );

            if ( second.error )
            {
                throw second.error;
            }
        }

        async function updateUsername( newName )
        {
            const clean = newName.toLowerCase().trim();

            if ( !isValidUsername( clean ) )
            {
                throw new Error( "Usernames are 3-20 characters: letters, numbers or underscores." );
            }

            if ( IS_DEMO )
            {
                setDemoAccount( { ...demoAccount, username: clean } );

                return;
            }

            if ( clean !== account.username )
            {
                const check = await supabase.rpc( "username_available", { name: clean } );

                if ( check.error )
                {
                    throw check.error;
                }

                if ( !check.data )
                {
                    throw new Error( "That username is taken. Try another." );
                }
            }

            const first = await supabase.from( "profiles" ).update( { username: clean } ).eq( "id", account.id );

            if ( first.error )
            {
                throw first.error;
            }

            const second = await supabase.auth.updateUser( { data: { username: clean } } );

            if ( second.error )
            {
                throw second.error;
            }
        }

        async function updateEmail( email )
        {
            if ( IS_DEMO )
            {
                return;
            }

            const result = await supabase.auth.updateUser( { email: email.trim() } );

            if ( result.error )
            {
                throw result.error;
            }
        }

        async function updatePassword( password )
        {
            const problem = passwordProblem( password, { email: account.email, username: account.username } );

            if ( problem )
            {
                throw new Error( problem );
            }

            if ( IS_DEMO )
            {
                return;
            }

            const result = await supabase.auth.updateUser( { password } );

            if ( result.error )
            {
                throw result.error;
            }
        }

        return { status, account, signUp, signIn, signOut, updateDisplayName, updateUsername, updateEmail, updatePassword };
    }, [ session, demoAccount ] );


    return html`<${ AuthContext.Provider } value=${ value }>${ children }<//>`;
}
