//
//  passwords.js
//  Mutuo web
//
//  Decides whether a NEW password is strong enough. Favors length over forced
//  symbols, and refuses the passwords that get guessed first.
//  Keep in step with Mutuo/Models/PasswordRules.swift.
//
//  These checks guide the user. The limit that can't be skipped is the minimum
//  length set in Supabase (Authentication > Providers > Email).
//

export const MIN_PASSWORD_LENGTH = 10;

/// Supabase hashes with bcrypt, which only reads this many bytes.
const MAX_PASSWORD_BYTES = 72;

/// Shown under the password field before anything is typed.
export const PASSWORD_HINT = `At least ${ MIN_PASSWORD_LENGTH } characters. A few unrelated words work well.`;

/// Refused when they are the only letters in a password ("Password123!").
const COMMON_WORDS = new Set( [
    "password", "passwort", "passw", "pass", "qwerty", "qwertyuiop", "qwertyuiopasdfghjkl", "asdfghjkl",
    "letmein", "welcome", "iloveyou", "admin", "administrator", "monkey", "dragon", "football", "baseball",
    "sunshine", "princess", "superman", "batman", "changeme", "secret", "login", "abc", "abcd", "abcdef",
    "abcdefghij", "test", "testing", "mutuo", "mutuoapp"
] );


/// What is wrong with a new password, in words for the user. null means it is fine.
export function passwordProblem( password, { email = "", username = "" } = {} )
{
    if ( [ ...password ].length < MIN_PASSWORD_LENGTH )
    {
        return `Use at least ${ MIN_PASSWORD_LENGTH } characters.`;
    }

    if ( new TextEncoder().encode( password ).length > MAX_PASSWORD_BYTES )
    {
        return `That password is too long. Use ${ MAX_PASSWORD_BYTES } characters or fewer.`;
    }

    const lowered = password.toLowerCase();
    const letters = lowered.replace( /[^\p{L}\p{M}]/gu, "" );

    if ( new Set( lowered ).size < 5 )
    {
        return "Use more than a few different characters.";
    }

    if ( letters === "" )
    {
        return "Add some letters. Numbers alone are easy to guess.";
    }

    if ( COMMON_WORDS.has( letters ) )
    {
        return "That password is too common. Try a few unrelated words.";
    }

    // Your own username or email name. Very short ones would match by accident.
    for ( const personal of [ username, email.split( "@" )[ 0 ] ] )
    {
        const name = personal.trim().toLowerCase();

        if ( name.length >= 4 && lowered.includes( name ) )
        {
            return "Don't use your username or email in your password.";
        }
    }

    return null;
}
