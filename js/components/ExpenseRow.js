//
//  ExpenseRow.js
//  Mutuo web
//
//  One line in an expense list.
//

import { html } from "../lib/ui.js";
import { Icon } from "./common.js";
import { useStore } from "../state/store.js";
import { formatMoney } from "../lib/money.js";
import { categoryOf } from "../lib/categories.js";


/// "Nov 3, 2026" from "2026-11-03"
export function prettyDate( dateString )
{
    return new Date( dateString + "T00:00:00" ).toLocaleDateString( undefined, { month: "short", day: "numeric", year: "numeric" } );
}


/// delta: what this expense does to YOUR balance (positive: you lent, negative: you owe).
export function ExpenseRow( { expense, delta, onClick } )
{
    const store = useStore();

    const category = categoryOf( expense.category );

    // The category's emoji, or a plain symbol for settlements and uncategorized expenses
    const icon = expense.isSettlement || category.id === "other"
        ? html`<${ Icon } name=${ expense.isSettlement ? "swap" : "receipt" } />`
        : html`<span role="img" aria-label=${ category.name } style=${ { fontSize: "22px" } }>${ category.icon }</span>`;

    const parts = [ expense.isSettlement ? `${ store.personOf( expense.paidBy ).name } paid` : `Paid by ${ store.personOf( expense.paidBy ).name }` ];

    if ( expense.location )
    {
        parts.push( expense.location );
    }

    parts.push( prettyDate( expense.date ) );

    let deltaView = html`<div class="caption">not involved</div>`;

    if ( delta > 0 )
    {
        deltaView = html`<div class="caption pos">you lent ${ formatMoney( delta, expense.currency ) }</div>`;
    }
    else if ( delta < 0 )
    {
        deltaView = html`<div class="caption neg">you owe ${ formatMoney( -delta, expense.currency ) }</div>`;
    }

    return html`
        <button class="glass row-card" type="button" onClick=${ onClick }>
            <span style=${ { color: "var(--accent)", width: "34px" } }>${ icon }</span>
            <div class="grow">
                <div class="row-title">${ expense.isSettlement ? "Settled up" : expense.title }</div>
                <div class="caption">${ parts.join( " · " ) }</div>
            </div>
            <div class="amount">
                <div class="value">${ formatMoney( expense.amount, expense.currency ) }</div>
                ${ deltaView }
            </div>
        </button>`;
}
