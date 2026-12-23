//
//  ProfilePage.js
//  Mutuo web
//
//  Edit your profile: photo, color, name, username, email, password, sign out.
//

import { html, useState } from "../lib/ui.js";
import { Icon, Avatar, Section, ColorDots, PasswordHint } from "../components/common.js";
import { useAuth, friendlyError } from "../state/auth.js";
import { useStore } from "../state/store.js";
import { CropModal } from "../components/CropModal.js";
import { openPhoto } from "../lib/photos.js";
import { passwordProblem } from "../lib/passwords.js";


export function ProfilePage()
{
    const auth = useAuth();
    const account = auth.account;
    const store = useStore();
    const { photo, colorIndex } = store.personOf( store.meId );

    const [ displayName, setDisplayName ] = useState( account.displayName );
    const [ username, setUsername ] = useState( account.username );
    const [ email, setEmail ] = useState( account.email );
    const [ newPassword, setNewPassword ] = useState( "" );
    const [ bitmap, setBitmap ] = useState( null );    // a picked photo being cropped
    const [ busy, setBusy ] = useState( false );
    const [ status, setStatus ] = useState( { text: "", isError: false } );


    /// Runs a server change and shows a success or error message.
    async function run( successText, work )
    {
        setBusy( true );
        setStatus( { text: "", isError: false } );

        try
        {
            await work();
            setStatus( { text: successText || "", isError: false } );
        }
        catch ( problem )
        {
            setStatus( { text: friendlyError( problem ), isError: true } );
        }

        setBusy( false );
    }

    /// Called when a picture is chosen from the file picker.
    function pickPhoto( event )
    {
        const file = event.target.files[ 0 ];

        event.target.value = "";

        if ( file )
        {
            run( null, async () => setBitmap( await openPhoto( file ) ) );
        }
    }

    function savePhoto( blob )
    {
        setBitmap( null );
        run( "Photo updated.", () => store.setPhoto( blob ) );
    }

    function saveButton( label, action )
    {
        return html`<button class="btn glassy" type="button" disabled=${ busy } onClick=${ action }>${ label }</button>`;
    }


    return html`
        <div class="stack">
            <div class="topbar">
                <a class="icon-btn" href="#/settings" aria-label="Back"><${ Icon } name="back" /></a>
                <div class="title">Profile</div>
                <span style=${ { width: "44px" } }></span>
            </div>

            <div class="stack" style=${ { justifyItems: "center", alignItems: "center" } }>
                <${ Avatar } person=${ { name: displayName || "?", colorIndex, photo } } size=${ 96 } />
                <label class="btn glassy small">
                    ${ photo ? "Change photo" : "Add photo" }
                    <input type="file" accept="image/*" disabled=${ busy } onChange=${ pickPhoto } style=${ { display: "none" } } />
                </label>
                ${ photo ? html`
                    <button class="btn glassy small danger" type="button" disabled=${ busy }
                            onClick=${ () => run( "Photo removed.", () => store.setPhoto( null ) ) }>Remove photo</button>` : null }
                <div class="caption">Friends and group members can see your photo.</div>
            </div>

            <${ Section } title="Color" icon="person">
                <${ ColorDots } value=${ colorIndex } disabled=${ busy }
                                onChange=${ ( index ) => run( "Color updated.", () => store.setColor( index ) ) } />
                <div class="caption">Shown behind your initials when you don't have a photo.</div>
            <//>

            <${ Section } title="Name" icon="person">
                <input class="field" placeholder="Your name" autocomplete="name" value=${ displayName }
                       onInput=${ ( e ) => setDisplayName( e.target.value ) } />
                ${ saveButton( "Save name", () => run( "Name updated.", () => auth.updateDisplayName( displayName ) ) ) }
            <//>

            <${ Section } title="Username" icon="person">
                <input class="field" placeholder="username" autocapitalize="off" value=${ username }
                       onInput=${ ( e ) => setUsername( e.target.value ) } />
                <div class="caption">Friends find you with this. Letters, numbers and underscores.</div>
                ${ saveButton( "Save username", () => run( "Username updated.", () => auth.updateUsername( username ) ) ) }
            <//>

            <${ Section } title="Email" icon="person">
                <input class="field" type="email" placeholder="Email" autocomplete="email" value=${ email }
                       onInput=${ ( e ) => setEmail( e.target.value ) } />
                ${ saveButton( "Change email", () => run( "Check your new email for a confirmation link.", () => auth.updateEmail( email ) ) ) }
            <//>

            <${ Section } title="Password" icon="person">
                <input class="field" type="password" placeholder="New password" autocomplete="new-password" value=${ newPassword }
                       onInput=${ ( e ) => setNewPassword( e.target.value ) } />
                <${ PasswordHint } password=${ newPassword }
                                   problem=${ passwordProblem( newPassword, { email: account.email, username: account.username } ) } />
                ${ saveButton( "Change password", () => run( "Password updated.", async () => { await auth.updatePassword( newPassword ); setNewPassword( "" ); } ) ) }
            <//>

            ${ status.text ? html`<div class=${ status.isError ? "error-text" : "ok-text" }>${ status.text }</div>` : null }

            <button class="btn glassy danger" type="button" onClick=${ () => auth.signOut() }>Sign out</button>

            ${ bitmap ? html`<${ CropModal } bitmap=${ bitmap } onClose=${ () => setBitmap( null ) } onSave=${ savePhoto } />` : null }
        </div>`;
}
