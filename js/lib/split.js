//
//  split.js
//  FairShare web
//
//  Pure math: turns an expense into "how much does each person owe".
//  Same rules as the iPhone app's SplitCalculator.swift.
//
//  An expense draft looks like:
//    {
//      amount: 1000,                    // cents
//      paidBy: "id",
//      participantIds: [ "id", ... ],
//      splitType: "equal" | "percentage" | "exact" | "fullAmount",
//      inputs: { id: number }           // percentages, or dollars for "exact"
//    }
//

import { toCents } from "./money.js";


export const SPLIT_TYPES =
[
    { id: "equal",      label: "Equal" },
    { id: "percentage", label: "Percent" },
    { id: "exact",      label: "Exact" },
    { id: "fullAmount", label: "Full" }
];


/// Splits a total evenly. Leftover cents go to the first people in the list,
/// so the shares always add up to exactly the total.
export function evenSplit( totalCents, ids )
{
    const result = {};

    if ( ids.length === 0 )
    {
        return result;
    }

    const base = Math.floor( totalCents / ids.length );
    const leftover = totalCents - base * ids.length;

    ids.forEach( ( id, index ) =>
    {
        result[ id ] = base + ( index < leftover ? 1 : 0 );
    } );

    return result;
}


/// How much each participant owes, in cents: { id: cents }
export function sharesFor( draft )
{
    const total = draft.amount;
    const ids = draft.participantIds;
    const inputs = draft.inputs || {};

    if ( draft.splitType === "equal" )
    {
        return evenSplit( total, ids );
    }

    if ( draft.splitType === "fullAmount" )
    {
        // Everyone except the payer owes the whole amount, split evenly.
        const owers = ids.filter( ( id ) => id !== draft.paidBy );

        return evenSplit( total, owers.length > 0 ? owers : ids );
    }

    if ( draft.splitType === "percentage" )
    {
        const result = {};
        let running = 0;

        for ( const id of ids )
        {
            const share = Math.round( total * ( Number( inputs[ id ] ) || 0 ) / 100 );

            result[ id ] = share;
            running += share;
        }

        // Push any rounding difference onto the first person.
        if ( ids.length > 0 && running !== total )
        {
            result[ ids[ 0 ] ] += total - running;
        }

        return result;
    }

    // "exact": the typed values are dollar amounts.
    const result = {};

    for ( const id of ids )
    {
        result[ id ] = toCents( Number( inputs[ id ] ) || 0 );
    }

    return result;
}
