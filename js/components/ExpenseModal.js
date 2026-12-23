//
//  ExpenseModal.js
//  Mutuo web
//
//  Form for adding or editing an expense. Works for a friend tracker and a group.
//  Same options as the iPhone app: equal, percent, exact, or "full amount".
//

import { html, useState, useMemo } from "../lib/ui.js";
import { Modal, Section, Avatar, Icon, SegControl, CurrencySelect } from "./common.js";
import { useStore } from "../state/store.js";
import { useSettings } from "../state/settings.js";
import { friendlyError } from "../state/auth.js";
import { formatMoney, parseMoney, toDollars, toCents } from "../lib/money.js";
import { sharesFor, evenSplit, SPLIT_TYPES } from "../lib/split.js";
import { newId } from "../lib/id.js";
import { CATEGORIES, categoryOf } from "../lib/categories.js";


/// Today as "YYYY-MM-DD" in the user's own time zone.
function todayString()
{
    const now = new Date();
    const month = String( now.getMonth() + 1 ).padStart( 2, "0" );
    const day = String( now.getDate() ).padStart( 2, "0" );

    return `${ now.getFullYear() }-${ month }-${ day }`;
}

/// Plain-English explanation of the chosen split.
function describeSplit( splitType, paidBy, meId, nameOf )
{
    if ( splitType === "equal" )
    {
        return "Everyone selected pays the same amount.";
    }

    if ( splitType === "percentage" )
    {
        return "Give each person a percentage. It must add up to 100%.";
    }

    if ( splitType === "exact" )
    {
        return "Type the exact amount each person owes. It must add up to the total.";
    }

    if ( paidBy === meId )
    {
        return "Everyone else selected owes you the entire amount.";
    }

    return `You owe ${ nameOf( paidBy ) } the entire amount.`;
}


/// context: { type: "friend", friend } or { type: "group", group }
export function ExpenseModal( { context, editing, onClose } )
{
    const store = useStore();
    const settings = useSettings();

    const isFriend = context.type === "friend";
    const members = useMemo(
        () => ( isFriend ? [ store.meId, context.friend.id ] : context.group.memberIds ).map( store.personOf ),
        [ context ] );


    // MARK: - Form state

    const [ title, setTitle ] = useState( editing ? editing.title : "" );
    const [ location, setLocation ] = useState( editing ? editing.location : "" );
    const [ notes, setNotes ] = useState( editing ? editing.notes : "" );
    const [ category, setCategory ] = useState( editing ? editing.category : "other" );
    const [ amountText, setAmountText ] = useState( editing ? toDollars( editing.amount ).toFixed( 2 ) : "" );
    const [ currency, setCurrency ] = useState( editing ? editing.currency : settings.currency );
    const [ date, setDate ] = useState( editing ? editing.date : todayString() );
    const [ paidBy, setPaidBy ] = useState( editing ? editing.paidBy : store.meId );
    const [ selected, setSelected ] = useState( editing ? Object.keys( editing.shares ) : members.map( ( m ) => m.id ) );
    const [ splitType, setSplitType ] = useState( editing ? editing.splitType : "equal" );
    const [ values, setValues ] = useState( () =>
    {
        const start = {};

        if ( editing )
        {
            for ( const id of Object.keys( editing.inputs ) )
            {
                start[ id ] = String( editing.inputs[ id ] );
            }
        }

        return start;
    } );
    const [ busy, setBusy ] = useState( false );
    const [ errorText, setErrorText ] = useState( "" );


    // MARK: - Derived values

    const amount = parseMoney( amountText );
    const orderedSelection = members.map( ( m ) => m.id ).filter( ( id ) => selected.includes( id ) );
    const usesValues = splitType === "percentage" || splitType === "exact";

    const inputs = {};

    if ( usesValues )
    {
        for ( const id of orderedSelection )
        {
            inputs[ id ] = Number( String( values[ id ] || "" ).replace( ",", "." ) ) || 0;
        }
    }

    const draft = { amount, paidBy, participantIds: orderedSelection, splitType, inputs };
    const previewShares = sharesFor( draft );

    const valueSum = Object.values( inputs ).reduce( ( sum, v ) => sum + v, 0 );
    const target = splitType === "percentage" ? 100 : toDollars( amount );
    const remaining = Math.round( ( target - valueSum ) * 100 ) / 100;

    function isValid()
    {
        if ( title.trim() === "" || amount <= 0 || selected.length === 0 )
        {
            return false;
        }

        if ( splitType === "fullAmount" )
        {
            return selected.some( ( id ) => id !== paidBy );
        }

        if ( splitType === "percentage" )
        {
            return Math.round( valueSum * 100 ) === 10000;
        }

        if ( splitType === "exact" )
        {
            return toCents( valueSum ) === amount;
        }

        return true;
    }


    // MARK: - Actions

    /// Pre-fills percent / exact boxes with an even split to start from.
    function refill( type, ids, total )
    {
        const fresh = {};

        if ( type === "percentage" )
        {
            const even = evenSplit( 10000, ids );

            ids.forEach( ( id ) => { fresh[ id ] = String( even[ id ] / 100 ); } );
        }
        else if ( type === "exact" )
        {
            const even = evenSplit( total, ids );

            ids.forEach( ( id ) => { fresh[ id ] = String( even[ id ] / 100 ); } );
        }

        setValues( fresh );
    }

    function chooseSplit( type )
    {
        setSplitType( type );
        refill( type, orderedSelection, amount );
    }

    function toggle( id )
    {
        // In a one-on-one tracker both people are always part of it.
        if ( isFriend )
        {
            return;
        }

        const next = selected.includes( id ) ? selected.filter( ( x ) => x !== id ) : [ ...selected, id ];
        const ordered = members.map( ( m ) => m.id ).filter( ( x ) => next.includes( x ) );

        setSelected( next );
        refill( splitType, ordered, amount );
    }

    async function save()
    {
        setBusy( true );
        setErrorText( "" );

        const expense =
        {
            id: editing ? editing.id : newId(),
            groupId: isFriend ? null : context.group.id,
            title: title.trim(),
            location: location.trim(),
            notes: notes.trim(),
            category,
            amount,
            currency,
            date,
            paidBy,
            splitType,
            isSettlement: false,
            shares: previewShares,
            inputs: usesValues ? inputs : {}
        };

        try
        {
            await store.saveExpense( expense, !editing );
            onClose();
        }
        catch ( problem )
        {
            setErrorText( friendlyError( problem ) );
            setBusy( false );
        }
    }


    async function remove()
    {
        if ( !confirm( "Delete this expense?" ) )
        {
            return;
        }

        setBusy( true );

        try
        {
            await store.deleteExpense( editing.id );
            onClose();
        }
        catch ( problem )
        {
            setErrorText( friendlyError( problem ) );
            setBusy( false );
        }
    }


    // MARK: - Screen

    return html`
        <${ Modal } title=${ editing ? "Edit Expense" : "New Expense" } onClose=${ onClose }
                   confirmLabel="Save" confirmDisabled=${ !isValid() || busy } onConfirm=${ save }>

            <${ Section } title="Details" icon="receipt">
                <input class="field" placeholder="What was it for?" value=${ title }
                       onInput=${ ( e ) => setTitle( e.target.value ) } />
                <input class="field" placeholder="Location (optional)" value=${ location }
                       onInput=${ ( e ) => setLocation( e.target.value ) } />
                <input class="field" type="date" value=${ date }
                       onInput=${ ( e ) => setDate( e.target.value ) } />
                <input class="field" placeholder="Notes (optional)" value=${ notes }
                       onInput=${ ( e ) => setNotes( e.target.value ) } />
            <//>

            <${ Section } title="Category" icon="receipt">
                <div class="chips">
                    ${ CATEGORIES.map( ( item ) => html`
                        <button key=${ item.id } type="button" class=${ "chip " + ( categoryOf( category ).id === item.id ? "on" : "" ) }
                                onClick=${ () => setCategory( item.id ) }>${ item.icon } ${ item.name }</button>` ) }
                </div>
            <//>

            <${ Section } title="Amount" icon="swap">
                <div class="row">
                    <input class="field big grow" inputmode="decimal" placeholder="0.00" value=${ amountText }
                           onInput=${ ( e ) => setAmountText( e.target.value ) } />
                    <${ CurrencySelect } value=${ currency } onChange=${ setCurrency } />
                </div>
            <//>

            <${ Section } title="Paid by" icon="person">
                <div class="chips">
                    ${ members.map( ( person ) => html`
                        <button key=${ person.id } type="button"
                                class=${ "chip " + ( paidBy === person.id ? "on" : "" ) }
                                onClick=${ () => setPaidBy( person.id ) }>
                            ${ person.name }
                        </button>` ) }
                </div>
            <//>

            <${ Section } title="How to split" icon="swap">
                <${ SegControl } options=${ SPLIT_TYPES } value=${ splitType } onChange=${ chooseSplit } />
                <div class="caption">${ describeSplit( splitType, paidBy, store.meId, ( id ) => store.personOf( id ).name ) }</div>
            <//>

            <${ Section } title=${ isFriend ? "Breakdown" : "Split between" } icon="users">
                ${ members.map( ( person ) =>
                {
                    const isSelected = selected.includes( person.id );

                    return html`
                        <div key=${ person.id } class=${ "member-row " + ( isFriend ? "" : "selectable" ) }
                             onClick=${ () => toggle( person.id ) }>
                            ${ isFriend ? null : html`<span class=${ "tick " + ( isSelected ? "on" : "" ) }>${ isSelected ? html`<${ Icon } name="check" />` : null }</span>` }
                            <${ Avatar } person=${ person } size=${ 34 } />
                            <span class="grow">${ person.name }</span>
                            ${ isSelected && usesValues
                                ? html`<input class="field narrow" inputmode="decimal"
                                              placeholder=${ splitType === "percentage" ? "%" : "0.00" }
                                              value=${ values[ person.id ] || "" }
                                              onClick=${ ( e ) => e.stopPropagation() }
                                              onInput=${ ( e ) => setValues( { ...values, [ person.id ]: e.target.value } ) } />`
                                : null }
                            ${ isSelected && previewShares[ person.id ] !== undefined
                                ? html`<span class="muted" style=${ { fontWeight: 600, minWidth: "64px", textAlign: "right" } }>${ formatMoney( previewShares[ person.id ], currency ) }</span>`
                                : null }
                        </div>`;
                } ) }

                ${ usesValues
                    ? html`<div class=${ remaining === 0 ? "ok-text" : "error-text" }>
                               ${ remaining === 0 ? "Adds up perfectly" : `${ remaining }${ splitType === "percentage" ? "%" : "" } left to assign` }
                           </div>`
                    : null }
            <//>

            ${ errorText ? html`<div class="error-text">${ errorText }</div>` : null }

            ${ editing ? html`<button class="btn glassy danger" type="button" disabled=${ busy } onClick=${ remove }>Delete expense</button>` : null }
        <//>`;
}
