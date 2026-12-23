//
//  GroupDetailPage.js
//  Mutuo web
//
//  One group: your balance, member balances, "who pays whom", and expense history.
//

import { html, useState } from "../lib/ui.js";
import { Icon, Avatar, Section, EmptyState, BalanceLabel, groupTint } from "../components/common.js";
import { ExpenseRow } from "../components/ExpenseRow.js";
import { ExpenseModal } from "../components/ExpenseModal.js";
import { SettleModal } from "../components/SettleModal.js";
import { GroupModal } from "../components/GroupModal.js";
import { useStore } from "../state/store.js";
import { netBalances, expensesInGroup, myNet } from "../lib/balances.js";
import { groupTransfers } from "../lib/debts.js";
import { formatMoney } from "../lib/money.js";
import { go } from "../lib/router.js";


export function GroupDetailPage( { groupId } )
{
    const store = useStore();

    const [ showAdd, setShowAdd ] = useState( false );
    const [ settle, setSettle ] = useState( null );          // null = closed, otherwise { suggestion }
    const [ showEdit, setShowEdit ] = useState( false );
    const [ editing, setEditing ] = useState( null );

    const group = store.groups.find( ( g ) => g.id === groupId );

    if ( !group )
    {
        return html`<div class="loading">${ store.loaded ? html`<a class="link" href="#/groups">Back to groups</a>` : "Loading..." }</div>`;
    }

    const nets = netBalances( store.expenses, group.id );
    const expenses = expensesInGroup( store.expenses, group.id );
    const transfers = groupTransfers( nets );
    const members = group.memberIds.map( store.personOf );
    const isOwner = group.createdBy === store.meId;


    async function deleteGroup()
    {
        if ( !confirm( `Delete ${ group.name } and all of its expenses?` ) )
        {
            return;
        }

        await store.deleteGroup( group.id );
        go( "/groups" );
    }

    function open( expense )
    {
        if ( expense.createdBy === store.meId && !expense.isSettlement )
        {
            setEditing( expense );
        }
    }


    return html`
        <div class="stack">
            <div class="topbar">
                <a class="icon-btn" href="#/groups" aria-label="Back"><${ Icon } name="back" /></a>
                <div class="title">${ group.name }</div>
                <span style=${ { width: "44px" } }></span>
            </div>

            <div class="glass hero stack" style=${ { alignItems: "center" } }>
                <div class="emoji-badge" style=${ { ...groupTint( group ), width: "84px", height: "84px", fontSize: "48px" } }>${ group.emoji }</div>
                <div class="big">
                    <${ BalanceLabel } balances=${ nets[ store.meId ] || {} } positiveText="You are owed" negativeText="You owe" align="center" />
                </div>
            </div>

            <div class="row">
                <button class="btn accent" type="button" onClick=${ () => setShowAdd( true ) }>Add Expense</button>
                <button class="btn glassy" type="button" onClick=${ () => setSettle( { suggestion: null } ) }>Settle Up</button>
            </div>

            <${ Section } title="Balances" icon="users">
                ${ members.map( ( person ) => html`
                    <div key=${ person.id } class="row">
                        <${ Avatar } person=${ person } size=${ 34 } />
                        <span class="grow">${ person.name }</span>
                        <${ BalanceLabel } balances=${ nets[ person.id ] || {} } positiveText="gets back" negativeText="owes" />
                    </div>` ) }
            <//>

            ${ transfers.length > 0 ? html`
                <${ Section } title="Who pays whom" icon="swap">
                    ${ transfers.map( ( t, index ) => html`
                        <button key=${ index } class="pay-row" type="button"
                                onClick=${ () => setSettle( { suggestion: { payerId: t.from, receiverId: t.to, currency: t.currency, amount: t.amount } } ) }>
                            <span>${ store.personOf( t.from ).name }</span>
                            <span class="muted" style=${ { width: "18px", display: "inline-block" } }><${ Icon } name="arrow" /></span>
                            <span>${ store.personOf( t.to ).name }</span>
                            <span class="grow"></span>
                            <strong>${ formatMoney( t.amount, t.currency ) }</strong>
                        </button>` ) }
                    <div class="caption">Click a payment to record it as settled.</div>
                <//>` : null }

            <h3 class="section-title" style=${ { margin: "6px 4px 0" } }>Expenses</h3>

            ${ expenses.length === 0
                ? html`<${ EmptyState } icon="receipt" title="No expenses yet" message=${ "Add the first expense for " + group.name + "." } />`
                : expenses.map( ( expense ) => html`
                    <${ ExpenseRow } key=${ expense.id } expense=${ expense } delta=${ myNet( expense, store.meId ) }
                                     onClick=${ () => open( expense ) } />` ) }

            ${ isOwner ? html`
                <div class="row">
                    <button class="btn glassy" type="button" onClick=${ () => setShowEdit( true ) }>Edit group</button>
                    <button class="btn glassy danger" type="button" onClick=${ deleteGroup }>Delete group</button>
                </div>` : null }

            ${ showAdd ? html`<${ ExpenseModal } context=${ { type: "group", group } } onClose=${ () => setShowAdd( false ) } />` : null }
            ${ settle ? html`<${ SettleModal } members=${ members } groupId=${ group.id } suggestion=${ settle.suggestion } onClose=${ () => setSettle( null ) } />` : null }
            ${ showEdit ? html`<${ GroupModal } editing=${ group } onClose=${ () => setShowEdit( false ) } />` : null }
            ${ editing ? html`<${ ExpenseModal } context=${ { type: "group", group } } editing=${ editing } onClose=${ () => setEditing( null ) } />` : null }
        </div>`;
}
