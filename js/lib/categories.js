//
//  categories.js
//  Mutuo web
//
//  What an expense was for. The database stores the id, so never rename one.
//  To add a category: add a line here AND a case in
//  Mutuo/Models/ExpenseCategory.swift. No migration is needed.
//

export const CATEGORIES =
[
    { id: "other",         name: "Other",         icon: "🧾" },
    { id: "food",          name: "Food & drink",  icon: "🍽️" },
    { id: "groceries",     name: "Groceries",     icon: "🛒" },
    { id: "home",          name: "Home",          icon: "🏠" },
    { id: "utilities",     name: "Utilities",     icon: "💡" },
    { id: "transport",     name: "Transport",     icon: "🚗" },
    { id: "travel",        name: "Travel",        icon: "✈️" },
    { id: "entertainment", name: "Entertainment", icon: "🎬" },
    { id: "shopping",      name: "Shopping",      icon: "🛍️" },
    { id: "health",        name: "Health",        icon: "💊" },
    { id: "gifts",         name: "Gifts",         icon: "🎁" }
];

/// Finds a category. Anything unknown (from a newer version) shows as "Other".
export function categoryOf( id )
{
    return CATEGORIES.find( ( c ) => c.id === id ) || CATEGORIES[ 0 ];
}
