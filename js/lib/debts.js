//
//  debts.js
//  FairShare web
//
//  "Who pays whom": the fewest payments that settle everyone.
//  Same idea as the iPhone app's DebtSimplifier.swift.
//

/// nets: { personId: cents } for ONE currency (positive = owed, negative = owes).
/// Returns [ { from, to, amount, currency } ], largest first.
export function simplifyDebts( nets, currency )
{
    // Biggest amounts first; ties broken by id so results are always the same.
    function order( a, b )
    {
        if ( a.amount !== b.amount )
        {
            return b.amount - a.amount;
        }

        return a.id < b.id ? -1 : 1;
    }

    const debtors = [];
    const creditors = [];

    for ( const id of Object.keys( nets ) )
    {
        if ( nets[ id ] < 0 )
        {
            debtors.push( { id, amount: -nets[ id ] } );
        }
        else if ( nets[ id ] > 0 )
        {
            creditors.push( { id, amount: nets[ id ] } );
        }
    }

    debtors.sort( order );
    creditors.sort( order );

    const result = [];
    let d = 0;
    let c = 0;

    while ( d < debtors.length && c < creditors.length )
    {
        const amount = Math.min( debtors[ d ].amount, creditors[ c ].amount );

        result.push( { from: debtors[ d ].id, to: creditors[ c ].id, amount, currency } );

        debtors[ d ].amount -= amount;
        creditors[ c ].amount -= amount;

        if ( debtors[ d ].amount === 0 )
        {
            d++;
        }

        if ( creditors[ c ].amount === 0 )
        {
            c++;
        }
    }

    return result;
}

/// Runs simplifyDebts for every currency in a group's net balances.
export function groupTransfers( netsByPerson )
{
    const currencies = new Set();

    for ( const id of Object.keys( netsByPerson ) )
    {
        Object.keys( netsByPerson[ id ] ).forEach( ( code ) => currencies.add( code ) );
    }

    const transfers = [];

    for ( const code of [ ...currencies ].sort() )
    {
        const perCurrency = {};

        for ( const id of Object.keys( netsByPerson ) )
        {
            if ( code in netsByPerson[ id ] )
            {
                perCurrency[ id ] = netsByPerson[ id ][ code ];
            }
        }

        transfers.push( ...simplifyDebts( perCurrency, code ) );
    }

    return transfers;
}
