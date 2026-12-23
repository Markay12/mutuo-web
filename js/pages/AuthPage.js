//
//  AuthPage.js
//  Mutuo web
//
//  Create-account / sign-in screen. Same accounts as the iPhone app.
//

import { html, useState } from "../lib/ui.js";
import { Logo, SegControl, PasswordHint } from "../components/common.js";
import { passwordProblem } from "../lib/passwords.js";
import { useAuth, isValidUsername, friendlyError } from "../state/auth.js";


const MODES = [ { id: "signIn", label: "Sign In" }, { id: "signUp", label: "Create Account" } ];


export function AuthPage()
{
    const auth = useAuth();

    const [ mode, setMode ] = useState( "signUp" );
    const [ email, setEmail ] = useState( "" );
    const [ password, setPassword ] = useState( "" );
    const [ username, setUsername ] = useState( "" );
    const [ displayName, setDisplayName ] = useState( "" );
    const [ errorText, setErrorText ] = useState( "" );
    const [ infoText, setInfoText ] = useState( "" );
    const [ busy, setBusy ] = useState( false );

    const isSignUp = mode === "signUp";
    const hasBasics = email.includes( "@" ) && password !== "";
    const problem = isSignUp ? passwordProblem( password, { email, username } ) : null;

    // Signing in accepts any password: older accounts may have a shorter one.
    const canSubmit = isSignUp ? hasBasics && !problem && isValidUsername( username.toLowerCase() ) : hasBasics;


    function chooseMode( newMode )
    {
        setMode( newMode );
        setErrorText( "" );
        setInfoText( "" );
    }

    async function submit( event )
    {
        event.preventDefault();

        setErrorText( "" );
        setInfoText( "" );
        setBusy( true );

        try
        {
            if ( isSignUp )
            {
                const outcome = await auth.signUp( { email, password, username, displayName } );

                if ( outcome === "needsConfirmation" )
                {
                    setInfoText( "Almost done! Open the confirmation email we sent, then come back and sign in." );
                    setMode( "signIn" );
                }
            }
            else
            {
                await auth.signIn( email, password );
            }
        }
        catch ( problem )
        {
            setErrorText( friendlyError( problem ) );
        }

        setBusy( false );
    }


    return html`
        <form class="auth stack" onSubmit=${ submit }>
            <div>
                <div class="logo"><${ Logo } /></div>
                <h1>Mutuo</h1>
                <div class="muted" style=${ { textAlign: "center" } }>Split expenses with friends. Same account as the iPhone app.</div>
            </div>

            <${ SegControl } options=${ MODES } value=${ mode } onChange=${ chooseMode } />

            <div class="glass card stack">
                ${ isSignUp ? html`
                    <input class="field" placeholder="Your name" autocomplete="name" value=${ displayName }
                           onInput=${ ( e ) => setDisplayName( e.target.value ) } />
                    <input class="field" placeholder="Username (letters, numbers, _)" autocapitalize="off" autocorrect="off" value=${ username }
                           onInput=${ ( e ) => setUsername( e.target.value ) } />` : null }

                <input class="field" type="email" placeholder="Email" autocomplete="email" value=${ email }
                       onInput=${ ( e ) => setEmail( e.target.value ) } />
                <input class="field" type="password" placeholder="Password"
                       autocomplete=${ isSignUp ? "new-password" : "current-password" } value=${ password }
                       onInput=${ ( e ) => setPassword( e.target.value ) } />
                ${ isSignUp ? html`<${ PasswordHint } password=${ password } problem=${ problem } />` : null }
            </div>

            ${ errorText ? html`<div class="error-text">${ errorText }</div>` : null }
            ${ infoText ? html`<div class="ok-text">${ infoText }</div>` : null }

            <button class="btn accent" type="submit" disabled=${ !canSubmit || busy }>
                ${ busy ? "Please wait..." : ( isSignUp ? "Create Account" : "Sign In" ) }
            </button>

            <div style=${ { textAlign: "center" } }>
                <a class="link" href="?demo=1">Try the demo with sample data</a>
            </div>
        </form>`;
}
