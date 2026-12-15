import type { StaticImageData } from "next/image";
import playfulneuro from "./brand/sponsors/playfulneuro.png";
import playfulVentures from "./brand/sponsors/playful-ventures.png";
import essexfarms from "./brand/sponsors/essexfarms.png";
import mykos from "./brand/sponsors/mykos.png";
import anthlete from "./brand/sponsors/anthlete.png";
import saanvika from "./brand/sponsors/saanvika.png";
import smartstrength from "./brand/sponsors/smartstrength.png";
import machan from "./brand/sponsors/machan.png";
import satya from "./brand/sponsors/satya.png";
import pepsico from "./brand/sponsors/pepsico.png";
import jimmys from "./brand/sponsors/jimmys.png";

// Season sponsors, in the order and with the roles printed on the league's own
// ground sponsor strip (Drive: SLL'26 Repository › Grounds PRINTABLES ›
// SPONSOR STRIP). The logos were cut from that strip so they share one scale.
// Change a sponsor here and every page's sponsor bar + the landing wall follow.
// Sponsors are a surprise until the League announces them (Nikhil, 15 Dec 2026): false hides every sponsor and partner
// logo and name on the site; set it to true in BOTH repos (playful-site and gurugram-spartans-auction) to bring them back.
// Playful Ventures ("Presented By") is the organiser and stays.
export const SHOW_SPONSORS = false as boolean;

export type Sponsor = { name: string; role: string; logo: StaticImageData };

export const PRESENTED_BY: Sponsor = {
  name: "Playful Ventures",
  role: "Presented By",
  logo: playfulVentures,
};

// Season 2 headline sponsors, in rank order (Nikhil, 15 Dec 2026): Pepsi is the title sponsor, PlayfulNeuro
// sits second to it, Jimmy's is "Powered By". Logos are the files the sponsors sent (the PepsiCo corporate mark is
// the one he wants). The same list is in both repos (playful-site and gurugram-spartans-auction): change them together.
export const TITLE_SPONSOR: Sponsor = { name: "PepsiCo", role: "Title Sponsor", logo: pepsico };

export const ASSOCIATE_TITLE_SPONSOR: Sponsor = {
  name: "PlayfulNeuro Development Centre",
  role: "Associate Title Sponsor",
  logo: playfulneuro,
};

export const POWERED_BY: Sponsor = { name: "Jimmy’s Cocktails", role: "Powered By", logo: jimmys };

export const SEASON2_SPONSORS: Sponsor[] = [TITLE_SPONSOR, ASSOCIATE_TITLE_SPONSOR, POWERED_BY];

export const PARTNERS: Sponsor[] = [
  { name: "Saanvika Films", role: "Associate Sponsor", logo: saanvika },
  { name: "Machan", role: "Associate Sponsor", logo: machan },
  { name: "Essex Farms Cricket Club & Academy", role: "Venue Partner", logo: essexfarms },
  { name: "Mykos", role: "Hospitality Partner", logo: mykos },
  { name: "Anthlete Nutritions", role: "Nutrition Partner", logo: anthlete },
  { name: "Smart Strength", role: "Fitness Partner", logo: smartstrength },
  { name: "Satya", role: "Wellness Partner", logo: satya },
];

// Equal-area sizing: a fixed height makes square marks (Essex Farms, Mykos)
// look tiny beside wide wordmarks (Satya, Smart Strength). Giving every logo
// the same AREA instead balances their visual weight; maxH stops square marks
// from towering over the row.
export function logoSize(logo: StaticImageData, area: number, maxH: number) {
  const ratio = logo.width / logo.height;
  let h = Math.sqrt(area / ratio);
  if (h > maxH) h = maxH;
  return { width: Math.round(h * ratio), height: Math.round(h) };
}
