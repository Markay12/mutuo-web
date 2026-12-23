//
//  GroupsPage.js
//  Mutuo web
//
//  Tab 2: your groups, each with your balance in it.
//

import { html, useState } from "../lib/ui.js";
import { Icon, EmptyState, BalanceLabel, groupTint } from "../components/common.js";
import { GroupModal } from "../components/GroupModal.js";
import { useStore } from "../state/store.js";
import { netBalances } from "../lib/balances.js";


export function GroupsPage()
{
    const store = useStore();
    const [ showNew, setShowNew ] = useState( false );

    return html`
        <div class="stack">
            <div class="topbar">
                <h1 class="page-title grow">Groups</h1>
                <button class="icon-btn" type="button" aria-label="New group" onClick=${ () => setShowNew( true ) }>
                    <${ Icon } name="plus" />
                </button>
            </div>

            ${ store.groups.length === 0
                ? html`<${ EmptyState } icon="grid" title="No groups yet" message="Create a group for a trip, a house or a night out." />`
                : store.groups.map( ( group ) =>
                {
                    const mine = ( netBalances( store.expenses, group.id )[ store.meId ] ) || {};

                    return html`
                        <a key=${ group.id } class="glass row-card" href=${ "#/groups/" + group.id }>
                            <span class="emoji-badge" style=${ groupTint( group ) }>${ group.emoji }</span>
                            <div class="grow">
                                <div class="row-title">${ group.name }</div>
                                <div class="caption">${ group.memberIds.length } members</div>
                            </div>
                            <${ BalanceLabel } balances=${ mine } positiveText="you are owed" negativeText="you owe" />
                        </a>`;
                } ) }

            ${ showNew ? html`<${ GroupModal } onClose=${ () => setShowNew( false ) } />` : null }
        </div>`;
}
