# SDLL Portal — To-do

Running list. New items go under the right heading; tick with `[x]` when done (move to Done at the bottom).
Last updated: 2026-12-21

## After the auction (20 Dec 2026)
- [x] Auction held 19 Dec: 155 sold, 67 unsold; results saved privately; official report PDF made
- [x] Goa Monks complete (Nikhil, 21 Dec): Wasim Ahmed confirmed, 18 players, 7 Category A by exception. Hold removed in sll2-pool.json, portal reads the -final.json results, report notes reworded
- [x] Owners' portal: My squad tab (WhatsApp, email, reel per player), opens first; owners mailed 20 Dec
- [x] Gurugram Gladiators complete (Nikhil, 21 Dec): Yogesh Pushkarna added as a non-playing Legend, League exception (third Legend), at the Legends base price; 18 players, purse used up. In both saved results files (`via: "league exception"`), auction-outcome.json and the report PDF; backups in owners-private/backups/. Not mailed to anyone
- [ ] ON HOLD (Nikhil, 21 Dec): swap Himmat Singh (Gurugram Gladiators, B) for an unsold B player; "Satya Ram" was sold (Sathya Ram to Punjab Royals Legends), only unsold Satya is Dhruv Satya. Nothing changed
- [x] Team kit tab LIVE on the owners' portal (21 Dec, commit 7922161): father's name on jersey (from registration), number, T-shirt/sleeves/lower on the maker's 28-44 chart (XS 34, S 36, M 38, L 40, XL 42, 2XL 44; 3XL/4XL flagged), no shorts. Saves to owners-private/kit/<team>.json; owners see others' progress + size totals only; admin gets the full list as CSV for the maker
- [x] Lower sizes by WAIST (maker via Nikhil, 21 Dec, commit 351bbf8): M 30, L 32, XL 34, 2XL 36, 3XL 38, 4XL 40; S/XS and 5XL+ not given. 28 saved rows (27 old defaults + Bhiwadi's raw "3XL") fixed in Bhiwadi/UCW/Tokyo/Barrington; backups in owners-private/backups/kit-before-waist-fix-2026-12-21T14-45-22-004Z/
- [x] Player kit links (21 Dec, commit 54b55b7): /kit/<reg>/<token>, player checks sizes and presses OK ("Player OK'd" badge); admin sees a WhatsApp button per player on Team kit (?team= to switch). Nikhil sends from his phone, paced
- [x] Admin > Kit links (/admin/kit-links, 21 Dec, commit 9b7c270): all squads, WhatsApp button per player, sent / waiting / OK'd; sends logged in owners-private/kit-whatsapp-sent.json
- [x] Team kit: sizes to 54 (no letter given for 54) + EXTRA KITS section (22 Dec): owners add any number of extra sets (optional name/number, sizes default XL = T-shirt 42 + waist 34, lower can be "Not needed", sleeves, qty 1-20; max 40 entries); saved as extras[] in owners-private/kit/<team>.json; counted in league size totals, the 'Extra kits' column and both CSVs (Quantity column). Price/payment for extras not decided
- [x] Age exception (22 Dec, Nikhil approved): max 6 aged 35–39 per squad; oldest extras play as 40+ ("40+ · Exception", no age shown): Rahul Kumar, Arvind Kumar (Bhiwadi), Sachin Kumar, Sunir Bhalla (Delhi Giants), Somya Vardhan Azad (Goa), Sathya Ram (Gurugram), Karamvir Singh Lall (Tokyo). `AGE_EXCEPTION` in src/lib/auction/owner-pool.ts + playful-site src/lib/age.ts
- [x] 22 Dec: kit-check mail SENT to 206 squad players (own kit link; 69 unconfirmed also got "Confirm my email"), due Thu 24 Dec 11:59 PM; log owners-private/kit-check/sent.json. Owners of all 12 teams mailed their unconfirmed + unreachable players (kit-check/owners-sent.json). Not mailed: Deepak Begraj (no email), bouncing: Kundan Chandrhans, Saurabh Malik, Dharmender, Ajay Kumar, Gaurav Sethi, Mandeep Sangwan, Vineet Trehan, Mukesh Sain, N Rajan — owners asked for correct emails
- [x] 23 Dec: franchise-fee reminder SENT to all 12 teams' owners (signed Kanishk Sheel, cc Nikhil): pay in full by 31 Dec 2026, else the team's top-ranked non-owner-where-needed player (SPI) misses match 1, plus one more match per further 10 days late. Log owners-private/fee-reminder/sent.json. Not mailed (bouncing): Gaurav Sethi (Gurugram), Mandeep Sangwan (Haryana)
- [ ] Record what each team has paid (no payment records anywhere yet); enforce the late-fee match ban from 1 Jan; rule book 3.5 does not yet name this penalty (ask Nikhil)
- [x] 23 Dec: kit REMINDER sent to 77 players with no OK yet (133 had OK'd); 5 not reachable; players first mailed on 23 Dec left out. Log owners-private/kit-remind/sent.json (mailer kinds=kitcheck&round=remind)
- [x] 23 Dec: OWNERS mailed each team's list of players still to OK the kit (66 players, 19 of them owners, marked "(owner)"; bouncing players marked "email not reaching us"). Log owners-private/kit-remind/owners-sent.json. Not mailed (bouncing): Gaurav Sethi, Mandeep Sangwan
- [x] 23 Dec: Ajay Kumar (Bhiwadi) taken off the bounce list on Nikhil's word (owners re-confirmed the same work address) and his kit mail sent; no bounce after 90 s. If it bounces again, ask Bhiwadi for a personal email
- [x] 24 Dec: My Squad names link to each player's CricHeroes profile (216/216 have one). Calendar tab has "Download PDF": one-page A4 per team (our matches + all fixtures). Re-run scripts/calendar-pdf.mts after ANY fixture or result change
- [x] 25 Dec: FINAL-CALL owners mail (kit sizes close tonight midnight) to 9 teams, 37 players pending; log owners-private/kit-remind/owners-sent-2.json. Barrington, Lucknow, Tokyo all OK'd. UPCW owner re-saved 8 rows on 24 Dec 3:45 PM, which cleared those players' OKs. Vinesh Thakur (ACCI) jersey name CHAMAN → THAKUR and Rohit Rohilla (ACCI) NARENDER → ROHILLA, on request (surname, not father's name)
- [x] 26 Dec: 13 lowers set back to the REGISTRATION size (players read the maker's lower code as waist inches; gap 2–5 sizes vs form): Russell Stamets, Man Mohan Singh, Bawa Mamik, Hemant Balyan, Jatin Arora, Nakshatra Singh, Rahul Gupta, Vikram Chadha, Ashish Dudi, Vished Banger, Sandeep Kumar, Peeyush Sharma, Amber Srivastava. No mail (Nikhil). Backups in scratchpad kit-backup-26dec-*.json. Size guide on Team kit + player kit pages now letter-first with a fit warning
- [ ] After Thu 24 Dec: collect player kit OKs; re-check who is still unconfirmed
- [ ] Get DOBs for Deepak Begraj (ACCI) and Kanishk Sheel (Gurugram): if either is 35–39 their team has 7 and the oldest 35–39 moves to 40+ too
- [ ] Kit links: Nikhil's team member needs a login (admin = full access); not yet tested signed in
- [ ] Kit-maker list: apply OFF-PORTAL overrides by hand when exporting (do NOT put on the portal yet, Nikhil 22 Dec): Ayush Soni (Tokyo Drifters) jersey 52, waist 38
- [ ] Team kit: open it once signed in as an owner and save one row (not tested signed in); tell owners about it (Nikhil to approve any mail); lower waist mapping done; T-shirt mapping still to confirm with the maker; Kanishk Sheel (Gladiators) has no kit details
- [x] Trade (Nikhil, 21 Dec): Sathya Ram to Gurugram Gladiators, Sanjeev Ananthakrishnan to Punjab Royals Legends; straight swap, team spend unchanged. Hall sales kept as history (`released`), trade entries `via: "league trade"`; portal, admin tags, both reports updated
- [x] Plan and War Zone tabs hidden (21 Dec)
- [x] Match calendar tab LIVE (21 Dec): next match, months, weekend-by-weekend, .ics for phone calendars, directions. Owners see dates/slots only until owners-private/calendar.json = {"published": true}; admins see the stored fixtures
- [x] Calendar: the 19 Dec draw and 42 league fixtures (from the live stream) loaded into the fixtures table 21 Dec; record in src/lib/schedule/sll2-draw-19dec.json; old draft backed up in owners-private/backups
- [x] Lucknow Strikers 2 Sundays (Nikhil, 21 Dec): LS v DG to Sun 7 Feb 8:00 (BRF v GMCC to Sat 6 Feb 3 PM); LS v JB to Sun 21 Feb 3 PM (HH v GMCC to Sat 20 Feb 8:00). Live on the calendar
- [x] No note to the teams (Nikhil, 21 Dec): the updated schedule is published on the owners' calendar, that's the notice
- [x] Owners mailed 21 Dec (league mailer notice, 12 teams, 33 owners; Mandeep Sangwan and Gaurav Sethi skipped, bouncing): new portal pages; Team kit deadline Tue 22 Dec 11:59 PM (also a highlighted banner on the Team kit page)
- [x] "Not recommended by the owners" mail sent 21 Dec to all 26 under-review players (log: owners-private/not-recommended/sent.json)
- [ ] Rejected players (Kapil Dagar, Prashant Kakkar, Pramod Kumar Bidhuri): own mail, draft with Nikhil first
- [x] Calendar PUBLISHED to owners 21 Dec (owners-private/calendar.json): stored knockouts kept (Nikhil): SF 13 Mar 8:00 Winner A v Runner-up B, 11:30 Winner B v Runner-up A; final 14 Mar 11:30
- [x] Selected Players Report PDF download on My squad (owners + admins, /api/reports/selected-players, file owners-private/reports/sll2-selected-players.pdf); re-upload after rebuilding the report
- [x] Owners' portal 21 Dec: Secret bid button + sealed-bid overlay removed; Final pool tab hidden; new Unsold players tab (66, photos, SPI, figures, filters); Rivals tab opens with "Squad changes after the auction" (date/time, teams; from `changes` in the -final results: add an entry there for every future squad change)
- [ ] Reels show on My squad when the file name has the player's full name; fix odd ones in `owners-private/reels.json` links
- [x] /admin: auction outcome tag on every registration
- [ ] Open My squad once on the live site with a real login

### Nikhil's list, 21 Dec 2026
- [ ] 1. Money collection from players: who owes what (sold players' Rs 4,000 participation fee, see G3), who has paid, reminders; drafts to Nikhil first
- [ ] 2. Emails with the final result to every player: selected (team, price) and unsold; drafts to Nikhil first, never to bouncing addresses. Also a public page with team profiles (owners, retained, bought players; no phones or emails)
- [ ] 3. Detailed report of players neither sold nor rejected (unsold, never put up, under review, unpaid, profiling pending): who, category, status, why, next step
- [ ] WhatsApp the My squad message to the two owners whose mail bounces
- [ ] Player terms: ask the lawyer to add that team owners may receive a player's email (mobile is already there)
- [ ] Squad players with no date of birth or email on file: collect them
- [ ] Gurugram Gladiators: 17 players; decide the 18th place and rule 6.9
- [ ] One sold player: finish the open check on /admin
- [ ] Varun Gupta (Bhiwadi): official list says Legend, hall saved Category B at 15,000. Legend = 3 Legends for Bhiwadi (limit 2); B = below the 20,000 base. Decide
- [ ] Send the official report to owners (Nikhil to approve)
- [ ] Reels: teammate uploads to the Drive folder, then check which players are missing

## 🔴 AUCTION EVE — Fri 18 Dec 2026 to-do + Sat 19 last-minute checks (written 18 Dec morning)
Live board checked 18 Dec morning (read only): rules still Season 1 (squad 16–25, max bid 4L, raise 500, bases 30K/20K/10K/5K); a test lot is still LIVE (base 30K, bid 33K); 69 test events incl. 4 test sales; every purse still 5,00,000 (owners and retained not deducted, none loaded in teams); Demo XI team on the board; both diplomats' teams on the board with 5L purses.

**Decisions only Nikhil can make (today)**
- [ ] Go-ahead for the other machine to fix the live board (prompt sent 17 Dec), by early afternoon so the dry run can follow
- [ ] Do the two diplomats' teams bid tomorrow? If not, take them off the bidding screens
- [ ] Unsold players for the diplomats' teams: price and deadline
- [ ] Team short of 18 after the penalty: how it completes its squad; penalty if it was warned and bid anyway
- [ ] Order inside a lot: random (rule 12.5) or best rank first (board today)
- [ ] Dates of birth for Deepak Begraj, Dheeraj Nasa, Kanishk Sheel (decides the Under 35 lot)
- [ ] Goa Monks' open fifth place
- [ ] Delhi Giants off weekend 1: tell owners before the draw (ACCI or Goa Monks loses its free first weekend)
- [ ] Invite mail and video say 5:30 PM, deck says 6 PM: send a one-line correction?

**Due today**
- [x] Auction-eve mail to players (pool, lot, YouTube link) sent 18 Dec evening; log owners-private/auction-eve/sent.json, never mailed twice
- [ ] WhatsApp the players that mail could not reach: Dheeraj Nasa, Deepak Begraj (no email; ask date of birth), Ajay Kumar, N Rajan, Kundan Chandrhans, Vineet Trehan, Dharmender
- [ ] Schedule the auction live stream on YouTube tonight
- [ ] 12 noon: the eight DDCA declarations; decide each
- [ ] 12 noon: franchise agreement replies; Mandeep Sangwan and Gaurav Sethi never got it
- [x] CANCELLED 18 Dec (Nikhil): no mail about the player pool or auction list to any owner or team contact
- [ ] Dry run on a TEST season: 20+ lots, sealed bid from real owner phones, top-up, undo, wrong team, internet pulled mid-lot
- [ ] Every team signs in once at cricvideos.in/owners; list who hasn't
- [ ] If the budget warning isn't ready: printed safe-limit sheet per team for the operator
- [ ] Photos: 46 players need a better photo; clips copied to the hall laptop
- [ ] Back up the database and the final list on a pen drive
- [ ] Print: 2 agreements per team, 12 team sheets, player list by lot, sealed-bid slips, chits, 10 envelopes (A3–A7, B3–B7) + cue cards, rules summary page
- [ ] Hall props: top-up suitcases, sealed-bid performers, table name cards for 14 teams

**Pending creatives (18 Dec): first versions made, waiting for Nikhil's OK, then print**
Files: Downloads/SDLL/Auction night creatives (18 Dec 2026)/; edit source/build.py and re-render (Chrome headless). Times from the owners' deck (6 PM start).
- [ ] 1. Top-up sunboard, 36 x 24 in: ₹1,00,000 purse top-up. Confirm size with the printer
- [ ] 2. Table card, A5: evening schedule
- [ ] 3. Stage cue cards, A5: 18 cards (15 segments + sealed bid, sold after sealed bid, top-up)
- [ ] 4. Trophy streaker, 6 x 1.5 ft: "Season 2 Trophy". Confirm size and wording
- [ ] 5. Media invitation, 1080 x 1350: date, venue, 6 PM arrival, press conferences 7:15 and 7:35
- [ ] 6. Press release: DRAFT; fill chief guest, two quotes, auction highlights after the event
- [ ] 7. YouTube thumbnail, 1280 x 720

**Sat 19 — last-minute checks**
- [ ] 2 hours before: both internet connections, hall screen, pad, sound; one test lot on the TEST season only
- [ ] Zero check on the live board: right rules (15K/35K/20K, raises 5K/10K/5K, stop 75K, sealed to 1.5L, squad 18), purses less owners and retained, owners + retained in their teams, 0 sales, no live test lot, no Demo XI
- [ ] Every team's phone signed in; sealed-bid page opens
- [ ] Owners' deck downloaded on the hall laptop (offline copy)
- [x] Draw done on the night (19 Dec); fixtures loaded 21 Dec
- [ ] Top-up: note the amount spent when a team asks (must be under 3,50,000, owners and retained counted)
- [ ] No empty tables until the last lot finishes
- [ ] Second person writes every sale on paper; compare with the screen at each break; back up after every lot
- [ ] Before the last lot ends: check every team's count against 18 and 2 Legends
- [ ] Close: owners sign team sheets and both agreement copies

## 🔴 NIKHIL'S MASTER LIST — status 15 Dec 2026 (he sets the priority; don't start an open item until he says)

**Done**
- [x] 1, 2, 4. KEI = Bhiwadi Power Wings: owners Akshit Diviaj Gupta, Abhishek Kohli (fee waived), Rajesh Varma; retained Dharmender, Aditya Narayan Mahajan
- [x] 3. Delhi Giants: owners Chetan Sharma, Parakh Kapoor, Shubhendu Kaushik; retained Sachin Jangra, Devender Mann
- [x] 15. Private registration link (live until Wed 16 Dec 3 pm)
- [x] 19. League pages: bold Match 01 countdown (Sat 23 Jan 2027, 8 AM), Register buttons off
- [x] 20. Sponsor logos with roles: [sponsor 1] (Title), [sponsor 2] (Associate Title), [sponsor 3] (Powered By), CWCC; both sites, top of /sdll, /diplomats, big screen, pitch deck
- [x] Extra: logins for UP Chandigarh Warriors (renamed) and Lucknow Strikers (reset)
- [x] Extra: diplomats' player form www.playfulventures.co.in/diplomats (due Wed 16 Dec, end of day); own private database at /admin/diplomats with a Download data (Excel) button

- [x] Extra (15 Dec): late registration reopened on a new private link until Wed 16 Dec 3 pm, with WhatsApp message + share image
- [x] Extra (15 Dec): league emails back on; bouncing addresses blocked, list updates itself
- [x] Extra (15 Dec): Punjab's third retention Vishal Dullu; Barrington's three retained confirmed; 35 owners + 26 retained. Excel with phones + kit sizes made (not in git)
- [x] Extra (15 Dec): Delhi Expat CC = first diplomats' team, name + logo on landing, showcase, pitch deck
- [x] Extra (15 Dec): rule book checked; one-page summary added on playfulventures.co.in/rules#summary and as page 2 of the PDF

- [x] Extra (15 Dec): rules 2.30, 3.5, 6.5, 6.8, 6.9, 6.10, 12.1, 12.6, 13.1, 13.3, 13.4 amended + PDF; franchise fee due 31 Dec 2026, player fee before 20 Jan 2027

- [x] Extra (17 Dec): POOL LOCKED, no more additions: recommendations closed, approvals blocked; owners' deck, rules 2.23 / 2.28 / 2.29 and PDF updated

**Partly done**
- [ ] 9. Commonwealth: CWCC logo is live; its own page is still to do
- [ ] 16. Sahil: link shared with Nikhil; waiting for Sahil to fill the form before Wed 16 Dec 3 pm

**Pending**
- [ ] 5. Finalise the draft for owners to see; send email
- [ ] 6. Auction software: plan written 15 Dec ("AUCTION PLAN" below); waiting for Nikhil's go
- [ ] 7. CricVideos analytics in the owners' pool and War Zone
- [ ] 8. Presentation to owners
- [ ] 10. Email official invite
- [ ] 11. Ball Library: list team-wise and player-wise, not match-wise
- [ ] 12. Mails to all unsold players (after the auction)
- [ ] 13. Calendar schedule predetermined
- [ ] 14. Team comparison matrix as per SPI
- [ ] 17. Owners' invite
- [ ] 18. List of players who aren't in the Ball Library

**On hold (Nikhil, 15 Dec)**
- [ ] 21. Brief about CWCC. When it resumes: nothing public found online, so it needs their profile, office-bearers and founding year from CWCC

**Not on his list, needed before Sat 19 Dec**
- [ ] Live auction board still runs Season 1 rules (squad, categories, bases, raises, caps)
- [ ] Offline auction machine, local clips, full dry run
- [ ] Owners' AI chat: ANTHROPIC_API_KEY on Vercel (due Wed 16 Dec)
- [ ] Open the War Zone to owners
- [ ] /spi re-run: Abhishek Kohli + late registrants, after Wed 16 Dec 3 pm

**Sponsors hidden (Nikhil, 15 Dec evening: a surprise, to be published on 16 Dec)**
- [ ] When he says go: SHOW_SPONSORS = true in src/app/sponsors.ts of BOTH repos; owners' pitch deck partners slide + 3 logo files come back from playful-site git history (commit before "Hide sponsors")
- [ ] Auction invite mails: 20 owners got the first version, whose image showed the sponsors; the rest get the version without
- [x] Renamed: ACCI Disruptors, Goa Monks Cricket Club (15 Dec). Season 1 history keeps the old names

**Waiting on Nikhil**
- [x] Rule 12.3: bidding stops at the cap (75K in every category, Nikhil 15 Dec evening), sealed final figure up to Rs 1.5 lakh for any category, highest wins, any tie = lucky draw; live 15 Dec
- [x] Rule 12.4: unspent purse not refunded; live 15 Dec
- [x] Rule 6.3: at most 2 players under 35 in a squad, owners included; live 15 Dec. 23 in the auction for up to 22 places. Open: most under-35 ages have no ID on file
- [x] Rule 2.28: a player can be recommended only once his registration fee is verified (portal + API, rules, deck; Nikhil 15 Dec)
- [x] Rules 2.30, 6.4, 6.5 (Nikhil 16 Dec): at most 5 players before the auction, owners + retained together; max 3 owners, 3 not compulsory; 1 + 4 allowed. Live
- [x] Rule 12.1: all five of a team's owners and retained players, plus any non-playing owner, may enter the auction area (16 Dec)
- [x] 16 Dec after 3 pm: /spi re-run and A / B recounted everywhere: pool 279 = 90 A, 150 B, 39 Legends; 219 in the auction, 60 held (29 A, 26 B, 5 L); no owner or retained player changed category
- [ ] Recount again if anyone else is approved: Ullas Singh (Barrington) is the 90th and last A. One approval rated above him moves him to B and Barrington to Rs 1,25,000
- [ ] 2 late registrants of 16 Dec (before 3 pm) need their fee checked; 29 under review with the fee verified; Gaurav Gupta is approved with his fee still pending
- [x] Wicket-keeper role tag: lifetime stumpings + catches behind per match, ranked in the approved pool, 16 Dec
- [ ] Run playful-site scripts/role-tags.mts --save again whenever a keeper is approved
- [x] Rules 3.1, 3.4, 12.4 (Nikhil 16 Dec): fee plus GST; local sponsor share to the League 40% (was 20%); top-up at any time during the auction. Live
- [x] Owner changes in the agreements (18 Dec): Gurugram Gladiators = Sajal Sharma only; UP Chandigarh Warriors = Sandeep Kumar and Gaganpreet Singh. Nikhil, 18 Dec night: Ayush Jagga, Prateek Suneja, Gaurav Sethi and Vished Banger are still owners, only off the contracts. Portal, website, retentions and purses stay as they are
- [ ] Franchise agreements: sent to Deepak Rao for printing 18 Dec (2 x 12 + 2 blanks); collect before Sat evening; check stamp paper with the lawyer; owners fill address, PAN, shares, Lead Owner by hand
- [ ] Franchise agreement: 12 team copies + blank company and individual versions built 16 Dec (Mac: Downloads/SDLL/Teams & Owners/Franchise agreements); mailed to 32 of 34 owners 16 Dec night (not reached: Mandeep Sangwan, inbox full; Gaurav Sethi, mistyped address, get the correct one); replies due Fri 18 Dec noon; print 2 per team for Sat 19 Dec; registered office filled from the GST certificate (16 Dec), final files ready; Kanishk Sheel (Director) signs for the League
- [x] Rs 1 lakh top-up: agreement says payable to the League with GST by 31 Dec 2026 (my assumption, Nikhil to confirm); rules don't say (Nikhil confirmed 16 Dec: everything pending, top-up included, by 31 Dec; sponsor share within 15 days. Rules 3.5 and 12.4 now say the top-up date)
- [ ] Player registration terms say a team can replace a player who doesn't pay; rule 13.4 now says no replacement. Lawyer / Nikhil to align the terms
- [x] Rule 12.6: unsold players called once more in the same round; live 15 Dec
- [x] Rule 13.1: retained players also pay the Rs 4,000 fee; live 15 Dec
- [x] Extra people in the auction area: settled by the new rule 12.1 (16 Dec)
- [x] Rule 6.5: more retentions allowed with SLL Committee approval (two owners, a non-playing owner, special case); live 15 Dec
- [ ] Rule 6.11 vs owners' meeting deck: the rule says owners may be any mix of A, B and Legends; the deck says owners + retained = three A and two B
- [ ] Rule 2.3: CricHeroes figures freeze on 7 Dec, but late entries run to 16 Dec
- [x] Sponsor roles: [sponsor 1] Title, [sponsor 2] Associate Title, [sponsor 3] Powered By (15 Dec)
- [x] Logo: keep the [sponsor 1] file he shared (15 Dec)
- [x] Beverages + Hydration taken off showcase + pitch deck; sponsor logos + photo header on /diplomats (15 Dec)
- [x] Delhi Expat CC: new round crest (16 Dec) on landing, showcase, pitch deck, auction app
- [ ] Refund Rajesh Varma's Rs 1,000 now that he is an owner?
- [x] Deck: Rohit Rathi taken out of UP's retained players; he is a recommendation (15 Dec)
- [ ] Landing page (cricvideos.in): which teams, in which groups? Still lists Bengal Tigers, Chennai Thalaiva, SLL 13, Srinagar; lacks Haryana Hammers, Delhi Giants, Barrington Red Fox, Bhiwadi Power Wings
- [ ] /showcase: keep or remove Gurugram Spartans? Heading says twelve franchises, 13 are listed
- [x] Logos: all 12 franchises have Season 2 logos (Drive > Franchise Logo, 15 Dec); on the portal, landing, showcase, invites
- [ ] Second diplomats' team: name + logo. Confirm Delhi Expat CC is in Group A (placed in the old Diplomats 1 slot)
- [ ] New email addresses for the 7 players whose mails bounce
- [ ] Refund Gaurav Sethi's Rs 1,000 (owner, exempt from the fee)?

## 🔴 TOMORROW, Fri 18 Dec 2026 — remind Nikhil (added 17 Dec; parked, don't start until Nikhil says go)
- [x] CANCELLED 18 Dec (Nikhil: do not send any mail about the players pool to owners or team contacts). List itself is current: 223 in the auction (62 A, 131 B, 30 Legends), pool 282; PDF from playful-site scripts/auction-list-pdf.mjs
- [ ] Auction board photos: 46 auction players need a new photo (sunglasses, two people, face too small), 33 need only a better crop from their original uploads, 4 are Nikhil's call. 14 owners/retained need a new photo and 4 a new crop (can wait). Names and pictures: `~/Downloads/SDLL/Players/SLL-2 Photos to fix (17 Dec 2026).pdf` on Nikhil's Mac
  - No AI-generated faces. Plan: real crops, same face size, plain navy background, for Nikhil to review before the board changes
  - Ask the 46 on WhatsApp for a clear selfie; if no reply, use the best crop of the current photo
  - Check which photos the live auction board actually uses; the photo PDF also leaves out one Category B player (#116) and one owner

## 🔴 AUCTION PLAN — Tue 15 → Sat 19 Dec 2026 (written 15 Dec; don't start until Nikhil says go)

**Where we stand (checked 15 Dec, live data + rule book amended 13 Dec)**
- 12 teams bid (the 2 diplomats' teams don't). SPI pool 268 = 33 owner players + 26 retained + **209 to auction**, before the last late entries.
- 216 squad places, 59 already filled, **157 to fill** (133 to reach the minimum of 16 each). So about 52 of the 209 will go unsold.
- Time: 209 lots = about 5 h 15 min at 90 seconds a lot, 7 h at 2 minutes, before breaks and re-listing.
- Money: a full squad at base price (2 Legends + 6 A + 10 B) costs Rs 4,40,000 of the Rs 5,00,000 purse. Only Rs 60,000 is left for bidding above base, Rs 1,60,000 with the top-up.
- **The software is not ready:** the board has the OLD pool (1,053 players, A+/A/B/Special) and Season 1 rules (squad 25, top bid 4 lakh, Rs 500 steps). No owner or retained player is loaded in a team. One test sale sits in Gurugram Gladiators (Rs 6,000).
- Big-screen video clips are listed for 103 of the 268 players; no local clip folder found on this Mac.

**A. Decisions from Nikhil (Tue 15 / Wed 16)**
- [x] A1. At the cap: sealed final figure up to Rs 1.5 lakh, highest wins, tie = lucky draw (rule 12.3, 15 Dec)
- [ ] A2. Internet or fully offline? Suggested: bidding online with two separate connections, all clips and photos stored on the hall laptop, and a paper + Excel fallback. A fully offline system with sync-back is too risky to build and test in 3 days
- [ ] A3. Start time, venue, breaks, and who does what: auctioneer, pad operator, second person checking every sale, tender/chit desk, clips + screen
- [ ] A4. Unsold players: re-list at the same base price? How many rounds?
- [ ] A5. Opening bid, time limit per lot, and whether the auctioneer may pause a lot
- [ ] A6. Rule 6.10 (team below 18 before the accelerated rounds loses its costliest player + 50%): applied on the night by the software, or by the committee?

**B. Wed 16 — freeze the pool**
- [ ] B1. 3 pm: late registration closes. Clear the 33 still in profile check and the 12 unpaid
- [x] Category A = top 90 by SPI across the whole pool, no age brackets (rules 2.13-2.16, Nikhil 15 Dec). Today (15 Dec, 7 pm): 61 A to auction for up to 43 places, 118 B for 94 or more, 34 Legends for 19; re-count after late entries
- [x] B fills the rest of the squad, above 10 when A is under 6 (rule 6.1, 15 Dec)
- [ ] Abhishek Kohli (Bhiwadi owner) has no SPI score: get his CricHeroes record, then grade him
- [x] B1b. Role tags in the top leagues (Nikhil, 15 Dec): six tags, top 10 each, 23 players; live on /spi, owners' portal, War Room and hall screen
- [ ] B1c. Refresh the role tags before Sat 19 Dec (after the weekend's scorecards and late entries): season-cards.py, then role-tags.mts --save; look at them in Friday's dry run
- [x] B1a. Legends now 39 (Nikhil, 15 Dec): 7 pool players who meet rule 2.17(a) added: Ajay Kumar, Ravi Kumar, Rahul Kumar, Atul Sharma, Sanjay Singh, Varun Gupta, Gaurav Gupta; list, rule 8.2, PDF, /spi, deck done
- [x] B1d. 16 Dec evening (Nikhil): one Goa Monks retention cancelled (not eligible); five players moved from Legends to B, Legends now 34; pool 282, 223 in the auction; everything updated
- [ ] B1e. Goa Monks to name a replacement for the open retention place (or fill it at the auction)
- [ ] B1f. Fri 18 Dec, 12 noon: read the eight written declarations (asked by mail 16 Dec) and decide on each before the freeze; one is an owner, one is retained. Two others already rejected; pool 281, 222 in the auction
- [ ] B2. Grade: top 90 by SPI = A. Re-run /spi (Abhishek Kohli + late entries); grading panel signs off A / B / Legend
- [ ] B3. Freeze: final list with base prices, owner players and retained players per team; Nikhil checks it
- [ ] B4. Back up the old pool, then load only the frozen players into the auction board with photo, category and SPI rank
- [ ] B5. Put owner + retained players in their teams at base price; purses reduce to match
- [ ] B6. Owners' AI chat: ANTHROPIC_API_KEY on Vercel

**C. Wed 16 – Thu 17 — auction engine on Season 2 rules**
- [ ] C1. Squad exactly 18, complete before the accelerated rounds (rule 6.9, 15 Dec): 2 Legends, up to 6 A, B for the rest (10 or more); at most 2 players under 35 per squad, owners included (rule 6.3, Nikhil 15 Dec evening)
- [ ] C2. Legend 15K, +5K, cap 75K · A 35K, +10K, cap 75K · B 20K, +5K, cap 75K; jump bids allowed, nothing above the cap
- [ ] C3. Same rules in the database, so a wrong tap is refused there too (Nikhil runs one SQL file in Supabase)
- [x] C4. Secret tender built and live 15 Dec: T on the pad at the cap, 60 seconds, one sealed figure from each owner's phone (paper slip as back-up), opens lowest to highest on the big screen, tie = chit draw recorded by tap. Still to do: rehearse with real owner logins at Friday's dry run
- [ ] C5. Purse top-up button (+1 lakh), allowed once per team at any time during the auction (rule 12.4, 16 Dec)
- [ ] C6. Maximum safe bid per team: keeps enough money and places to finish 18 players and 2 Legends
- [ ] C7. Rounds: Legends, then A, then B, random order inside each, then accelerated rounds for the unsold
- [ ] C8. Remove the test sale and old test lots from the Season 2 board (backup first)
- [ ] C9. Remove A+ and Special from the pad, big screen, squads page and War Zone

**D. Thu 17 — hall screen and owners**
- [ ] D1. Clips saved on the hall laptop and played from there, not YouTube; players without clips show a stats card
- [ ] D2. Photos of the next 3 players loaded in advance
- [ ] D3. Big screen: round name, cap, tender / chit state, SOLD and UNSOLD, sponsor logos
- [ ] D4. War Zone for owners: purse, places left, safe bid, targets. Test with one real owner login, then open to all
- [ ] D5. Every owner signs in once before Friday; list who has not
- [ ] D6. One-page auction guide + how-to message for owners (draft to Nikhil first)

**E. Fri 18 — dry run (no new features after this)**
- [ ] E1. Separate test season, never the real board: full cycle on the hall laptop and screen, 20+ lots
- [ ] E2. Try every problem: wrong team, undo a sale, unsold then re-listed, tender, top-up, full squad, purse finished
- [ ] E3. Pull the internet out mid-lot; switch to the second connection; run 3 lots on paper and enter them after
- [ ] E4. Time 10 lots and set the pace for the day
- [ ] E5. Broadcast team: programme recorded locally, clock matched to the auction log
- [ ] E6. Print: player list by round, 12 team sheets, blank bid sheets, tender slips, chits
- [ ] E7. Lock the code; backup of the database and the final list on a pen drive

**F. Sat 19 — auction day**
- [ ] F1. 2 hours before: both connections, hall screen, pad, sound, one test lot on the test season
- [ ] F2. Zero check: 12 teams, right purses, right owner + retained players, 0 sales
- [ ] F3. Second person writes every sale on paper; compare with the screen at each break
- [ ] F4. Backup of the results after every round
- [ ] F5. Before the accelerated rounds: every team has 18 players and 2 Legends (rule 6.9); owners sign their team sheets

**G. After the auction**
- [ ] G1. Final squads on the website and owners' portal; team sheet PDF per team
- [ ] G2. Auction Record per player (put up, bids, result)
- [ ] G3. Mails to bought players (Rs 4,000 participation fee) and unsold players; drafts to Nikhil first
- [ ] G4. Clip of each player's lot + "your auction moment" mail
- [ ] G5. Unsold list kept as the replacement pool (rule 6.8)
- [ ] G6. Supabase back to the free plan before 30 Dec

**If time runs short, drop in this order:** D3 extras, D2, clips for B players. **Never drop:** B3–B5, C1–C5, C8, E1–E3, F2–F3.

## 🔴 TOMORROW, Fri 11 Dec 2026 (Nikhil, 10 Dec night)
- [ ] 1. Revisit the SPI list (/spi re-run #2 live 10 Dec, 286 players). Open questions:
      - [x] Legends: Shashi Sehrawat and Saransh Sharma added (Nikhil, 10 Dec): 30 = 23 + 7; legends.json, rule 8.2, PDF, /spi done
      - Name tidy-ups in the DB: "Ramindersinghchahar" → Raminder Singh Chahar, "Ravi kumar dixit" → Ravi Kumar Dixit
      - Confirm CricHeroes matches: Kuldeep Diwan = "kuku diwan"; Saransh Sharma = "Saransh"; Ravi Dixit = "Ravi kumar dixit"
      - Still unrated: Gurdeep singh, Ranjan K Kochhar (empty CricHeroes profile)
- [ ] 2. Redo the Recommendation video
- [ ] 3. Decide on the auctions
- [ ] 4. Close registrations; focus on the tech side of the auction (live engine still Season 1 rules: see "NO A+ + KIT" below)
- [ ] 5. Download the final jacket sizes
- [ ] 6. Make videos on the rules and the auctions

## 🔴 RECOMMENDATIONS + RETENTIONS — to decide (Nikhil, 9 Dec 2026)
Rule: two recommendations per franchise (rule book 2.29); a retained player still in "recommendation required" counts as one of
the two; ACCI and Goan Monks closed (live in the owners' portal, 54d28c1). Count on 9 Dec: ACCI 2/2, Haryana Hammers 5, Lucknow
Strikers 3, everyone else 0.
- [ ] Deploy playful-site so the /admin "Recommendations by franchise" tally goes live (cb860f1 pushed, not deployed:
      `npx vercel deploy --prod --yes` in playful-site; the permission check refused it on the Windows PC)
- [ ] Haryana Hammers have 5 recommendations (Himanshu Sharma, Dinesh kumar Dhanerwal, Ombir Singh [already approved + retained],
      Surjeet Singh, Ankit Kumar): which two stand? Withdraw the rest (made before the two-per-team rule)
- [ ] Lucknow Strikers have 3 (Rajbir, Ranjeet Kasana, Praveen): which two stand?
- [x] Lucknow (Nikhil, 9 Dec): Hitesh Yadav = their recommended retention (counts as one of the two, retentions.json "recommended"); Rohan Diwakar fine
- [ ] Should "Under 500 · vetted" retentions count against the two as well (other teams)? The retention mail allowed ONE LinkedIn exception
      per team; two each at Haryana Hammers (Ombir Singh, Vipul Sharma), Jaipur Blasters (Hemant Balyan, Sunil Singh Chauhan),
      Lucknow Strikers (Hitesh Yadav, Rohan Diwakar); one each at ACCI, Tokyo Drifters, UP Chandigarh Warriors
- [ ] Goan Monks: no retentions on file (`owners-private/retentions.json`): have they sent their list? Deadline was Wed 9 Dec 11:59 pm
- [ ] Sunil Kumar V: marked Under 500 · vetted 9 Dec; accounts to verify his fee (UTR 133868972811), then he enters the pool

## 🔴 NO A+ + KIT (Nikhil, 9 Dec 2026)
- [ ] Deploy playful-site (rules page + PDF, /showcase, decks, /admin tally, kit mailer): `npx vercel deploy --prod --yes`
- [ ] Legend cut-off average 15? Nikhil to look at the 36 pool players averaging under 15, then decide (rule 8.8 unchanged till then)
- [ ] Record the new Playing Combination video (script: Downloads/SDLL/SLL-2 Playing Combination - script v2 (9 Dec 2026).md); check the Legends + Recommendations videos for A+ lines
- [ ] Live auction engine for SLL-2: SDLL_RULES + database auction_rules still Season 1 (A+ etc.): align to Legend / A / B before 19 Dec
- [ ] Clean or delete the stale rule drafts in docs/rules/ (still say A+)
- [ ] Team kit mails: reply-by date from Nikhil, then send per team (`kinds=kit`), then remove the temporary route
- [ ] Kit gaps: Tokyo #6 twice (Vikram Chadha, Saurabh Anand), Jasneet #611; Ayush Jagga no kit details; Sameer Bhalla, Aditya Sharma, Sunil Bansal, Nikhil Raina not registered
- [ ] Five places short: Gurugram Gladiators 4/5, Delhi Giants 2/5, Goan Monks 2/5, Punjab Royals Legends 2/5; Franchise 10 not on the directory

## ✅ DONE 4 Dec 2026
- [x] Owners' Circle tab (photos, intros, phone/WhatsApp/email; contacts in private bucket owners-private, never git) — Ravinder Nandal added to Punjab Royals
- [x] Plan: all batting owners incl. all-rounders in the top order
- [x] Auction board/console skip Diplomats + "(name TBA)" teams (`onAuctionBoard`)
- [x] Owner sign-in page: no site menu; share card for /owners; pink Ball Library button
- [x] playfulventures.co.in/admin/owners analytics; www.cricvideos.in front page redesign with SLL Owners Log In card
- [x] All 11 owner logins force a password change after the first sign-in (Nikhil, 4 Dec)
- [x] Kanishk Sheel full-admin login `kanishksheel`; Punjab Royals renamed Punjab Royals Legends (login unchanged); Plan-tab how-to video (Downloads/SDLL)
- [ ] OPEN: set SLL_OWNER_SSO_SECRET on ycwism-lms + gurugram-spartans-auction (Vercel) so Ball Library signs owners in
- [ ] Owners' Circle is ADMIN-ONLY (work in progress, 4 Dec). Open it to owners once the last 3 teams' owners are added: in war-room/page.tsx set `seesCircle` back to admin || own-team owner (not Demo), and in OwnerPortal.tsx drop the canRecord switch + "soon" badge on the owners tab.
- [ ] OPEN: Franchise 10/13/14 names + owners; Franchise 10 owners (Saransh Sharma, Saurabh Malik) into the Owners' Circle; schedule for groups of 7

## AUCTION DAY — replaced by "AUCTION PLAN" at the top (15 Dec)

## 🟢 OWNER COMMS + KICK-OFF PLAN (Nikhil, 29 Nov 2026) — doing these one by one
**Mails to owners**
- [ ] ON HOLD (Nikhil, 1 Dec): Mail 1b owner welcome — Haryana Hammers (Bharat, Mandeep, Bhupender: welcome as owners + correction "you're already registered") and Anubhav Attri (Lucknow). Draft: ~/Downloads/SDLL/Teams & Owners/SLL-2 Mail 1b - Owner welcome (Haryana + Anubhav).md. Open: OK to mail Anubhav? owners "not put up for auction" correct? one-line clarification for Vishal, Tokyo ×3, Prashant (got both pool + owner mails)?
- [x] DONE 2 Dec: Delhi Giants owner Chetan Sharma's real email received; owner welcome (Mail 1c) sent, Cc Parakh. Was: the Delhi Giants owner Chetan Sharma's real email. Mail 1 on 30 Nov went to a DIFFERENT Chetan Sharma (a Sarda/USCL player in the master file), matched by name by mistake; never reuse that player's address for the owner. Once the email arrives, send him Mail 1 (Delhi Giants version).
- [ ] Registration promo mailer to the 599 unregistered master-file players: draft v3 with the video thumbnail (YouTube Short + playfulventures.co.in/mail/sll2-5000-video.jpg). Draft in ~/Downloads/SDLL/Teams & Owners/. Waiting for Nikhil's OK and a test copy.
- [ ] ON HOLD: Player welcome mail to the ~111 approved pool players (owners excluded). Draft: ~/Downloads/SDLL/Teams & Owners/SLL-2 Mail - Player welcome (pool).md. Open: wording, Bcc admin@ only, re-send to later approvals
- [x] Owners tagged on the portal: Prashant Yadav, Anubhav Attri (Lucknow); Bharat Sharma, Mandeep Sangwan, Bhupender Singh (Haryana) — 1 Dec
- [x] Owners' portal Live pool: **Download Excel** (every stage, no phone/email/photos) — 1 Dec
- [x] /admin/owner-activity: owner sign-ins, minutes, tabs, Excel downloads, recommendations, XII saves, AI, library + Excel report — 1 Dec
- [x] supabase/owner_activity.sql run in the SQL Editor — activity log live 1 Dec
- [x] Mail 1 — Welcome · SENT 30 Nov from kanishk.sheel@ (cc nikhildhingra@ndpms.in, admin@) to 10 teams; Anubhav + Prateek not sent this time; Mandeep/Bhupinder via Bharat
- [x] Owners' Portal login mail · SENT 10 Dec from admin@ via league-mailer `notice` (one per franchise, 34 owners, link www.cricvideos.in/owners). Fresh passwords for delhigiants (renamed from delhivajras), goanmonks, upwarriors, keiindia (new); others keep their own. Not reached: Mandeep Sangwan (bouncing), Gaurav Gupta KEI (no email)
- [ ] Mail 2 — Video shoot
- [ ] Mail 3 — Submission of team name
- [ ] Mail 4 — Submission of owner name with a brief profile
- [ ] Mail 5 — Submission of retention player list
- [ ] Mail 6 — Jersey selection and freezing
- [ ] Mail 7 — Women engagement update to owners

**Session topics**
- [x] Topic 0 — Registration closes **Mon 7 Dec**, no extension (Nikhil 30 Nov: 7 Dec, matches site/rules/video)
- [ ] Topic 1 — Revisit the SLL-2 rules
- [ ] Topic 2 — Auction portal
- [ ] Topic 3 — Analytics tool
- [ ] Topic 4 — Owner combination: up to 5 own players (owners + retained) start the auction, 3 A + 2 B; only ONE of the five may be under 40; exceptions case by case, only if fair to every franchise (Nikhil 30 Nov)
- [ ] Topic 5 — ₹20 lakh winning prize split Owner 60 : Player 40 (= ₹12L owners, ₹8L players — matches the ₹8L on the register page)

**Sessions**
- [ ] Session 0 — **Wed 2 Dec, 9 pm**: owner kick-off meeting, minimum 1 owner per team · Google Meet link is in Mail 1
- [ ] Session 1 — MWF sessions: **Fri 4, Mon 7, Wed 9, Fri 11 Dec** (kept out of Mail 1, Nikhil 30 Nov)

## 🟠 DO MON 30 NOV MORNING — not before (Nikhil, 29 Nov 2026)
- [x] **Search box on /admin** — already live (23 Nov): name, phone, email, UTR, CricHeroes link, team; vetters can't search email/UTR.
- [x] **Age bar chart on /admin (playful-site)** — LIVE 30 Nov (src/components/AgeChart.tsx in both apps, 10-team targets): count of SLL-2 registrants **Under 35 · 35–39 · 40+** (age on Sun 7 Mar 2027, Rule 3.1), each bar split **paid vs not paid** (awaiting payment / stopped at payment), with a **target line per bracket** for a successful auction.
  - Targets — **10 teams** (Nikhil, 29 Nov: "consider 10 team ... 2 are of diplomats"), SLL-2 Rules §4 squad of 18 → **180** players: Under 35 (all A+, max 2 per squad) → **20**; 35–39 (max 4 in XII, ~6 per squad with cover) → **60**; 40+ the rest, incl. ≤2 Legends per squad → **100**. With ~15% surplus for unsold depth: ≈ **23 · 69 · 115, ≈ 207 total**. Ask Nikhil: do the 2 Diplomats teams buy from the pool like the other 8? If not, the pool target is 8 × 18 = 144 (16 · 48 · 80; +15% ≈ 18 · 55 · 92).
  - Design = SDLL Brand Kit v2 Midnight Stadium (Oswald/Barlow, midnight strap with legend-red rule, crimson bars, royal blue ONLY for Under 35, gold hatch = 15% spare). Approved look: preview https://claude.ai/artifact/NAoPRTTGVGWm1dRsj2E8SC
  - [x] LIVE 30 Nov · **Same chart on the owners' Live pool page too, towards the bottom** (Nikhil, 29 Nov) — src/app/war-room/LivePool.tsx, above the marker key. Owners already see paid / payment-pending in the Live pool, so the paid split is fine there; counts only, never DOBs. Build one shared component for both apps' data (registrations + player_master DOB fallback, age on 7 Mar 2027).
  - Keep it out of the vetter view if it shows payment split (vetters see no payments).

## 💸 BILLING
- [ ] **Supabase: DON'T RENEW PRO** — org 'Nikhil Dhingra' upgraded to Pro on 30 Nov 2026 for one month only (free-plan egress hit 11.98 GB / 5.5 GB; cause = Live pool re-downloading photos every 30 s, fixed 30 Nov). Downgrade to Free after the 19 Dec auction, before ~30 Dec renewal; check Usage egress < 5 GB first. Cloud reminders 22 Dec + 28 Dec 10:00 IST.

## 🔴 TOP PRIORITY — owners' page (Nikhil, 25 Nov 2026) · owner logins go out EOD 25 Nov
- [ ] **AI feature + suggestions chat bot for owners** — link it (ANTHROPIC_API_KEY on Vercel, AIChat on every owners' tab) **by Wed 16 Dec 2026, 3 days before the 19 Dec auction**. Cloud reminder set for 16 Dec 10:00 IST (claude.ai/code/routines/trig_01AxpbTAbmC7qYA7ahEnKoSp).
- [x] **Plan = the owner's own squad of 18** (LIVE 25 Nov): playing XII in batting order grouped Top order · Middle order · Lower-order hitters · Bowlers, **+ 6 bench (squad of 18 is mandatory)**. Old strategy cards / batting order / bowling attack / to-buy removed.
- [x] **Owners go in first, compulsorily** — owner marker on /admin (registrations.owner_team) → placed in the XII automatically, can Move (menu), can't be removed. Unregistered deck owners named in a note.
- [x] **Right column = sorted recommendations** for the tapped slot/role (Openers, Top order, Middle, Keepers, Finishers, All-rounders, Pace, Spin, All bowlers, Best overall for the bench) + search + age / category / hide-unpaid filters; "+ Wishlist" drops the player into the squad.
- [x] **Syncs phone + laptop**: api/owner-xii → private Storage bucket `owner-plans` (one JSON per login+team, 18 slots; old 12-slot saves padded).
- [x] **Categories per the SLL-2 rules**: age on Sun 7 Mar 2027 → Under 35 / 35–39 / 40+; Under 35 = A+; Legend = 60+ or career avg < 10 and SR < 100; others "A/B · SPI pending". Plan tiles = squad 18 (Legend 2 · A+ 2 · A 6 · B 8, SLL-2 bases). Rules check: squad of 18, ≤2 Legend, ≤2 A+; XII ≤1 under 35, ≤4 aged 35–39, ≤1 Legend in the top 4, 6-A cap note, no owner under 35.
- [x] **Live pool**: Payment pending tab (awaiting_payment registrations + players who stopped at the payment step, from registration_starts); marks on every row; **10 / 20 / 50 per page** with Previous/Next.
- [x] **Marker key** at the foot of Plan + Live pool.
- [x] **War Room = work in progress** for owners (coming-soon card; admins still see it with a banner). Default tab is now Plan.
- [ ] **Before 19 Dec: the LIVE BOARD still runs Season 1 rules** — `SDLL_RULES` in src/lib/auction/rules.ts (squad 16–25, caps 3/8/13/3, bases 30K/20K/10K/5K) and `auction_rules` in the database. Align both with `SLL2_SQUAD` (needs SQL), then open the War Room to owners.
- [ ] When SPI is published: replace "A/B · SPI pending" with the real A / B per player and add the A 6 · B 8 checks.
- [ ] **Owners list from Nikhil (25 Nov)** in franchises.ts: ACCI = Vishal Salgy, Russell A Stamets, Pradeep Mahalawat · UP Warriors = Sandeep Kumar, Gaganpreet Singh, Vished Banger · Tokyo Drifters (marked) · Lucknow = Prashant Yadav, Luvi Grover · Punjab Royals = Sunil Bansal · Gurugram Gladiators = Ayush Jagga, Prateek Suneja. Still to place: #10 Parakh Kapoor (team?), #11 Saurav Suneja (Jaipur Royals? Hemant Kumar still listed), #12 Team E2E (confirmed — which slot, owners?), #7–9 blank, Diplomats 1/2 open. Only Vishal Salgy + Luvi Grover (+ Tokyo Drifters) are registered and marked; mark the rest on /admin as they register (Ayush Jagga stopped at the payment step).
- [ ] Owner logins: Diplomats 1/2, SLL 13/14 still have no owner linked; Sachin-style test owners under 35 will show a red rules warning (no owner may be under 35).

## MASTER LIST — SLL-2 workstreams (Nikhil, 5 Nov 2026)
Strategy + status live here; work happens in separate sessions. Key dates (auction moved 12 → 19 Dec on 8 Nov): registration closes **7 Dec** (extended from 29 Nov on 27 Nov 2026) · auction **Sat 19 Dec** · opener **Sat 23 Jan 2027** · final **Sun 14 Mar**.

**Owners group**
- [ ] Rule book — issued 3 Nov, live at playfulventures.co.in/rules (disclaimer added 5 Nov). Next: send to owners group. Settled 5 Nov: A+ inside the 6-A XII cap (max 4 A with an A+), owners/retained cost = category price, no owner may be under 35
- [ ] Official list of teams + owners — PDF issued 5 Nov (`~/Downloads/SDLL/Teams & Owners/`). Waiting: Chennai owner spelling (Vasant/Vasanth), ACCI owners, Diplomats 1/2 owners, Puneet's team name, team #14

**Sponsorship**
- [ ] KEI update — status to come from Nikhil
- [ ] Sponsorship deck — Aug deck is out of date: 14 teams, 45 matches, 23 Jan–14 Mar, Essex Farms, SLL-2 name; placeholders still open (S1 recap, reach, contacts)

**Tech**
- [ ] Registration form — public again 5 Nov at ₹1,000; daily vetting until 7 Dec; UAT test rows still in DB (leave until Nikhil says)
  - [x] **Split into two pages — LIVE 7 Nov 2026** (v4 SQL run 6 Nov). Admin "Payment pending" tab = follow-up list; unpaid rows never reach the owners' pool. Was: page 1 = all details + uploads, validated and saved as a pending registration; page 2 = payment (QR / UTR / screenshot) attached to that saved row. Reason: players have paid but the form never got submitted — payment sits inside the long form and every check runs only after paying. Admin should list "details saved, payment pending" so the team can chase them
  - [x] **"What you get" section — LIVE 7 Nov on the payment step (page 2), not the top of /register:** make the page enticing — list what ₹1,000 and ₹4,000 buy; items to be confirmed by Nikhil before they go on the page
- [ ] Auction day portal — owner logins: 10 of 14 linked 7 Nov (`scripts/sll2-owner-logins.mts`; all on one common starting password with a forced change at first sign-in, `scripts/sll2-owner-reset.mts`, 7 Nov; username list in ~/Downloads/SDLL/Teams & Owners/; Diplomats 1/2, SLL 13/14 wait for owners), dry run on a test board, sponsor swap, SLL-1 maroon leftovers, Auction Record + lot clips

**Finance**
- [ ] Clear invoicing — 40% advance (₹4 L + GST) to Playful Ventures; franchise fee collection status per team
- [ ] Ground booking — Essex Farms for every match day 23 Jan–14 Mar (slots, deposit, written confirmation)

**Marketing**
- [ ] Social media strategy — registration push to 7 Dec, auction-night content, season calendar; handles for the site footer

## Owners' meeting — Fri 30 Oct 2026 (Vivanta by Taj, Dwarka)
Agenda order: 1 Registration → 2 Owners Portal + Ball Library demo → 3 Auction rules → 4 League rules → 5 What the ₹5 lakh fee buys → Q&A + next steps.
Dates now: auction Sat 12 Dec 2026 · opener Sat 16 Jan 2027 · final Sun 7 Mar 2027 (45 matches: 42 league + 2 semis + final; 16 match days, 8 weekends).

**Must decide first (Nikhil, by Thu 29 Oct)**
- [x] Fee vs purse settled (Nikhil, 28 Oct): franchise fee ₹5 L; purse ₹5 L, extendable by ₹1 L to ₹6 L at the owner's choice. Owners deck updated.
- [ ] Freeze auction numbers: purse, ₹1 L top-up, category bases/caps, max bid, squad size (deck says "up to 18", PDF says "16–25")
- [ ] KEI/Texas group placement + names for Franchise TBA 1/2
- [ ] Who presents which section; 30-min run-through Thu 29 Oct

**1. Registration (explain first)**
- [ ] 1 slide: player flow — search name → returning player confirms / new player fills form → ₹ fee → vetting → category → auction pool
- [ ] Live numbers on the day: registered / vetted / pending (from /admin)
- [ ] Ask owners to push their own players to register before 7 Dec; share the link + QR
- [ ] Answer ready: who vets, how categories are set, what an owner can see about a player

**2. Owners Portal + Ball Library — tour and demo**
- [x] Demo owner login: username `demo` → Gurugram Gladiators (was Spartans) (`scripts/demo-owner-login.mts`), 10 targets seeded; owners can't record, live board untouched — 30 Oct
- [x] Demo unlinked from Gurugram Gladiators; real login `gurugramknights` — 7 Nov
- [ ] Leftover sale on the SLL-2 board: Amit Sehrawat → Gurugram Gladiators ₹6,000 (shows in War Room) — Nikhil to say keep or undo
- [x] 14 teams per the owners' meet deck (`scripts/sll2-teams-oct30.mts`): SLL 10, Diplomats 1/2, SLL 13/14, Gurugram Gladiators, Chennai Thalaiva, Punjab Royals; owners on the landing cards; every purse ₹5 L + ₹1 L top-up — 30 Oct
- [x] Owners: /plan squad planner (5 strategies, XII field map, Going for him / Hold / Reject) + War Room live decision card (verdict, XII impact, ceiling, chance, Why/Risk/Alternative) + AI scout chat (off until ANTHROPIC_API_KEY is set on Vercel) — 30 Oct
- [x] Owners' portal v2 (30 Oct): SLL-2 brand kit app-wide; new login; /owners home (franchise, purse, Plan / Live pool / War Room / AI scout cards); /war-room = one page with Plan · Live pool · War Room tabs, AI scout on every tab; Live pool = registrations as Selected / Under review / Rejected (no contact, DOB, Aadhaar, fee or vetting notes; 99999… test numbers hidden)
- [ ] Header still shows 'Register' to signed-in owners on phones (DEMO_MODE nav) — decide
- [ ] Big screen, operator pad, squad builder and player card still carry some hard-coded SLL-1 maroon
- [ ] Auction rules in the app still SLL-1 style (squad 16–25, A+/A/B/Special, base 30K/20K/10K/5K); owners' meet deck says squad 18 (Legend 2 · 40+ 8 · 35+ 6 · 30+ 2), playing 12, bases Legend 15K · 40+ 20K · 35+ 35K · 30+ 35K, tender + chit draw at max — align War Room + planner
- [ ] Planner/War Room pool is still the Sarda/SCCL stand-in pool; swap in vetted SLL-2 registrants (no-data players get flagged automatically)
- [ ] Plan calls (going/hold/reject) live on the owner's device only; a plan_calls table would sync phone + laptop
- [ ] Logos for UP Warriors, Gurugram Gladiators, SLL 10, Diplomats 1/2, SLL 13/14 (lettered crests until then); real names for SLL 13/14 (SLL 10 = Tokyo Drifters, 5 Nov) and the Diplomats teams
- [ ] Script: Scouting pool rankings → player profile → War Room (purse, max safe bid, open slots) → My Squad
- [ ] Ball Library: one Season 1 match — ball-by-ball video, pitch map, wagon wheel
- [ ] Backup: screen recording of the full demo in case Wi-Fi fails; laptop + HDMI + hotspot
- [ ] Re-enable owner logins / give each owner their login after the meeting (button was removed from the site)

**3. Auction rules**
- [ ] Un-park the auction rules (legal-brief "On hold" tab) and finalise a 1-page rulebook
- [ ] Cover: purse + top-up, categories and base prices, bid increments, max per category, RTM/retentions (if any), unsold players, minimum squad, payment deadline
- [ ] Mock auction of 3–4 lots on the hall screen to show how bidding works

**4. League rules**
- [ ] 1-page playing conditions: ID check (no age rule stated anywhere; form silently refuses under-30 DOBs), overs, powerplay, ball, timings (8:00 / 11:30 / 3:00), reporting time, walkovers, rain rule, umpire/scorer, code of conduct, fines (blank until lawyer)
- [ ] Format slide: 2 groups of 7 → 42 league → 2 semis (A1 v B2, B1 v A2) → final; points + net-run-rate tie-breaks
- [ ] Hand out the match schedule PDF (Downloads/SDLL/SLL-2-Match-Schedule.pdf)

**5. Why ₹5 lakh — what owners get (most important)**
- [ ] Rebuild the Season 2 budget for 14 teams / 45 matches / 16 match days (old one is 12 teams / 69 matches / 24 days)
- [ ] One slide "Your ₹5 L fee vs what we spend per team": lead with Season 1 cost over ₹1.5 Cr (Nikhil OK to share, 28 Oct); recalc S2 per-team figure; sponsors + Playful Ventures cover the gap
- [ ] One slide itemising the package: ground + umpires + scorers, catering, live stream with commentary every match, kits, trophies/awards, ₹20 L prize pool, 3 events (meet, auction night, gala), Owners Portal + Ball Library + player stats, social coverage, branding
- [ ] Season 1 proof: photos (gallery), stream links, Instagram numbers (fill the [__] on the owners' deck)
- [ ] Payment terms: amount, GST, due date (before the auction), UPI/bank details (Playful Ventures ICICI QR)

**Material to print / bring**
- [ ] Owners' meeting deck (new — agenda above), the sponsor deck, schedule PDF, rulebook drafts, QR to register
- [ ] Re-export "SDLL Season 2 — Team Ownership.pdf" (still says 2 Jan auction and 3–4 Apr finals)
- [ ] Sign-up sheet: owner name, team, contact, payment date

- [ ] Big screen Ball Library reel (30 Oct): `src/data/ball-reels.json` is a snapshot. Re-run `python3 scripts/build-ball-reels.py` after library merges (and after `open-library.mjs`) so new clips reach the hall screen. Uses the OPEN manifest, so Spartans-locked matches never show.
- [ ] **Offline big-screen clips for the final pool (~400 players)** (asked 30 Oct). Once the final list is locked: cut each player's top ~10 balls straight out of YouTube with `yt-dlp --download-sections` (only the 7.5 s windows, not whole matches) at 720p → ~4,000 clips, ~10 GB, one overnight run. Store on the auction laptop; the big screen plays local files with no YouTube. Players with no library footage simply show their photo card (Nikhil, 30 Oct: no extra tagging for them); today 304 of the 1,000-player pool have clips. Check name matches by hand: library names can be handles (e.g. "@Vinny" = Vishal Dullu, ALIAS in `build-ball-reels.py`).
- [ ] Decide: run big screen + admin on a local machine on auction night (owners' portal stays online). Demo stays online for now.

## Domain and hosting (Playful Ventures)
Decided 27 Oct: domain **playfulventures.co.in** (bought on GoDaddy). Root + www = new light site
(Vercel project `playful-site`, repo ~/Claude/playful-site: landing + registration only, static, bom1);
sdll.playfulventures.co.in = this auction app (added to this Vercel project; `/` redirects to /spartansscout).
- [ ] Add DNS at GoDaddy: A @ 216.198.79.1 and A @ 64.29.17.1 · CNAME www → fe9ab22b5d477a69.vercel-dns-017.com
      · CNAME sdll → f47687d2359c322b.vercel-dns-017.com (keep GoDaddy nameservers so Gmail MX can go there too)
- [ ] Re-run `npx vercel domains verify` for all three once DNS is in
- [ ] playful-site has no GitHub remote yet (repo creation was blocked) — create a private repo and connect it, or keep deploying with `npx vercel deploy --prod`
- [ ] Registration form exists in both repos — the auction app's /register should point to playfulventures.co.in/register (or be removed) once DNS is live
- [ ] Fee wording: site still says "registering is free, ₹3,000 if selected"; Season 2 plan is ₹1,000 at registration + ₹4,000 if selected (changed from ₹3,000 on 2 Nov) — needs a payment step or wording decision
- [ ] Google Workspace (Base) for 2–3 mailboxes + aliases on playfulventures.co.in
- [ ] Decide whether the portal later serves at the subdomain root (needs a basePath change; ndpms.in/spartansscout would then need a rewrite update)
- [x] Avoid "playfulauction" — playfulauction.com is an unrelated adult chat/auction site

## Registration v2 on playfulventures.co.in (27 Oct 2026)

- [ ] **⏸ Ship the simple stage filters (admin + owners' pool) when Nikhil gives the command** — branches `simple-stages`, steps in HANDOFF.md "READY, NOT LIVE"
- [ ] **/register (19 Nov, Nikhil): ~~₹1,000 fee strictly non-refundable~~ (LIVE 19 Nov, T&C v3.0) and ~~restricted professions~~ (LIVE 19 Nov as a declaration tick, T&C v3.1; + sole proprietors) only on a franchise owner's recommendation + Organising Committee approval** — full spec in HANDOFF.md "NEXT ON THE MAC"
- [ ] **UAT → launch (added 2 Nov 2026):** registration is in test mode — fee ₹10 (`FEE_NOW` in playful-site `src/app/register/shared.ts`) and every Register button hidden (`REG_PUBLIC = false`); /register still works by link. Before opening: fee back to ₹1,000, `REG_PUBLIC = true`, delete Nikhil's test registrations, redeploy.
- [ ] Staff login for registration admin: decide between sharing `sdlladmin` (also unlocks the auction admin and operator pad) or a separate staff account.
Built in ~/Claude/playful-site (not deployed until the two blockers below are done).
- [x] UPI: ICICI Eazypay merchant QR (MSPLAYFULVENTURESPRIVATELIMITED.eazypay@icici) wired in, 27 Oct
- [x] registration_v2.sql run 27 Oct; v2 deployed and tested end to end with a dummy entry (deleted)
- [ ] Nikhil pays ₹1,000 once via the form's UPI button to confirm the pre-filled amount works on the Eazypay QR (fallback: show the bank's own QR, player types the amount)
- [ ] Admin queue (/admin/registrations in this app): show selfie thumb, employer/designation, Instagram, pro declaration,
      UTR + payment screenshot, a "fee verified" button (fee_status), and vet_status/vet_notes with approve/hold/reject
- [x] This app's /register redirects to playfulventures.co.in/register (27 Oct)
- [ ] Razorpay: open Playful Ventures' account (KYC), then swap the UPI step for checkout + webhook (auto fee_status)
- [ ] Lawyer to review T&C v2 (live as "v2 · 27 Oct 2026"; courts still say Gurugram — confirm) → bump TERMS_VERSION
- [ ] Core team for the landing "About us": names, roles, one line each, portraits → src/app/team.ts
- [ ] Registration closes 20 Dec 2026 23:59 IST (REG_CLOSES in shared.ts; form + server both enforce it)

## Daily player vetting (every day while registration is open — run with Claude)
Rule: no professional cricket in the last 15 years (international, IPL/franchise T20, BCCI first-class/List A/T20,
state or zonal teams at any age group, paid contracts). Non-corporate profiles may be rejected.
1. Pull registrations with vet_status = 'unchecked' (new since yesterday).
2. Face check: download each 1080px selfie, run macOS Vision face detection (Swift, like scripts/comms/ocr3.swift):
   exactly one face, face ≥ 15% of the frame, not blurred → face_check; anything else → ask for a new selfie.
3. Corporate check: LinkedIn URL is a /in/ profile; employer + designation present and plausible; open LinkedIn by hand
   for anything thin (LinkedIn blocks automated reads).
4. Cricket footprint deep search, per player (name variants × city × age/DOB):
   ESPNcricinfo player search, CricketArchive, BCCI domestic scorecards (Ranji / Vijay Hazare / Syed Mushtaq Ali /
   Cooch Behar / Vinoo Mankad / CK Nayudu), state association sites, IPL and franchise T20 squads, Wikipedia,
   news ("<name>" + "Ranji" / "U-19" / "state team" / "selected"), YouTube, Instagram bio.
   CricHeroes: open the player's own link by hand only (no scraping) — look for BCCI/state-affiliated tournaments.
5. Score each hit: name + age/DOB + state/city match → CLEAR / REVIEW / FLAGGED; save evidence URLs in vet_sources and a
   one-line reason in vet_notes. Compare with the player's own pro declaration — a hidden match = reject (T&C §false declaration).
6. Daily report to Nikhil: new registrations, fees to verify, flagged players with evidence; admin decides.

## Daily clip prep for the auction big screen (every day while registration is open — Nikhil, 7 Nov 2026)
- [ ] Each day: take the new live registrations, match them to Ball Library players, rerun `scripts/build-ball-reels.py`, and download only the new players' clips (wickets, sixes, fours) with the local clip helper (`scripts/nd-clips/`, yt-dlp + ffmpeg, on Nikhil's machine)
- [ ] Store clips locally, one folder per player, with a manifest of who is done (runs stay incremental); list players with no footage
- [ ] Before 19 Dec: big screen `/auction/reel` plays the LOCAL files from the auction-night machine, not YouTube; full offline lot test

## Master player file and CricHeroes stats (27 Oct 2026)

- [x] Master player file for the core team at playfulventures.co.in/admin/players (admins only): all 1,014 players in player_master with S2 registration matched in, new S2 players added live; Excel "master file" download.
- [x] Returning players whose CricHeroes link is on file (921 of 1,014) aren't asked for it again.
- [ ] **CricHeroes stats daily** — Nikhil wants stats refreshed every day. Blocked on the source: we don't scrape cricheroes.com. Options: (a) ask CricHeroes for an official data feed / organiser API; (b) a daily upload of CricHeroes exports (leaderboard PDF/CSV) in the league admin that updates player_master.stats. Waiting on Nikhil's pick.
- [ ] Individual admin logins for the core team (Deepak, KD, Dilip, Piyush, Sajal, Hariom) instead of sharing sdlladmin — offered.

## Face photos for every player, loading instantly
- [ ] Every Season 2 player now uploads a selfie (returning players too); the browser makes a 1080px JPEG + 384px WebP (~25 KB)
- [ ] On approval, copy the 384px WebP to a PUBLIC "faces" bucket as faces/<player-id>-<hash>.webp (cache 1 year,
      immutable) and set scout_players.photo_url to that CDN URL — no next/image proxy hop on auction night
- [ ] Auction board + screen: preload the next 3 lots' faces (new Image()) so the next player appears instantly
- [ ] Backfill: list pool players with no face photo; WhatsApp them the registration link
- [ ] Rule book: squad max is 18 (Nikhil, 27 Oct) — `auction_rules` still has the old squad sizes; update with max_bid 1.5L

## Quotation and contract
- [x] League entity for all legal agreements = Playful Ventures Pvt Ltd (Nikhil, 11 Oct); legal brief for counsel: https://claude.ai/code/artifact/975f6099-a6fc-4e4a-8fa7-dfbd1387e7e5
- [ ] Auction Rules & Regulations — ON HOLD (Nikhil, 11 Oct: rules still change a lot). Notes parked in the "On hold: Auction rules" tab of the legal brief; finalise and send to the lawyer before the 19 Dec 2026 auction
- [ ] Confirm the company spelling: "Foundary Tek Private Ltd" vs "Foundry" (must match the incorporation certificate)
- [ ] Add GSTIN, CIN and registered address for Foundary Tek and Playful Ventures to the quotation header
- [ ] Confirm my suggested numbers: ₹2.5L per season from Season 3, ₹4,000 per match for the Ball Library
- [ ] Send the quotation (PDF: ~/Downloads/nikhil/SDLL & USCL/Quotation/SDLL-Portal-Quotation-Foundary-Tek.pdf)
- [ ] Meeting and demo with Playful Ventures
- [ ] Draft the MSA + SOW (Foundary Tek ↔ Playful Ventures): IP stays with Foundary Tek, non-exclusive licence, 40/40/20
- [ ] Lawyer review, e-stamp / eSign
- [ ] Invoice the 40% advance (₹4,00,000 + GST)
- [ ] Keep the work register up to date — add every product change and service the day it's delivered: https://claude.ai/code/artifact/309e6ebf-c086-4b96-8d4c-91700e7e725f (bill to Playful Ventures Pvt Ltd; services at ₹2,500/h, est. hours to confirm)
- [ ] Raise change requests for the built Phase 2 add-ons (venue mode ₹85,000, War Room/squad tracker ₹1,48,750) and the services (₹1,70,000 est.) before invoicing

## Portal — before the Season 2 auction

- [ ] **Schedule moved (3 Nov): season now 23 Jan → 14 Mar 2027, one match per team per weekend, no Republic Day game** (semis 13 Mar, final 14 Mar). Sites + owners page updated; still to update: partnership/sponsor deck, owners' Slides artifact deck, rule book, lawyer brief. Also swap the venue there: Sportscube → Essex Farms Cricket Club & Academy, Chhawla (3 Nov; S1 mentions stay). Venue Partner logo on both sites is a stand-in wordmark (`brand/sponsors/essexfarms.png`) until the club's real logo arrives.

### Auction evidence for every player (Nikhil, 2 Nov 2026 — "dont forget")
Why: the ₹1,000 registration fee is refundable only if the organisers reject a profile. Once a player is accepted into the pool it is not, bought or not, so every player needs a record that they were accepted and actually put up at the auction.
- [x] **Dated "Approved: you're in the pool" email** (live 2 Nov): sent from playfulventures.co.in admin on Approve, states the date and time (IST) of acceptance and that the fee is no longer refundable.
- [ ] **Auction Record per player** (in the system): one page per player built from `auction_event` — put up at (time), base price, every bid (team, amount, time), final result SOLD to team at ₹X or UNSOLD. Save as PDF, link it on the player's admin card on playfulventures.co.in, attach it to the post-auction mail. Needs the timeline logged reliably on 19 Dec (operator pad events already timestamp put_up / bid / sell / unsold / undo; make sure undo/reverseSale stay in the record, never deleted).
- [ ] **Video of every lot, cut to cut** (decided 2 Nov): source = the auction's **YouTube live broadcast** (5–6 camera switched programme, room + big screen). One clip per player, **exactly from their put-up to their SOLD/UNSOLD** — no pre-roll, no break footage, nothing else from the stream. Cut points come from `auction_event` times; sync the stream clock to the auction log with a marker (big-screen sync flash / first lot) and check the offset on a few lots before cutting all ~400. A player re-auctioned after going unsold gets both lots joined in one clip. Prefer the switcher's local programme recording over the YouTube VOD if available (full quality, no live-stream dropouts). Test on a dry run before 19 Dec.
- [ ] **Ask the broadcast team:** can the vision mixer **record the programme feed locally** as well as streaming it? That copy is full quality with none of a live stream's dropouts. If yes, cut from it; if not, use the YouTube recording.
- [ ] **Dry run before 19 Dec:** a few test lots with the cameras live and streaming, to confirm the clip cuts land exactly on put-up and SOLD/UNSOLD. Never use the live SLL-2 board for this (test season or DEV_FIXTURE).
- [ ] **9:16 reel per player** from that clip (crest, player card, bid ticker, SOLD/UNSOLD stamp). **Private — not posted publicly**; sent only to the player.
- [ ] **"Your auction moment" mail** after the auction (approved 2 Nov): each player privately gets their cut-to-cut clip + reel + Auction Record.
- [ ] **T&C wording for the lawyer:** (1) "Once your profile is accepted into the auction pool, the registration fee is not refundable, whether or not a team buys you." (2) consent to the auction being recorded and clips used as a record and for league promotion.
- [ ] Check the live board shows exactly the 12 SDLL teams (Lucknow and Bhojpuri are in the DB)
- [ ] Header shows "AUCTION LIVE" because a lot was left live on 29 Sep — pass/withdraw it before demos
- [ ] Link the 12 team owner logins (2 done: ACCI, Bengal Tigers) — need the other 10 owners' emails
- [ ] Set DEMO_MODE = false at launch (src/app/site-config.ts)
- [ ] 32 players still show initials instead of a photo
- [ ] More Kanishk award photos for the carousel (candidates on the picker: 23, 43, 44–56, 59–62)
- [ ] Season 2 auction numbers (Nikhil, 27 Oct; subject to change until 1 week before the auction): purse ₹5,00,000 + optional ₹1,00,000 top-up (max ₹6,00,000; changed 28 Oct); top bid ₹1,50,000 per player. `auction_rules` still has max_bid 4,00,000 and new-team default purse_total is 3,00,000 (admin/teams/actions.ts) — set both before the dry run
- [ ] Instant SOLD clips for Instagram (quoted 13 Oct, FT-Q-2026-02 Part A features 50–55, inside the ₹5L Portal): on every `sell` event, auto-render a 9:16 reel (player photo + stats, bid war replayed, SOLD stamp, team crest + price, SDLL/sponsor branding), caption + hashtags, phone download page for the social team to post live. Need from league: Instagram handle, hashtags, sponsor logos for clips; decide if hall camera footage is added

## USCL auction — Sat 3 Oct (demo for Gurugram Spartans)
- [x] USCL season, 14 franchises, ₹3L purses, deck rules, 318-player pool + Spartans' 5 staged and switched in
- [x] War Room (/war-room): max safe bid, category slots, gaps + top-5 fits, on-the-block card, rivals, alternatives
- [x] ★ Death / ★ Powerplay stars from 26 SARDA S6 + USCL E1 matches; bowling tags; ▶ clips links (99 players)
- [x] Playful Ventures logo on CricVideos
- [x] No helper: War Room auction pad — Nikhil calls up each player and records sold/unsold/undo/RTM himself on the owner login (USCL only) — 1 Oct
- [ ] Friday 2 Oct: Nikhil solo dry run of the auction pad on his phone
- [x] USCL soft launch: owner login for all 14 franchises (`scripts/uscl-owner-logins.mts`, list in ~/Downloads/uscl-owner-logins.csv), per-owner wishlist, USCL masthead/login/nav, recording admin-only — 2 Oct
- [ ] Nikhil Tandan → Japani Tsunami ₹3,000 recorded on 2 Oct (not by Claude) — confirm real or undo
- [ ] Other 13 teams' owner/retention spends (so rival purses are exact) — Nikhil sending a screenshot
- [x] RTM: 6 existing franchises = Bengal Tigers, Chennai Thalaiva, Delhi Devil, Lucknow Lagers, Punjab Royals, Royal Challengers Gurgaon (Spartans hold none). Admin RTM panel + War Room RTM watch — 1 Oct (needs supabase/uscl_rtm.sql)
- [ ] Ask USCL: does a declined RTM still use up that franchise's RTM? (built as: only a matched RTM counts)
- [x] USCL section on the CricVideos page (?league=uscl): 96 pool players on film, by category, Bat/Bowl links — 1 Oct
- [ ] After the auction: `node scripts/league-switch.mts sdll`, set LEAGUE = "sdll", push

## League tech for other leagues — not priority (Nikhil, 15 Oct: start 16 Oct)
For league owners who reach us from the Instagram posts (08 league owners, 09 auction platform).
- [ ] Demo league: a fictional league (made-up name, teams, ~60 players, logo) on its own season — no SDLL/USCL names or real players
- [ ] Demo walkthrough: registration form → player pool → admin console → live big-screen board → War Room/owner login → results and league site
- [ ] Demo logins: a view-only owner login + an auctioneer pad that resets on a timer, so prospects can try bidding themselves
- [ ] Short screen-recorded demo video (2–3 min) + 1-page PDF pitch for WhatsApp
- [ ] Price sheet / packages: registrations only, + auction, + league site, + CricVideos ball library (base on FT-Q-2026-02)
- [ ] Onboarding checklist for a new league: what we need from them (logo, teams, purses, rules, categories, dates, domain)
- [ ] Enquiry intake: a "League tech" page or form on ndpms.in feeding WhatsApp/email, linked from the Instagram bio
- [ ] Confirm with Playful Ventures what of the SDLL build we may show other leagues (IP stays with Foundary Tek; their branding off the demo)

## Client feedback — registration form (30 Sep)
- [x] 1. Declaration: "my information is true" (checkbox) — live
- [x] 2. Consent: "I will share important documents if asked" (checkbox) — live
- [x] 3. Veg / non-veg — live
- [x] 4. Food allergies — live
- [ ] 5. "Only Shanti Devi … other leagues" — clarify: a declaration to play only SDLL this season, or a question listing other leagues played?
- [ ] 6. "Attire professional" — clarify: profile photo in professional attire (guidance on the photo upload), or a dress code for the auction night?
- [ ] 7. Animated manual video — short explainer on how to register (script + animation), embed on /register
- [ ] 8. Player Terms & Conditions + 4th tick box + "non-refundable" fee wording — BUILT on local branch `player-terms` (b4e823f), NOT live: Nikhil said wait for the lawyer (11 Oct). When approved: apply the lawyer's edits (bump TERMS_VERSION in register/shared.ts), merge to main, run the 2026-10-11 addendum in supabase/registration_schema.sql (terms_version column; the code saves without it until then)

## Landing page — content needed from the league
- [ ] A message from Kanishk / the league director (quote + photo) for the About section
- [ ] Promo or highlights video link (YouTube) for a "Watch" section
- [ ] Sponsorship contact (email / phone) for a "Become a sponsor" button
- [ ] Social links (Instagram, YouTube, Facebook) for the footer
- [ ] Season 1 reach numbers (views, followers, registrations) — only verified figures
- [ ] Owners' titles and companies for the owner cards (SARDA-style)
- [ ] More gallery photos (auction night, finals, team shots)
- [ ] Put the 12 team logos on the teams table so the live board, squads and schedule show them too

## Ideas (suggested, not yet agreed)
- [ ] Owner self-serve "Change password" (USCL franchise portal has it; ours doesn't)
- [ ] One-screen owner home in the USCL style: purse left / spent / squad / wishlist tiles, then pool with one-tap wishlist
- [ ] Share card after registering: "I'm in SDLL Season 2" image for WhatsApp/Instagram — free marketing
- [ ] Registration status check by mobile number (fewer calls to organisers)
- [ ] Excel export for admins: registrations list + kit order sheet (jersey name, number, sizes) for the vendor
- [ ] Auction countdown on the landing page; "Auction live" only when a lot is really live
- [ ] "SOLD" moment on the live board (stamp animation + sound) and a projector view
- [ ] Post-auction team sheets: one shareable page/PDF per team
- [ ] Sponsor report: page views and logo impressions per sponsor — helps sell Season 3 sponsorships
- [ ] Public player profile pages linking to their Ball Library clips

## Paid add-ons (Phase 2, only if ordered)
- [ ] AI scout chat
- [ ] Squad tracker
- [ ] Mobile app (parked): installable web app first, then Play Store

## Security
- [ ] Give the client their own admin login instead of sharing `sdlladmin`, so access can be removed per person
- [ ] Revoke the Vercel token that was pasted in chat (Vercel → Account Settings → Tokens)

## Done
- [x] Registration: live name suggestions, auto lookup on a full mobile, FAQ — 30 Sep
- [x] USCL S2 pool (319) merged into player_master: 204 matched + gap-filled, 115 new (photos copied, no phones) — master 1014 — 30 Sep
- [x] Registration: declarations, veg/non-veg, food allergies live (SQL run, tested end to end) — 30 Sep
- [x] Landing: Manoj Tiwari + Kanishk hero, countdown, road to Season 2, owners in franchise cards, mosaic gallery, live-now bar — 30 Sep
- [x] Landing page redesigned on SARDA lines in the SDLL brand kit (hero, stats, about, honours, franchises, owners, gallery, sponsors, opportunities, footer) — 30 Sep
- [x] Master admin login `sdlladmin` created (full admin; password shared in chat, not stored in files) — 30 Sep
- [x] Approved registrations → auction pool (Add to pool / Add all / Remove, category picker) — 30 Sep
- [x] Quotation with the Launch Partner Package (₹10L + GST), in the name of Foundary Tek, for Playful Ventures — 30 Sep

## 3 Oct 2026
- [x] Live board: "Still available" count (was blank); "Players signed" label
- [x] Ball Library: 14 USCL owner logins (same as auction, watch-only, expire 12 am Sun 4 Oct IST); "Back to USCL Auction" pill
- [x] RTM per rulebook: revised bid → matched / declined (pad)
- [x] Smart pool search + clickable "What we need next"
- [x] Ball Library panel (clips, phases, pitch map, wagon wheel) in the block card + profiles — library ?embed=1,
      LMS next.config.ts framing relaxed to SAMEORIGIN / frame-ancestors 'self' (Nikhil approved, TEMPORARY)
- [x] ⚠ self-reported flag on doubtful USCL stats (block card chip, pool, suggestions)
- [x] USCL auto switch-off at 12 am Sun 4 Oct IST (src/lib/league.ts USCL_CLOSES_AT): owners signed out + refused,
      admin only; ndpms.in USCL band + library back-pill hide themselves; owner library passes expire
- [ ] AFTER THE AUCTION (4 Oct): LMS next.config.ts → X-Frame-Options DENY + frame-ancestors 'none' (security back)
- [ ] AFTER THE AUCTION: `node scripts/league-switch.mts sdll`, LEAGUE = "sdll", push; remove USCL band code from cricvideos-home.tsx
- [ ] Check Shubhendu Kaushik's stats (500 mat / 20000 runs / SR 190 / econ 4 look like test values)
- [ ] 44 USCL pool players have doubtful self-entered stats (e.g. Shubhendu Kaushik 500 M / 20000 runs / SR 190 / econ 4; Vishal Tiwari avg 4668) — copied as-is from the USCL site
- [x] Final check 3 Oct: 14 owner logins OK (own War Room, no pad, /admin blocked), DB squads = official deck, rules = rulebook, RLS/RPC lock verified, public pages OK
- [ ] Library sign-in cap: 20 tries / hour per connection (LMS pass route `tooMany("pwlogin", ip, 20, 60)`) — owners on one venue Wi-Fi share it; raise for auction day only if Nikhil OKs
- [x] 3 Oct reconcile vs official USCL site: +Karan Sharma (B); Satish Kumar (Legend) hidden (left the pool); Japani owner Shashank Verma → Sachin Khatana (B, ₹3K, per public franchise page); Nikhil Tandan test sale removed; Ankit Bhargava (45) A→B; 12 players 34→35 per USCL ages (out of the 31–34 band); library sign-in cap 200/h until midnight
- [x] "Match with USCL" War Room button + Mac checker — 3 Oct
- [ ] Nitin Ruhela: deck = Chennai retained, USCL pool still lists him available — ask organisers
- [x] Spartans bought the ₹50,000 top-up (purse ₹2,25,000) — confirmed by Nikhil 3 Oct

## 4 Oct 2026 — after the USCL auction
- [x] Back to SDLL (league-switch sdll, LEAGUE = "sdll"), USCL owner logins banned, library framing DENY, ndpms.in band removed
- [ ] USCL Spartans data left as-is: Amit Sehrawat (39 or 40?) unrecorded; 2nd ₹25K top-up unrecorded (official spend ₹2,37,000)
- [x] SDLL big screen `/auction/screen` + operator pad `/admin/auction/pad` (4 Oct): one tap/key per team bids the next step, Enter = sold, Backspace = take back a bid
- [ ] Before 19 Dec 2026: clear the test rows from `auction_event` (the lot # counts put-ups), run a dry auction on the pad, swap sponsor placeholders for the S2 deck's signed partners
- [ ] Auction day only (approved): re-enable Ball Library framing for a clips panel on the big screen; put DENY back afterwards
- [x] SDLL pool = every player captured so far: 1,050 (295 SDLL + 321 USCL + 434 SARDA S6), deduped by CricHeroes id / name+age; new rows source_id `pool:uscl:…` / `pool:sccl:…` (scripts/sdll-pool-merge.mts) — 4 Oct
- [ ] SDLL auction (Sat 19 Dec 2026): big-screen display + War Room; sponsors = partnership-deck placeholders; up next + recent sales; library embed ON for the auction screen (same-origin, like USCL day)
- [ ] S6 M27 (NCR v BKB): scripted in s6-tagger (top preset) — awaiting Nikhil's time-tag, then publish + merge_m27

## CricVideos Ball Library + Instagram — 24 Oct 2026
- [ ] Insta redesign: new font + design system for posts/reels/covers (Nikhil, 25 Oct: current look feels generic; reference One7 Sports' Instagram)
Library: 84 matches, 665 profiles, audit clean; ground page 48 S6 matches (par 190). Detail in ycwism-lms-src `public/spartans/HANDOFF.md`.
- [x] M45 Japani v ACCI time-tagged and merged (243/247, card-exact) — 24 Oct
- [x] M50 UP Warriors v Punjab Royals (`Em95PCubghI`): merged 28 Oct, 243/245 balls timed, card-exact
- [ ] M50 shot pass: UP innings done 28 Oct (123 pitch, 103 dir) — Punjab chase left (local 480p copy in Match videos — Trash it after)
- [ ] M51 Haryana Titans v J&K Homelanders (`CldIXa783Z8`): preset ready 28 Oct (card-exact) — Time Tagger pass, then merge; fold lowercase `sumit bhat` duplicate into Sumit Bhat at merge
- [x] M49 Chennai v Bharat Hunters (`rsX1F-aSDbw`): merged 26 Oct, 241/247 balls timed
- [x] M49 shot pass (Shot Tagger), merged 2 Nov
- [ ] M52 Japani v Jaipur (`e6nvixFF7oA`, 31 Oct): both innings merged (5 Nov, 212/229 clipped). Still untapped: Japani 7.1–8.6, 18.5, 19.3, 19.4; Jaipur 2.3, 16.4. Next: shot pass, then Trash the local video
- [ ] M53 NCR v Bharat + M54 Srinagar v Haryana (31 Oct): presets live, card-exact — Nikhil time-tags
- [ ] M55 Punjab v Goan Monks (1 Nov): preset live, card-exact — Nikhil time-tags
- [ ] M56 Mumbai v J&K (1 Nov): preset live (CricHeroes header 146/11 is a glitch; 109 real balls) — Nikhil time-tags
- [ ] M57 Bangalore v Chennai (1 Nov): preset live, card-exact — Nikhil time-tags
- [ ] M58 Patna v London (1 Nov): preset live, card-exact (retired out handled) — Nikhil time-tags
- [x] M48 Jaipur v Goan Monks (`xyxB2E2iv-U`): merged 25 Oct, 244/244 balls timed
- [ ] M48 shot pass (Shot Tagger)
- [x] M47 KEI v Texas time-tagged and merged (226/231, card-exact) — 25 Oct
- [x] M46 Delhi Knights v Patna time-tagged and merged (211/214, card-exact) — 24 Oct
- [ ] M38 Spartans v UP: final scorecard (only 10.1-over copies so far; ground counts UP 196/6, card 197/6); 17.4 slip
- [x] Shot passes: every merged S6 match done (M47 finished 25 Oct). USCL final + semi-final dropped (recording quality too poor to shot-tag — Nikhil, 24 Oct)
- [ ] Legend list: ask Nikhil for every Sarda team's legend (runs count double till 30) — known: Russell (ACCI), Vipul (Japani)
- [ ] Insta: post Nikhil Raina's 6 every-ball reels (reels/Nikhil Raina; captions + songs in "00 Profile, bio and captions.txt")
- [ ] Insta: Tarun Yadav carousel (15) — M37 now shot-tagged: re-render the pitch slide (clips.mjs), then post
- [ ] Insta: Raina reel captions — add results for S4 SF, USCL SF, BBL M25, BBL final if Nikhil confirms them
- [ ] Punjab Royals sixes reel: 2 sixes missing (4.5, 18.5) — re-download and rebuild
- [ ] ACCI v Bengal directions (no tag source)
- [x] M43 Japani v Bengal shot pass, both innings (Japani 124 pitch/104 dir; Bengal 104/91) — 24 Oct
- [x] M44 merged card-exact; M43 card in — 24 Oct
- [x] Time Tagger 1×/1.5×/2× speed button; Shot Tagger same (was 1/0.5/0.25) — 24 Oct
- [x] Shot Tagger lists only pending innings, hides < 20 balls left — 23 Oct
- [x] Ground page tagline under the header — 23 Oct
- [x] Nikhil Raina: 220 (74) sixes reel + 6 every-ball innings reels with covers/thumbs — 24 Oct

## Captains' meet, 30 Oct 2026 (Vivanta Dwarka) — MoM by KD

Approved and done (3 Nov):
- [x] Selected-player fee ₹3,000 → ₹4,000 (both sites, T&C, mails)
- [x] Refund only if the organisers reject the profile as ineligible (T&C v2.7)
- [x] Players acknowledge the non-selection / refund policy before registering (declaration tick boxes)
- [x] Players can change their own email: playfulventures.co.in/register/email (mobile + payment UTR, confirm link to the new inbox, heads-up to the old one; updates player_master too)
- [x] No paid players (Nikhil, 3 Nov, replacing the MoM's "accountability undertaking"): T&C v2.9 section "No paid players" + 6th declaration "not a pro, never charged a fee to play, won't take money in SLL"; untrue = barred from further SLL matches without refund
- [x] Season dates (see schedule)
- [ ] Lawyer to review T&C v2.9 (refund rule + no-paid-players section)

Not yet approved — for the next discussion:
- [ ] A1 Registration workflow, steps, mandatory info, confirmation standard (most is built; needs sign-off)
- [ ] A2 Onboarding: registered → shortlisted → selected communications and timelines per stage
- [ ] A4 Profile scrutiny criteria; handling incomplete / incorrect / misleading profiles
- [ ] A7 LinkedIn mandatory for business owners; collect more business info? (T&C already asks every player for LinkedIn)
- [ ] B2 Semi/final dates vs other tournaments (Maha Shivaratri likely Sat 6 Mar; Republic Day long weekend on opening weekend; CBSE exams Feb–Mar)
- [ ] C1 Retention policy: only SLL-1 players? conditions, process, deadline
- [ ] C2 Squad size and composition, Playing 12, age categories A/B
- [ ] C3 Legends eligibility criteria and policy
- [ ] C4 Run allotment / special scoring for Legends
- [ ] D1 Chit draw when teams clash on a player's amount
- [ ] D2 Prize money split between owners and players; who communicates and implements it
- [ ] D3 Owners' proposed amount brackets: submission deadline and review process
- [ ] D4 Secret poll on the distribution model; confirm what 60:40 means (which share is players', which owners')
- [ ] E1 Admin visibility of team composition: who sees what, confidentiality controls

## Rules & SDPI drafts (4 Nov 2026)
- [ ] SLL-2 Rules & Regulations draft (Midnight Stadium): https://claude.ai/artifact/64Z8cPbgkG9S58Z64EzPgS · PDF ~/Downloads/SDLL/SLL-2 Rules (Draft 4 Nov 2026).pdf — get sign-off on every Proposed/Open item
- [ ] Shanti Devi Players Index (SPI) methodology draft: https://claude.ai/artifact/52KYBhdN1paNyTtDTqd7sZ · PDF alongside — decided (4 Nov): age on 7 Mar 2027 (last league match); playing XII = under-35 max 1, 35–39 max 4, 40+ any, A max 6; Legend = 60+ or (avg<10 and SR<100) or Board pick; base/raise/cap from owners deck; every player gets an overall + age-bracket rank
- [ ] Once the SPI formula is signed off: compute scores, both ranks and categories from player_master.stats for the pool; show them in the War Room / pool list
  - 7 Nov: Planner + War Room now show unsold players as "SPI pending" (tier.ts SPI_PUBLISHED). After reg closes 7 Dec (was 29 Nov): get missing DOBs, compute SPI, panel sign-off (~3 Dec), write auction_category, set SPI_PUBLISHED true before the 19 Dec auction
- [ ] Old rule book doc (7fziqrSJa5TWeyBrMbCFzp) is stale (12 teams, ₹6L purse, 2 Jan auction, ₹3,000) — superseded by the new draft

## Before 19 Dec — from the owners' deck, 17 Dec
- [ ] **Live board still enforces Season 1 numbers** (`auction_rules`: base 20K/10K/5K, raise 500, squad 16–25, ceiling 4L). Set SLL-2: 35K/20K/15K, raise 10K/5K/5K, squad 18, stop at 75K, sealed up to 1.5L
- [ ] Budget check on every bid (open and sealed): WARN, never block (Nikhil, 17 Dec), when the purse left after the bid would not cover the base price of every place still empty
- [ ] Top-up of ₹1L only if asked for before ₹3.5L is spent
- [ ] "Up next" order: Legends 30 → Under 35 21 → A1 23 → A2 24 → B1–B3 30 each → B4 34 (board today: A, B, then Legends, best rank first)
- [ ] After the draw on stage, set each team's group and position (A1–A7, B1–B7) and publish the schedule
- [ ] Rule book: top-up limit, penalty wording, lot order, no schedule change (waiting for Nikhil's yes)
