//
//  balances.js
//  FairShare web
//
//  Works out who owes whom from a list of expenses.
//  Sign rule used everywhere: POSITIVE = someone owes YOU / is owed money,
//  NEGATIVE = you owe / they owe money. Everything is per currency, in cents.
//
//  An expense (see split.js) also carries a saved result:
//    shares: { personId: cents }   what each person owes
//

/// Adds `value` to totals[ key ].
function add( totals, key, value )
{
    totals[ key ] = ( totals[ key ] || 0 ) + value;
}

/// Removes zero entries.
function nonZero( totals )
{
    const result = {};

    for ( const key of Object.keys( totals ) )
    {
        if ( totals[ key ] !== 0 )
        {
            result[ key ] = totals[ key ];
        }
    }

    return result;
}


// MARK: - Friend balances

/// How much `friendId` owes YOU for one expense (negative: you owe them).
export function deltaWithFriend( expense, friendId, meId )
{
    const shares = expense.shares;

    if ( expense.paidBy === meId && friendId in shares )
    {
        return shares[ friendId ];
    }

    if ( expense.paidBy === friendId && meId in shares )
    {
        return -shares[ meId ];
    }

    return 0;
}

/// Every expense where you and this friend owe each other something, newest first.
export function sharedExpenses( expenses, friendId, meId )
{
    return expenses
        .filter( ( e ) =>
            ( e.paidBy === meId && friendId in e.shares ) ||
            ( e.paidBy === friendId && meId in e.shares ) )
        .sort( ( a, b ) => ( a.date < b.date ? 1 : -1 ) );
}

/// Running balance with a friend: { currency: cents }
export function balancesWithFriend( expenses, friendId, meId )
{
    const totals = {};

    for ( const expense of expenses )
    {
        const value = deltaWithFriend( expense, friendId, meId );

        if ( value !== 0 )
        {
            add( totals, expense.currency, value );
        }
    }

    return nonZero( totals );
}

/// Totals across all friends: { owedToYou: {cur: cents}, youOwe: {cur: cents} }
export function overallBalances( expenses, friendIds, meId )
{
    const owedToYou = {};
    const youOwe = {};

    for ( const friendId of friendIds )
    {
        const balances = balancesWithFriend( expenses, friendId, meId );

        for ( const code of Object.keys( balances ) )
        {
            if ( balances[ code ] > 0 )
            {
                add( owedToYou, code, balances[ code ] );
            }
            else
            {
                add( youOwe, code, -balances[ code ] );
            }
        }
    }

    return { owedToYou, youOwe };
}


// MARK: - Group balances

export function expensesInGroup( expenses, groupId )
{
    return expenses
        .filter( ( e ) => e.groupId === groupId )
        .sort( ( a, b ) => ( a.date < b.date ? 1 : -1 ) );
}

/// Net position of every member: { personId: { currency: cents } }
export function netBalances( expenses, groupId )
{
    const result = {};

    for ( const expense of expenses )
    {
        if ( expense.groupId !== groupId )
        {
            continue;
        }

        result[ expense.paidBy ] = result[ expense.paidBy ] || {};
        add( result[ expense.paidBy ], expense.currency, expense.amount );

        for ( const id of Object.keys( expense.shares ) )
        {
            result[ id ] = result[ id ] || {};
            add( result[ id ], expense.currency, -expense.shares[ id ] );
        }
    }

    for ( const id of Object.keys( result ) )
    {
        result[ id ] = nonZero( result[ id ] );
    }

    return result;
}

/// What one expense does to YOUR balance (positive: you lent money).
export function myNet( expense, meId )
{
    const paid = expense.paidBy === meId ? expense.amount : 0;

    return paid - ( expense.shares[ meId ] || 0 );
}
