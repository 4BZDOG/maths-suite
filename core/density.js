// Questions per worksheet page (Settings → Question Display).
//
// 'compact' fits as many questions as the page holds: the default, and what
// worksheets have always printed. 'standard' caps each page at
// STANDARD_PER_PAGE so there is more working space. The preview and the PDF
// both read maxPerPage(), so the two stay in step.

export const DENSITY_COMPACT = 'compact';
export const DENSITY_STANDARD = 'standard';
export const STANDARD_PER_PAGE = 6;

/** The most questions one page of a difficulty band may hold, or 0 for no limit. */
export function maxPerPage(density) {
    return density === DENSITY_STANDARD ? STANDARD_PER_PAGE : 0;
}
