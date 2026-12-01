//
//  FriendsPage.js
//  FairShare web
//
//  Tab 1: friend requests, overall totals, and every friend with their balance.
//

import { html, useState } from "../lib/ui.js";
import { Icon, Avatar, Section, EmptyState, BalanceLabel } from "../components/common.js";
import { AddFriendModal } from "../components/AddFriendModal.js";
import { useStore } from "../state/store.js";
import { balancesWithFriend, sharedExpenses, overallBalances } from "../lib/balances.js";
import { formatMoney } from "../lib/money.js";


export function FriendsPage()
{
    const store = useStore();
    const [ showAdd, setShowAdd ] = useState( false );

    return html`
        <div class="stack">
            <div class="topbar">
                <h1 class="page-title grow">Friends</h1>
                <button class="icon-btn" type="button" aria-label="Add friend" onClick=${ () => setShowAdd( true ) }>
                    <${ Icon } name="userPlus" />
                </button>
            </div>

            <${ RequestsCard } />

            ${ store.friends.length === 0
                ? html`<${ EmptyState } icon="userPlus" title="No friends yet"
                                       message="Add a friend to start tracking what you owe each other." />`
                : html`
                    <${ SummaryCard } />
                    ${ store.friends.map( ( friend ) => html`<${ FriendRow } key=${ friend.id } friend=${ friend } />` ) }` }

            ${ showAdd ? html`<${ AddFriendModal } onClose=${ () => setShowAdd( false ) } />` : null }
        </div>`;
}


// MARK: - Friend requests

/// Pending requests to accept or decline, and requests you sent that are waiting.
function RequestsCard()
{
    const store = useStore();

    if ( store.incoming.length === 0 && store.outgoing.length === 0 )
    {
        return null;
    }

    return html`
        <${ Section } title="Friend requests" icon="userPlus">
            ${ store.incoming.map( ( user ) => html`
                <div key=${ user.id } class="row">
                    <${ Avatar } person=${ user } size=${ 40 } />
                    <div class="grow">
                        <div class="row-title" style=${ { fontSize: "16px" } }>${ user.name }</div>
                        <div class="caption">@${ user.username }</div>
                    </div>
                    <button class="btn accent small" type="button" onClick=${ () => store.acceptRequest( user.id ) }>Accept</button>
                    <button class="icon-btn" style=${ { width: "36px", height: "36px" } } type="button" aria-label="Decline"
                            onClick=${ () => store.removeLink( user.id ) }><${ Icon } name="close" /></button>
                </div>` ) }

            ${ store.outgoing.map( ( user ) => html`
                <div key=${ user.id } class="row">
                    <span class="caption grow">Waiting for ${ user.name } (@${ user.username })</span>
                    <button class="link" type="button" onClick=${ () => store.removeLink( user.id ) }>Cancel</button>
                </div>` ) }
        <//>`;
}


// MARK: - Totals

/// "You are owed" / "You owe" across all friends.
function SummaryCard()
{
    const store = useStore();
    const totals = overallBalances( store.expenses, store.friends.map( ( f ) => f.id ), store.meId );

    function column( title, amounts, colorClass )
    {
        const codes = Object.keys( amounts ).sort();

        return html`
            <div>
                <div class="caption">${ title }</div>
                ${ codes.length === 0
                    ? html`<div class="big muted">—</div>`
                    : codes.map( ( code ) => html`<div key=${ code } class=${ "big " + colorClass }>${ formatMoney( amounts[ code ], code ) }</div>` ) }
            </div>`;
    }

    return html`
        <div class="glass summary">
            ${ column( "You are owed", totals.owedToYou, "pos" ) }
            ${ column( "You owe", totals.youOwe, "neg" ) }
        </div>`;
}


// MARK: - Row

function FriendRow( { friend } )
{
    const store = useStore();
    const count = sharedExpenses( store.expenses, friend.id, store.meId ).length;
    const expenses = count === 1 ? "1 expense" : `${ count } expenses`;
    const subtitle = friend.username ? `@${ friend.username } · ${ expenses }` : expenses;

    return html`
        <a class="glass row-card" href=${ "#/friends/" + friend.id }>
            <${ Avatar } person=${ friend } size=${ 48 } />
            <div class="grow">
                <div class="row-title">${ friend.name }</div>
                <div class="caption">${ subtitle }</div>
            </div>
            <${ BalanceLabel } balances=${ balancesWithFriend( store.expenses, friend.id, store.meId ) } />
        </a>`;
}
