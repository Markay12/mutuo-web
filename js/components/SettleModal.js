//
//  SettleModal.js
//  Mutuo web
//
//  Records a payment that clears (part of) a debt.
//  A settlement is stored as an expense: "payer paid, receiver's share is the whole amount".
//

import { html, useState } from "../lib/ui.js";
import { Modal, Section, CurrencySelect } from "./common.js";
import { useStore } from "../state/store.js";
import { useSettings } from "../state/settings.js";
import { friendlyError } from "../state/auth.js";
import { parseMoney, toDollars } from "../lib/money.js";
import { newId } from "../lib/id.js";


function todayString()
{
    const now = new Date();

    return `${ now.getFullYear() }-${ String( now.getMonth() + 1 ).padStart( 2, "0" ) }-${ String( now.getDate() ).padStart( 2, "0" ) }`;
}


/// members: [ Person ].  suggestion (optional): { payerId, receiverId, currency, amount (cents) }
export function SettleModal( { members, groupId, suggestion, onClose } )
{
    const store = useStore();
    const settings = useSettings();

    const firstOther = members.find( ( m ) => m.id !== store.meId );

    const [ payerId, setPayerId ] = useState( suggestion ? suggestion.payerId : store.meId );
    const [ receiverId, setReceiverId ] = useState( suggestion ? suggestion.receiverId : ( firstOther ? firstOther.id : store.meId ) );
    const [ amountText, setAmountText ] = useState( suggestion ? toDollars( suggestion.amount ).toFixed( 2 ) : "" );
    const [ currency, setCurrency ] = useState( suggestion ? suggestion.currency : settings.currency );
    const [ busy, setBusy ] = useState( false );
    const [ errorText, setErrorText ] = useState( "" );

    const amount = parseMoney( amountText );
    const isValid = payerId !== receiverId && amount > 0;

    async function save()
    {
        setBusy( true );
        setErrorText( "" );

        const expense =
        {
            id: newId(),
            groupId: groupId || null,
            title: "Settlement",
            location: "",
            notes: "",
            amount,
            currency,
            date: todayString(),
            paidBy: payerId,
            splitType: "exact",
            isSettlement: true,
            shares: { [ receiverId ]: amount },
            inputs: { [ receiverId ]: toDollars( amount ) }
        };

        try
        {
            await store.saveExpense( expense, true );
            onClose();
        }
        catch ( problem )
        {
            setErrorText( friendlyError( problem ) );
            setBusy( false );
        }
    }

    function personSelect( value, onChange )
    {
        return html`
            <select class="field" value=${ value } onChange=${ ( e ) => onChange( e.target.value ) }>
                ${ members.map( ( person ) => html`<option key=${ person.id } value=${ person.id }>${ person.name }</option>` ) }
            </select>`;
    }

    return html`
        <${ Modal } title="Settle Up" onClose=${ onClose } confirmLabel="Save" confirmDisabled=${ !isValid || busy } onConfirm=${ save }>
            <${ Section } title="Who paid whom" icon="swap">
                <div class="row"><span style=${ { width: "48px" } }>From</span>${ personSelect( payerId, setPayerId ) }</div>
                <div class="row"><span style=${ { width: "48px" } }>To</span>${ personSelect( receiverId, setReceiverId ) }</div>
            <//>

            <${ Section } title="Amount" icon="swap">
                <div class="row">
                    <input class="field big grow" inputmode="decimal" placeholder="0.00" value=${ amountText }
                           onInput=${ ( e ) => setAmountText( e.target.value ) } />
                    <${ CurrencySelect } value=${ currency } onChange=${ setCurrency } />
                </div>
            <//>

            ${ errorText ? html`<div class="error-text">${ errorText }</div>` : null }
        <//>`;
}
