//
//  GroupModal.js
//  Mutuo web
//
//  Create a group, or edit an existing one (name, emoji, color, members).
//  You are always a member. Members are picked from your friends.
//

import { html, useState } from "../lib/ui.js";
import { Modal, Section, Avatar, Icon, ColorDots } from "./common.js";
import { useStore } from "../state/store.js";
import { friendlyError } from "../state/auth.js";
import { newId } from "../lib/id.js";
import { lastEmoji } from "../lib/emoji.js";


const EMOJI_CHOICES = [ "🏠", "✈️", "🍕", "🎉", "🏖️", "🚗", "🎮", "🛒" ];


export function GroupModal( { editing, onClose } )
{
    const store = useStore();

    const [ name, setName ] = useState( editing ? editing.name : "" );
    const [ emoji, setEmoji ] = useState( editing ? editing.emoji : "🏠" );
    const [ colorIndex, setColorIndex ] = useState( editing ? editing.colorIndex : null );    // null = accent color
    const [ selected, setSelected ] = useState( editing ? editing.memberIds.filter( ( id ) => id !== store.meId ) : [] );
    const [ busy, setBusy ] = useState( false );
    const [ errorText, setErrorText ] = useState( "" );

    // Your friends, plus anyone already in this group who is not your friend.
    const candidates = [ ...store.friends ];

    if ( editing )
    {
        for ( const id of editing.memberIds )
        {
            if ( id !== store.meId && !candidates.some( ( p ) => p.id === id ) )
            {
                candidates.push( store.personOf( id ) );
            }
        }
    }

    // The quick choices, plus the current emoji if it is not one of them.
    const shownEmoji = EMOJI_CHOICES.includes( emoji ) ? EMOJI_CHOICES : [ emoji, ...EMOJI_CHOICES ];

    function typeEmoji( event )
    {
        // Leave the box alone while an emoji is still being composed.
        if ( event.isComposing )
        {
            return;
        }

        setEmoji( lastEmoji( event.target.value ) || emoji );
        event.target.value = "";
    }

    function toggle( id )
    {
        setSelected( selected.includes( id ) ? selected.filter( ( x ) => x !== id ) : [ ...selected, id ] );
    }

    async function save()
    {
        setBusy( true );
        setErrorText( "" );

        const group =
        {
            id: editing ? editing.id : newId(),
            name: name.trim(),
            emoji,
            colorIndex,
            memberIds: [ store.meId, ...selected ]
        };

        try
        {
            if ( editing )
            {
                await store.updateGroup( group, editing.memberIds );
            }
            else
            {
                await store.createGroup( group );
            }

            onClose();
        }
        catch ( problem )
        {
            setErrorText( friendlyError( problem ) );
            setBusy( false );
        }
    }

    return html`
        <${ Modal } title=${ editing ? "Edit Group" : "New Group" } onClose=${ onClose }
                   confirmLabel="Save" confirmDisabled=${ name.trim() === "" || busy } onConfirm=${ save }>

            <${ Section } title="Group" icon="grid">
                <input class="field" placeholder="Group name" value=${ name } onInput=${ ( e ) => setName( e.target.value ) } />
                <div class="chips">
                    ${ shownEmoji.map( ( choice ) => html`
                        <button key=${ choice } type="button" class=${ "chip " + ( emoji === choice ? "on" : "" ) }
                                style=${ { fontSize: "22px" } } onClick=${ () => setEmoji( choice ) }>${ choice }</button>` ) }
                </div>
                <input class="field" placeholder="Or type any emoji" aria-label="Any emoji" onInput=${ typeEmoji } />
            <//>

            <${ Section } title="Color" icon="sliders">
                <${ ColorDots } value=${ colorIndex } onChange=${ ( index ) => setColorIndex( colorIndex === index ? null : index ) } />
                <div class="caption">
                    ${ colorIndex === null ? "Using your accent color. Everyone in the group sees the color you pick." : "Click the color again to use your accent color." }
                </div>
            <//>

            <${ Section } title="Members" icon="users">
                <div class="member-row">
                    <${ Avatar } person=${ store.personOf( store.meId ) } size=${ 34 } />
                    <span class="grow">You</span>
                    <span class="tick on"><${ Icon } name="check" /></span>
                </div>

                ${ candidates.map( ( person ) => html`
                    <div key=${ person.id } class="member-row selectable" onClick=${ () => toggle( person.id ) }>
                        <${ Avatar } person=${ person } size=${ 34 } />
                        <span class="grow">${ person.name }</span>
                        <span class=${ "tick " + ( selected.includes( person.id ) ? "on" : "" ) }>
                            ${ selected.includes( person.id ) ? html`<${ Icon } name="check" />` : null }
                        </span>
                    </div>` ) }

                ${ candidates.length === 0 ? html`<div class="caption">Add friends first, then pick them here.</div>` : null }
            <//>

            ${ errorText ? html`<div class="error-text">${ errorText }</div>` : null }
        <//>`;
}
