// The owners' portal pages show no site menu, auction badge or breadcrumbs — for anyone, admins
// included (Nikhil, 27 Nov 2026: "I don't want owners to see this"). Paths without the basePath.
// The sign-in and change-password pages too (Nikhil, 4 Dec 2026): owners reach them from www.cricvideos.in/owners
// and saw the whole demo menu (Register, Live Board, Admin…) above the login box.
// A player's own kit link (/kit/…) too (21 Dec 2026): the trail was printing the link's secret code.
export const isOwnersPage = (pathname: string | null) => !!pathname && /^\/(owners|war-room|login|change-password|kit)(\/|$)/.test(pathname);
