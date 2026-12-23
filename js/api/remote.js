//
//  remote.js
//  Mutuo web
//
//  The REAL backend: reads and writes the Supabase database.
//  Every function here has a twin in demo.js with the same name and shape,
//  so the rest of the site never needs to know which one it is using.
//
//  Shapes used across the site (all money is in cents):
//    Person  { id, name, colorIndex, username|null, isPlaceholder }
//    Group   { id, name, emoji, memberIds[], createdBy }
//    Expense { id, groupId|null, title, location, notes, amount, currency, date,
//              paidBy, splitType, isSettlement, createdBy,
//              shares: { personId: cents }, inputs: { personId: number } }
//

import { supabase } from "../lib/supabase.js";
import { toCents, toDollars } from "../lib/money.js";
import { photoUrl, saveMyPhoto } from "../lib/photos.js";


/// Turns a Supabase { data, error } result into data, or throws the error.
function unwrap( result )
{
    if ( result.error )
    {
        throw new Error( result.error.message );
    }

    return result.data;
}

/// Turns a database row into a Person.
function toPerson( id, name, colorIndex, username, isPlaceholder )
{
    return { id, name, colorIndex: colorIndex || 0, username: username || null, isPlaceholder };
}


/// `me` is { id, name }: the signed-in user.
export function createRemoteApi( me )
{

    // MARK: - Loading everything

    async function loadSnapshot()
    {
        const [ friendRows, peopleRows, groupRows, memberRows, expenseRows ] = await Promise.all( [
            supabase.rpc( "my_friendships" ).then( unwrap ),
            supabase.from( "people" ).select( "*" ).then( unwrap ),
            supabase.from( "groups" ).select( "id, name, emoji, created_by" ).then( unwrap ),
            supabase.from( "group_members" ).select( "group_id, person_id" ).then( unwrap ),
            supabase.from( "expenses" )
                .select( "*, expense_shares ( person_id, share, input_value )" )
                .order( "spent_on", { ascending: false } )
                .then( unwrap )
        ] );

        // Usernames live in a separate table; person id == user id for accounts.
        const ids = new Set( [ ...peopleRows.map( ( r ) => r.id ), ...friendRows.map( ( r ) => r.user_id ) ] );
        const profileRows = ids.size === 0
            ? []
            : await supabase.from( "profiles" ).select( "id, username" ).in( "id", [ ...ids ] ).then( unwrap );

        const usernames = new Map( profileRows.map( ( r ) => [ r.id, r.username ] ) );
        const people = new Map();

        for ( const row of peopleRows )
        {
            people.set( row.id, toPerson( row.id, row.display_name, row.color_index, usernames.get( row.id ), row.owner_id !== null ) );
        }

        for ( const row of friendRows )
        {
            people.set( row.user_id, toPerson( row.user_id, row.display_name, row.color_index, row.username, false ) );
        }

        if ( !people.has( me.id ) )
        {
            people.set( me.id, toPerson( me.id, me.name, 0, null, false ) );
        }

        // Photos: account rows have no owner. (The column is missing until
        // migration 006 has run, so everyone simply shows initials.)
        await Promise.all( peopleRows
            .filter( ( r ) => r.owner_id === null && people.has( r.id ) )
            .map( async ( r ) =>
            {
                people.get( r.id ).photo = await photoUrl( r.id, r.avatar_updated_at );
            } ) );

        // Friends = accepted account friends + placeholders you created.
        const friendIds = [
            ...friendRows.filter( ( r ) => r.status === "accepted" ).map( ( r ) => r.user_id ),
            ...peopleRows.filter( ( r ) => r.owner_id === me.id ).map( ( r ) => r.id )
        ];

        const incoming = friendRows.filter( ( r ) => r.status === "pending" && !r.i_requested ).map( ( r ) => people.get( r.user_id ) );
        const outgoing = friendRows.filter( ( r ) => r.status === "pending" && r.i_requested ).map( ( r ) => people.get( r.user_id ) );

        const groups = groupRows.map( ( g ) => ( {
            id: g.id,
            name: g.name,
            emoji: g.emoji,
            createdBy: g.created_by,
            memberIds: memberRows.filter( ( m ) => m.group_id === g.id ).map( ( m ) => m.person_id )
        } ) );

        const expenses = expenseRows.map( ( row ) =>
        {
            const shares = {};
            const inputs = {};

            for ( const s of row.expense_shares )
            {
                shares[ s.person_id ] = toCents( s.share );

                if ( s.input_value !== null )
                {
                    inputs[ s.person_id ] = Number( s.input_value );
                }
            }

            return {
                id: row.id,
                groupId: row.group_id,
                title: row.title,
                location: row.location,
                notes: row.notes,
                amount: toCents( row.amount ),
                currency: row.currency_code,
                date: row.spent_on,
                paidBy: row.paid_by,
                splitType: row.split_type,
                isSettlement: row.is_settlement,
                createdBy: row.created_by,
                shares,
                inputs
            };
        } );

        return { people, friendIds, incoming, outgoing, groups, expenses };
    }


    // MARK: - Expenses

    /// Creates or updates an expense and replaces its shares.
    async function saveExpense( expense, isNew )
    {
        const row =
        {
            id: expense.id,
            group_id: expense.groupId,
            title: expense.title,
            location: expense.location,
            notes: expense.notes,
            amount: toDollars( expense.amount ),
            currency_code: expense.currency,
            spent_on: expense.date,
            paid_by: expense.paidBy,
            split_type: expense.splitType,
            is_settlement: expense.isSettlement
        };

        if ( isNew )
        {
            unwrap( await supabase.from( "expenses" ).insert( { ...row, created_by: me.id } ) );
        }
        else
        {
            unwrap( await supabase.from( "expenses" ).update( row ).eq( "id", expense.id ) );
            unwrap( await supabase.from( "expense_shares" ).delete().eq( "expense_id", expense.id ) );
        }

        const shareRows = Object.keys( expense.shares ).map( ( personId ) => ( {
            expense_id: expense.id,
            person_id: personId,
            share: toDollars( expense.shares[ personId ] ),
            input_value: expense.inputs[ personId ] ?? null
        } ) );

        if ( shareRows.length > 0 )
        {
            unwrap( await supabase.from( "expense_shares" ).insert( shareRows ) );
        }
    }

    async function deleteExpense( id )
    {
        unwrap( await supabase.from( "expenses" ).delete().eq( "id", id ) );
    }


    // MARK: - Groups

    async function createGroup( group )
    {
        unwrap( await supabase.from( "groups" ).insert( {
            id: group.id, name: group.name, emoji: group.emoji, created_by: me.id
        } ) );

        const members = group.memberIds.map( ( personId ) => ( {
            group_id: group.id,
            person_id: personId,
            role: personId === me.id ? "admin" : "member"
        } ) );

        unwrap( await supabase.from( "group_members" ).insert( members ) );
    }

    /// `previousMemberIds` lets us add or remove only the people who changed.
    async function updateGroup( group, previousMemberIds )
    {
        unwrap( await supabase.from( "groups" ).update( { name: group.name, emoji: group.emoji } ).eq( "id", group.id ) );

        const removed = previousMemberIds.filter( ( id ) => !group.memberIds.includes( id ) );
        const added = group.memberIds.filter( ( id ) => !previousMemberIds.includes( id ) );

        if ( removed.length > 0 )
        {
            unwrap( await supabase.from( "group_members" ).delete().eq( "group_id", group.id ).in( "person_id", removed ) );
        }

        if ( added.length > 0 )
        {
            const rows = added.map( ( personId ) => ( { group_id: group.id, person_id: personId, role: "member" } ) );

            unwrap( await supabase.from( "group_members" ).insert( rows ) );
        }
    }

    async function deleteGroup( id )
    {
        unwrap( await supabase.from( "groups" ).delete().eq( "id", id ) );
    }


    // MARK: - Profile photo

    /// `blob` is a small JPEG, or null to remove your photo.
    async function setPhoto( blob )
    {
        await saveMyPhoto( me.id, blob );
    }

    /// The color behind your initials when you have no photo.
    async function setColor( colorIndex )
    {
        unwrap( await supabase.from( "people" ).update( { color_index: colorIndex } ).eq( "id", me.id ) );
    }


    // MARK: - Friends

    /// A friend who doesn't use the app: a named person only you can see.
    async function addPlaceholder( person )
    {
        unwrap( await supabase.from( "people" ).insert( {
            id: person.id,
            display_name: person.name,
            color_index: person.colorIndex,
            owner_id: me.id
        } ) );
    }

    async function searchUsers( text )
    {
        const query = text.trim();

        if ( query.length < 2 )
        {
            return [];
        }

        const rows = unwrap( await supabase.rpc( "search_users", { q: query } ) );

        return rows.map( ( r ) => toPerson( r.user_id, r.display_name, r.color_index, r.username, false ) );
    }

    async function sendRequest( userId )
    {
        unwrap( await supabase.from( "friendships" ).insert( { requester_id: me.id, addressee_id: userId } ) );
    }

    async function acceptRequest( userId )
    {
        unwrap( await supabase.from( "friendships" )
            .update( { status: "accepted" } )
            .eq( "requester_id", userId )
            .eq( "addressee_id", me.id ) );
    }

    /// Declines a request, cancels one you sent, or removes a friendship.
    async function removeLink( userId )
    {
        const a = me.id;
        const b = userId;

        unwrap( await supabase.from( "friendships" )
            .delete()
            .or( `and(requester_id.eq.${ a },addressee_id.eq.${ b }),and(requester_id.eq.${ b },addressee_id.eq.${ a })` ) );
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
