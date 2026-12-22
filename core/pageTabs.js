// =============================================================
// core/pageTabs.js — the order of the preview's page tabs.
//
// The tabs follow Page Order, as the PDF's pages do. Each page type's tab is the
// button with that data-page number in puzzle-suite.html: Easy 1, Medium 2, Hard 3,
// Key 4, and the Working sheet (the Blank page type) 6. data-page 5 is the duplex
// padding sheet, which is not a page type, so it always comes last. The worked
// copy has no tab. Pure: main.js moves the buttons (_applyPageTabOrder).
// =============================================================

/** The data-page number of each page type's tab. */
export const PAGE_TAB = Object.freeze({ easy: 1, medium: 2, hard: 3, key: 4, blank: 6 });

/** Every tab in the strip. */
export const ALL_PAGE_TABS = Object.freeze([1, 2, 3, 4, 5, 6]);

/**
 * The data-page numbers in tab order: the page types in Page Order first, then the tabs
 * with no page type (the duplex sheet, and any type not listed), in their usual order.
 */
export function pageTabOrder(pageOrder = []) {
    const order = [];
    for (const type of pageOrder) {
        const tab = PAGE_TAB[type];
        if (tab !== undefined && !order.includes(tab)) order.push(tab);
    }
    for (const tab of ALL_PAGE_TABS) if (!order.includes(tab)) order.push(tab);
    return order;
}
