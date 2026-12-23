//
//  demo.js
//  Mutuo web
//
//  A pretend backend that keeps everything in memory. Open the site with
//  ?demo=1 to use it: great for trying the screens with no account.
//  It has the same functions as remote.js. Changes vanish on reload.
//

import { sharesFor } from "../lib/split.js";


/// Date `daysAgo` days back as "YYYY-MM-DD".
function dayString( daysAgo )
{
    const date = new Date( Date.now() - daysAgo * 86400000 );

    return date.toISOString().slice( 0, 10 );
}

function person( id, name, colorIndex, username, isPlaceholder = false )
{
    return { id, name, colorIndex, username, isPlaceholder };
}

/// Builds a finished expense (shares are computed like the real app does).
function expense( fields )
{
    const draft = { inputs: {}, category: "other", location: "", notes: "", isSettlement: false, groupId: null, ...fields };

    return { ...draft, shares: sharesFor( draft ), createdBy: draft.paidBy };
}


export function createDemoApi( me )
{

    // MARK: - Sample data

    const alex = person( "demo-alex", "Alex Rivera", 1, "alex" );
    const jordan = person( "demo-jordan", "Jordan Lee", 2, "jordan" );
    const sam = person( "demo-sam", "Sam Patel", 4, null, true );

    const db =
    {
        people: new Map( [ [ me.id, person( me.id, me.name, 0, "demo" ) ], [ alex.id, alex ], [ jordan.id, jordan ], [ sam.id, sam ] ] ),
        friendIds: [ alex.id, jordan.id, sam.id ],
        incoming: [ person( "demo-casey", "Casey Morgan", 5, "casey" ) ],
        outgoing: [],
        groups: [ { id: "demo-trip", name: "Lisbon Trip", emoji: "✈️", colorIndex: 3, createdBy: me.id, memberIds: [ me.id, alex.id, jordan.id ] } ],
        expenses:
        [
            expense( { id: "e1", title: "Dinner at Nobu", category: "food", location: "Downtown", amount: 9600, currency: "USD", date: dayString( 2 ),
                       paidBy: me.id, participantIds: [ me.id, sam.id ], splitType: "equal" } ),
            expense( { id: "e2", title: "Concert ticket", category: "entertainment", location: "Madison Square", amount: 6000, currency: "USD", date: dayString( 5 ),
                       paidBy: sam.id, participantIds: [ me.id, sam.id ], splitType: "fullAmount" } ),
            expense( { id: "e3", title: "Apartment rental", category: "travel", location: "Alfama", amount: 40000, currency: "EUR", date: dayString( 9 ),
                       paidBy: alex.id, participantIds: [ me.id, alex.id, jordan.id ], splitType: "percentage",
                       inputs: { [ me.id ]: 40, [ alex.id ]: 30, [ jordan.id ]: 30 }, groupId: "demo-trip" } ),
            expense( { id: "e4", title: "Tram tickets", category: "transport", location: "Lisbon", amount: 4500, currency: "EUR", date: dayString( 8 ),
                       paidBy: me.id, participantIds: [ me.id, alex.id, jordan.id ], splitType: "equal", groupId: "demo-trip" } )
        ]
    };

    /// People other users the search can "find".
    const directory = [ person( "demo-casey", "Casey Morgan", 5, "casey" ), person( "demo-morgan", "Morgan Fox", 3, "morgan" ), person( "demo-riley", "Riley Chen", 6, "riley" ) ];


    // MARK: - Loading

    /// Demo photos live only in this tab.
    async function setPhoto( blob )
    {
        db.people.set( me.id, { ...db.people.get( me.id ), photo: blob ? URL.createObjectURL( blob ) : null } );
    }

    async function setColor( colorIndex )
    {
        db.people.set( me.id, { ...db.people.get( me.id ), colorIndex } );
    }

    async function loadSnapshot()
    {
        return {
            people: new Map( db.people ),
            friendIds: [ ...db.friendIds ],
            incoming: [ ...db.incoming ],
            outgoing: [ ...db.outgoing ],
            groups: db.groups.map( ( g ) => ( { ...g, memberIds: [ ...g.memberIds ] } ) ),
            expenses: db.expenses.map( ( e ) => ( { ...e } ) )
        };
    }


    // MARK: - Expenses

    async function saveExpense( item, isNew )
    {
        if ( isNew )
        {
            db.expenses.push( { ...item, createdBy: me.id } );
        }
        else
        {
            db.expenses = db.expenses.map( ( e ) => ( e.id === item.id ? { ...item, createdBy: e.createdBy } : e ) );
        }
    }

    async function deleteExpense( id )
    {
        db.expenses = db.expenses.filter( ( e ) => e.id !== id );
    }


    // MARK: - Groups

    async function createGroup( group )
    {
        db.groups.push( { ...group, createdBy: me.id } );
    }

    async function updateGroup( group )
    {
        db.groups = db.groups.map( ( g ) => ( g.id === group.id ? { ...g, ...group } : g ) );
    }

    async function deleteGroup( id )
    {
        db.groups = db.groups.filter( ( g ) => g.id !== id );
        db.expenses = db.expenses.filter( ( e ) => e.groupId !== id );
    }


    // MARK: - Friends

    async function addPlaceholder( newPerson )
    {
        db.people.set( newPerson.id, { ...newPerson, isPlaceholder: true } );
        db.friendIds.push( newPerson.id );
    }

    async function searchUsers( text )
    {
        const query = text.trim().toLowerCase();

        if ( query.length < 2 )
        {
            return [];
        }

        return directory.filter( ( p ) => p.username.startsWith( query ) );
    }

    async function sendRequest( userId )
    {
        const user = directory.find( ( p ) => p.id === userId );

        db.people.set( user.id, user );
        db.outgoing.push( user );
    }

    async function acceptRequest( userId )
    {
        const user = db.incoming.find( ( p ) => p.id === userId );

        db.incoming = db.incoming.filter( ( p ) => p.id !== userId );
        db.people.set( user.id, user );
        db.friendIds.push( user.id );
    }

    async function removeLink( userId )
    {
        db.incoming = db.incoming.filter( ( p ) => p.id !== userId );
        db.outgoing = db.outgoing.filter( ( p ) => p.id !== userId );
        db.friendIds = db.friendIds.filter( ( id ) => id !== userId );
    }


    return {
        loadSnapshot,
        saveExpense, deleteExpense,
        createGroup, updateGroup, deleteGroup,
        addPlaceholder,
        setPhoto, setColor,
        searchUsers, sendRequest, acceptRequest, removeLink
    };
}
