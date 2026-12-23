//
//  tests.js
//  Mutuo web
//
//  A tiny test runner (no tools needed) for the money math, passwords and cropping.
//  These mirror the iPhone app's tests so both stay in agreement.
//

import { evenSplit, sharesFor } from "../lib/split.js";
import { simplifyDebts, groupTransfers } from "../lib/debts.js";
import { balancesWithFriend, netBalances, myNet, overallBalances } from "../lib/balances.js";
import { parseMoney, toCents } from "../lib/money.js";
import { passwordProblem } from "../lib/passwords.js";
import { startCrop, moveCrop, zoomCrop, pixelRect } from "../lib/crop.js";


// MARK: - Mini test harness

let passed = 0;
let failed = 0;
const resultsBox = document.getElementById( "results" );

function report( name, error )
{
    const line = document.createElement( "div" );

    if ( error )
    {
        failed++;
        line.className = "fail";
        line.textContent = "FAIL  " + name + "  -  " + error.message;
    }
    else
    {
        passed++;
        line.className = "pass";
        line.textContent = "pass  " + name;
    }

    resultsBox.appendChild( line );
}

function test( name, body )
{
    try
    {
        body();
        report( name );
    }
    catch ( error )
    {
        report( name, error );
    }
}

function equal( actual, expected )
{
    const a = JSON.stringify( actual );
    const b = JSON.stringify( expected );

    if ( a !== b )
    {
        throw new Error( "expected " + b + " but got " + a );
    }
}


// MARK: - Fixtures

const ME = "me";
const PAL = "pal";
const OTHER = "other";

/// Builds an expense the way the app stores it (amounts in cents).
function makeExpense( amount, splitType, ids, paidBy = ME, inputs = {}, extra = {} )
{
    const draft = { amount, paidBy, participantIds: ids, splitType, inputs };

    return { ...draft, currency: "USD", date: "2026-01-01", groupId: null, shares: sharesFor( draft ), ...extra };
}


// MARK: - Split math

test( "equal split adds up with leftover cents", () =>
{
    const shares = sharesFor( { amount: 1000, paidBy: ME, participantIds: [ ME, PAL, OTHER ], splitType: "equal" } );

    equal( shares, { me: 334, pal: 333, other: 333 } );
    equal( Object.values( shares ).reduce( ( a, b ) => a + b, 0 ), 1000 );
} );

test( "percentage split", () =>
{
    const shares = sharesFor( { amount: 20000, paidBy: ME, participantIds: [ ME, PAL ], splitType: "percentage", inputs: { me: 25, pal: 75 } } );

    equal( shares, { me: 5000, pal: 15000 } );
} );

test( "percentage rounding difference goes to the first person", () =>
{
    const shares = sharesFor( { amount: 1000, paidBy: ME, participantIds: [ ME, PAL, OTHER ], splitType: "percentage", inputs: { me: 33.33, pal: 33.33, other: 33.34 } } );

    equal( Object.values( shares ).reduce( ( a, b ) => a + b, 0 ), 1000 );
} );

test( "exact split uses typed dollar amounts", () =>
{
    const shares = sharesFor( { amount: 1000, paidBy: ME, participantIds: [ ME, PAL ], splitType: "exact", inputs: { me: 2.5, pal: 7.5 } } );

    equal( shares, { me: 250, pal: 750 } );
} );

test( "full amount charges everyone but the payer", () =>
{
    const shares = sharesFor( { amount: 6000, paidBy: ME, participantIds: [ ME, PAL ], splitType: "fullAmount" } );

    equal( shares, { pal: 6000 } );
} );

test( "evenSplit with no people is empty", () =>
{
    equal( evenSplit( 500, [] ), {} );
} );


// MARK: - Balances

test( "friend balance follows who paid", () =>
{
    const expenses =
    [
        makeExpense( 10000, "equal", [ ME, PAL ] ),                // you paid: pal owes 50
        makeExpense( 3000, "fullAmount", [ ME, PAL ], PAL )        // pal paid: you owe 30
    ];

    equal( balancesWithFriend( expenses, PAL, ME ), { USD: 2000 } );
} );

test( "a settlement clears the balance", () =>
{
    const expenses =
    [
        makeExpense( 10000, "equal", [ ME, PAL ] ),
        makeExpense( 5000, "exact", [ ME ], PAL, { me: 50 }, { isSettlement: true } )   // pal pays you back 50
    ];

    equal( balancesWithFriend( expenses, PAL, ME ), {} );
} );

test( "overall totals split owed and owing", () =>
{
    const expenses =
    [
        makeExpense( 10000, "equal", [ ME, PAL ] ),                // pal owes you 50
        makeExpense( 3000, "fullAmount", [ ME, OTHER ], OTHER )    // you owe other 30
    ];

    equal( overallBalances( expenses, [ PAL, OTHER ], ME ), { owedToYou: { USD: 5000 }, youOwe: { USD: 3000 } } );
} );

test( "group net balances add up to zero", () =>
{
    const expenses =
    [
        makeExpense( 9000, "equal", [ ME, PAL, OTHER ], ME, {}, { groupId: "g" } ),
        makeExpense( 3000, "equal", [ ME, PAL, OTHER ], PAL, {}, { groupId: "g" } )
    ];

    const nets = netBalances( expenses, "g" );
    const total = Object.values( nets ).reduce( ( sum, perCurrency ) => sum + ( perCurrency.USD || 0 ), 0 );

    equal( total, 0 );
} );

test( "myNet is what you paid minus your share", () =>
{
    equal( myNet( makeExpense( 4500, "equal", [ ME, PAL, OTHER ] ), ME ), 3000 );
    equal( myNet( makeExpense( 4500, "equal", [ ME, PAL, OTHER ], PAL ), ME ), -1500 );
} );


// MARK: - Who pays whom

test( "who pays whom settles everyone with few payments", () =>
{
    const transfers = simplifyDebts( { a: -3000, b: 1000, c: 2000 }, "USD" );

    equal( transfers.length, 2 );
    equal( transfers.every( ( t ) => t.from === "a" ), true );
    equal( transfers.reduce( ( sum, t ) => sum + t.amount, 0 ), 3000 );
    equal( transfers.find( ( t ) => t.to === "c" ).amount, 2000 );
} );

test( "who pays whom is empty when settled", () =>
{
    equal( simplifyDebts( { a: 0, b: 0 }, "USD" ), [] );
} );

test( "group transfers handle each currency separately", () =>
{
    const transfers = groupTransfers( { a: { USD: -500, EUR: 200 }, b: { USD: 500, EUR: -200 } } );

    equal( transfers.length, 2 );
    equal( transfers.find( ( t ) => t.currency === "EUR" ).from, "b" );
} );


// MARK: - Money parsing

test( "parseMoney understands decimals and commas", () =>
{
    equal( parseMoney( "12.50" ), 1250 );
    equal( parseMoney( "12,5" ), 1250 );
    equal( parseMoney( "abc" ), 0 );
    equal( parseMoney( "" ), 0 );
} );

test( "toCents avoids floating point errors", () =>
{
    equal( toCents( 0.1 + 0.2 ), 30 );
    equal( toCents( 19.99 ), 1999 );
} );


// MARK: - Passwords

const me = { email: "jordan.lee@example.com", username: "jordanl" };

test( "weak passwords are refused", () =>
{
    for ( const weak of [ "", "short1!", "ninechars", "1234567890", "aaaaaaaaaaaa", "Password123!", "qwertyuiop",
                          "mutuo-2026-!!", "xx-JordanL-99", "jordan.lee-rocks", "é".repeat( 5 ) + "abcd".repeat( 17 ) ] )
    {
        equal( passwordProblem( weak, me ) !== null, true );
    }
} );

test( "strong passwords are accepted without forced symbols", () =>
{
    for ( const strong of [ "correct horse battery", "tR7#kq9!vMz2", "passwordless-otter-lamp", "ünïcödé-wörds" ] )
    {
        equal( passwordProblem( strong, me ), null );
    }
} );


// MARK: - Photo cropping

test( "a new crop is the centered square", () =>
{
    const rect = pixelRect( startCrop( 800, 400, 200 ) );

    equal( rect.x, 200 );
    equal( rect.y, 0 );
    equal( rect.length, 400 );
} );

test( "the photo can't be dragged past its edges", () =>
{
    const crop = moveCrop( startCrop( 800, 400, 200 ), 9999, 9999 );

    equal( pixelRect( crop ).x, 0 );
    equal( pixelRect( crop ).y, 0 );
    equal( pixelRect( moveCrop( crop, -9999, 0 ) ).x, 400 );
} );

test( "zooming keeps the middle and stays inside the photo", () =>
{
    const zoomed = zoomCrop( moveCrop( startCrop( 800, 400, 200 ), 50, 0 ), 2 );
    const rect = pixelRect( zoomed );

    equal( rect.length, 200 );
    equal( rect.x + rect.length / 2, 300 );
    equal( pixelRect( zoomCrop( moveCrop( zoomed, 9999, 9999 ), 0.1 ) ).length, 400 );
    equal( pixelRect( zoomCrop( moveCrop( zoomed, 9999, 9999 ), 0.1 ) ).y, 0 );
} );


// MARK: - Summary

const summary = document.getElementById( "summary" );

summary.textContent = passed + " passed, " + failed + " failed";
summary.className = failed === 0 ? "pass" : "fail";
document.title = ( failed === 0 ? "PASS " : "FAIL " ) + passed + "/" + ( passed + failed );
