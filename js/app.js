//
//  app.js
//  FairShare web
//
//  Entry point: sets up settings, sign-in and data, then shows the right page.
//

import { html, render } from "./lib/ui.js";
import { Icon } from "./components/common.js";
import { SettingsProvider } from "./state/settings.js";
import { AuthProvider, useAuth } from "./state/auth.js";
import { StoreProvider, useStore } from "./state/store.js";
import { useRoute } from "./lib/router.js";
import { IS_DEMO } from "./lib/config.js";

import { AuthPage } from "./pages/AuthPage.js";
import { FriendsPage } from "./pages/FriendsPage.js";
import { FriendDetailPage } from "./pages/FriendDetailPage.js";
import { GroupsPage } from "./pages/GroupsPage.js";
import { GroupDetailPage } from "./pages/GroupDetailPage.js";
import { SettingsPage } from "./pages/SettingsPage.js";
import { ProfilePage } from "./pages/ProfilePage.js";


// MARK: - Tab bar

const TABS =
[
    { id: "friends",  label: "Friends",  icon: "users" },
    { id: "groups",   label: "Groups",   icon: "grid" },
    { id: "settings", label: "Settings", icon: "sliders" }
];

function TabBar( { current } )
{
    return html`
        <nav class="glass tabbar">
            ${ TABS.map( ( tab ) => html`
                <a key=${ tab.id } class=${ "tab " + ( current === tab.id ? "on" : "" ) } href=${ "#/" + tab.id }>
                    <${ Icon } name=${ tab.icon } />
                    <span>${ tab.label }</span>
                </a>` ) }
        </nav>`;
}


// MARK: - Signed-in screens

/// Chooses the page from the address (#/friends, #/groups/<id>, ...).
function Pages()
{
    const store = useStore();
    const [ section, detail ] = useRoute();

    let page = null;

    if ( section === "groups" )
    {
        page = detail ? html`<${ GroupDetailPage } key=${ detail } groupId=${ detail } />` : html`<${ GroupsPage } />`;
    }
    else if ( section === "settings" )
    {
        page = detail === "profile" ? html`<${ ProfilePage } />` : html`<${ SettingsPage } />`;
    }
    else
    {
        page = detail && section === "friends" ? html`<${ FriendDetailPage } key=${ detail } friendId=${ detail } />` : html`<${ FriendsPage } />`;
    }

    return html`
        <div class="shell">
            ${ IS_DEMO ? html`<div class="demo-tag">Demo</div>` : null }
            ${ store.error ? html`<div class="banner" style=${ { marginBottom: "12px" } }>Could not reach the server: ${ store.error }</div>` : null }

            ${ store.loaded ? page : html`<div class="loading"><div class="spin"></div></div>` }
        </div>
        <${ TabBar } current=${ section || "friends" } />`;
}

/// Shows sign-in until there is an account, then the app.
function Gate()
{
    const auth = useAuth();

    if ( auth.status === "loading" )
    {
        return html`<div class="loading"><div class="spin"></div></div>`;
    }

    if ( auth.status === "out" )
    {
        return html`<div class="shell"><${ AuthPage } /></div>`;
    }

    return html`<${ StoreProvider }><${ Pages } /><//>`;
}


// MARK: - Start

render(
    html`
        <${ SettingsProvider }>
            <${ AuthProvider }>
                <${ Gate } />
            <//>
        <//>`,
    document.getElementById( "app" ) );
