//
//  FriendDetailPage.js
//  FairShare web
//
//  The individual tracker for one friend: balance, actions, history.
//

import { html, useState } from "../lib/ui.js";
import { Icon, Avatar, EmptyState, BalanceLabel } from "../components/common.js";
import { ExpenseRow } from "../components/ExpenseRow.js";
import { ExpenseModal } from "../components/ExpenseModal.js";
import { SettleModal } from "../components/SettleModal.js";
import { useStore } from "../state/store.js";
import { balancesWithFriend, sharedExpenses, deltaWithFriend } from "../lib/balances.js";
import { go } from "../lib/router.js";


export function FriendDetailPage( { friendId } )
{
    const store = useStore();

    const [ showAdd, setShowAdd ] = useState( false );
    const [ showSettle, setShowSettle ] = useState( false );
    const [ editing, setEditing ] = useState( null );

    const friend = store.friends.find( ( f ) => f.id === friendId );

    if ( !friend )
    {
        // Still loading, or the friend was removed.
        return html`<div class="loading">${ store.loaded ? html`<a class="link" href="#/friends">Back to friends</a>` : "Loading..." }</div>`;
    }

    const balances = balancesWithFriend( store.expenses, friend.id, store.meId );
    const expenses = sharedExpenses( store.expenses, friend.id, store.meId );


    /// Suggests paying off the first outstanding balance.
    function suggestion()
    {
        const code = Object.keys( balances ).sort()[ 0 ];

        if ( !code )
        {
            return null;
        }

        return balances[ code ] > 0
            ? { payerId: friend.id, receiverId: store.meId, currency: code, amount: balances[ code ] }
            : { payerId: store.meId, receiverId: friend.id, currency: code, amount: -balances[ code ] };
    }

    /// Group expenses are edited as group expenses.
    function contextFor( expense )
    {
        const group = expense.groupId ? store.groups.find( ( g ) => g.id === expense.groupId ) : null;

        return group ? { type: "group", group } : { type: "friend", friend };
    }

    async function removeFriend()
    {
        if ( !confirm( `Remove ${ friend.name } as a friend?` ) )
        {
            return;
        }

        await store.removeLink( friend.id );
        go( "/friends" );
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
                <a class="icon-btn" href="#/friends" aria-label="Back"><${ Icon } name="back" /></a>
                <div class="title">${ friend.name }</div>
                <span style=${ { width: "44px" } }></span>
            </div>

            <div class="glass hero stack" style=${ { alignItems: "center" } }>
                <${ Avatar } person=${ friend } size=${ 84 } />
                ${ friend.username ? html`<div class="caption">@${ friend.username }</div>` : html`<div class="caption">Local friend (not on FairShare)</div>` }
                <div class="big">
                    <${ BalanceLabel } balances=${ balances } positiveText=${ friend.name + " owes you" } negativeText=${ "You owe " + friend.name } align="center" />
                </div>
            </div>

            <div class="row">
                <button class="btn accent" type="button" onClick=${ () => setShowAdd( true ) }>Add Expense</button>
                <button class="btn glassy" type="button" onClick=${ () => setShowSettle( true ) }>Settle Up</button>
            </div>

            ${ expenses.length === 0
                ? html`<${ EmptyState } icon="receipt" title="Nothing here yet" message=${ "Add an expense to start tracking with " + friend.name + "." } />`
                : expenses.map( ( expense ) => html`
                    <${ ExpenseRow } key=${ expense.id } expense=${ expense }
                                     delta=${ deltaWithFriend( expense, friend.id, store.meId ) }
                                     onClick=${ () => open( expense ) } />` ) }

            ${ friend.username
                ? html`<button class="btn glassy danger" type="button" onClick=${ removeFriend }>Remove friend</button>`
                : null }

            ${ showAdd ? html`<${ ExpenseModal } context=${ { type: "friend", friend } } onClose=${ () => setShowAdd( false ) } />` : null }
            ${ showSettle ? html`<${ SettleModal } members=${ [ store.personOf( store.meId ), friend ] } groupId=${ null }
                                                  suggestion=${ suggestion() } onClose=${ () => setShowSettle( false ) } />` : null }
            ${ editing ? html`<${ ExpenseModal } context=${ contextFor( editing ) } editing=${ editing } onClose=${ () => setEditing( null ) } />` : null }
        </div>`;
}
