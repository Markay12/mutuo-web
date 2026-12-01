//
//  ui.js
//  FairShare web
//
//  One place that re-exports the UI library (Preact + hooks + htm templates).
//  Every other file imports from here, so swapping the library later is easy.
//
//  Template tip:  html`<div class="card">${ value }</div>`
//  Components:    html`<${ MyComponent } name=${ "Sam" } />`
//

export {
    h,
    html,
    render,
    Component,
    createContext,
    useState,
    useReducer,
    useEffect,
    useLayoutEffect,
    useRef,
    useMemo,
    useCallback,
    useContext
} from "../../vendor/htm-preact.js";
