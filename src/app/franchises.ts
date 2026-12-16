import type { StaticImageData } from "next/image";
import acci from "./brand/teams/acci-s2.webp";
import bengalTigers from "./brand/teams/bengal-tigers.png";
import chennaiThalaivas from "./brand/teams/chennai-thalaivas.png";
import goanMonks from "./brand/teams/goan-monks-s2.webp";
import lucknowStrikers from "./brand/teams/lucknow-strikers.webp";
import punjabRoyals from "./brand/teams/punjab-royals.webp";
import tokyoDrifters from "./brand/teams/tokyo-drifters.webp";
import gurugramGladiators from "./brand/teams/gurugram-gladiators.webp";
import jaipurBlasters from "./brand/teams/jaipur-blasters.webp";
import upChandigarh from "./brand/teams/up-chandigarh-warriors.webp";
import delhiExpat from "./brand/teams/delhi-expat-cc.webp";
import theDiplomats from "./brand/teams/the-diplomats-cc.webp";
// 13 + 15 Dec 2026: Season 2 logos for all 12 franchises from the league Drive (Franchise Logo folder); the same files are in
// public/brand/teams and on teams.logo_url for the portal.

// The fourteen Season 2 franchises, their groups (schedule draw) and owners, as
// in the owners' meet deck (30 Oct 2026); owners updated from Nikhil's list of 25 Nov 2026. Logos are from the league's Drive
// (SLL'26 Repository › Team Logos), resized to 400px; teams without one yet
// show a lettered crest.
export type Franchise = { name: string; group: "A" | "B"; logo?: StaticImageData; owners: string[] };

export const FRANCHISES: Franchise[] = [
  { name: "ACCI Disruptors", group: "A", logo: acci, owners: ["Vishal Salgy", "Russell A Stamets", "Pradeep Mahalawat"] },
  { name: "Bengal Tigers", group: "A", logo: bengalTigers, owners: ["Dipak Kumar Singh", "K. Raj Bhansali"] },
  { name: "Chennai Thalaiva", group: "A", logo: chennaiThalaivas, owners: ["Vasant Kumar"] },
  { name: "Lucknow Strikers", group: "A", logo: lucknowStrikers, owners: ["Prashant Yadav", "Luvi Grover"] },
  { name: "UP Chandigarh Warriors", group: "A", logo: upChandigarh, owners: ["Sandeep Kumar", "Gaganpreet Singh", "Vished Banger"] }, // renamed from UP Warriors 7 Dec 2026 (login upchandigarhwarriors since 15 Dec)
  { name: "Tokyo Drifters", group: "A", logo: tokyoDrifters, owners: ["Vikram Chaddha", "Sumit Talwar", "Saurabh Anand"] },
  { name: "Delhi Expat CC", group: "A", logo: delhiExpat, owners: [] }, // diplomats' team, was "Diplomats 1"; named 15 Dec 2026
  { name: "Goa Monks Cricket Club", group: "B", logo: goanMonks, owners: ["Sameer Bhalla", "Aditya Sharma"] },
  { name: "Gurugram Gladiators", group: "B", logo: gurugramGladiators, owners: ["Ayush Jagga", "Prateek Suneja", "Gaurav Sethi"] }, // renamed 7 Dec 2026 (login stays gurugramknights); Gaurav Sethi Owner 3 from 10 Dec
  { name: "Jaipur Blasters", group: "B", logo: jaipurBlasters, owners: ["Ankit Bajpai", "Nikhil Raina", "Siddharth Juneja"] }, // Jaipur Royals slot; Jaipur Blasters confirmed 8 Dec 2026 (login jaipurblasters; teams row was "Franchise 14 (name TBA)")
  { name: "Punjab Royals Legends", group: "B", logo: punjabRoyals, owners: ["Sunil Bansal", "Ravinder Nandal"] }, // renamed 4 Dec 2026 (login stays punjabroyals)
  { name: "The Diplomats CC", group: "B", logo: theDiplomats, owners: [] }, // diplomats' team, was "Diplomats 2"; named 16 Dec 2026
  { name: "SLL 13", group: "B", owners: ["Puneet"] },
  { name: "Srinagar", group: "B", owners: [] }, // was placeholder SLL 14; confirmed 27 Nov 2026, owners TBA
];

// Past sheets spell teams loosely ("Chennai Thalaiva", "Punjab Royals").
const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
export function findFranchise(name: string | null | undefined): Franchise | undefined {
  if (!name) return undefined;
  // Season 1 records still say "Goan Monks" (renamed Goa Monks Cricket Club, 15 Dec 2026).
  const k = key(name).replace(/^goanmonks/, "goamonks");
  return FRANCHISES.find((f) => key(f.name).startsWith(k) || k.startsWith(key(f.name)));
}
