# Overseas league rosters and normal player browsing

The overseas browser previously exposed only three to six spotlight players per
club, and rejected a player card whenever scouting knowledge hid the player.
Public club membership, names and season records must remain browsable while
unobserved ratings stay unknown. The normal path is league, club roster, profile
and back, with compact dropdowns and the existing global search.

## Data

Keep the original `G.wps` spotlight identities, tools, contracts, histories and
random sequences unchanged. Supplemental compact people live in `G.ovr.L` with
their own IDs from 3000001, actual per-tool ratings and WPS-shaped seasonal lines.
Each club has coverage for fourteen batting positions, five starters and nine
relievers after counting the spotlight people already present. Position turnover
may add depth; cap the combined core roster at 34 by moving only surplus
supplemental people to the archive, retaining identities and histories.

Migration is deterministic and idempotent. It never inserts people into the
domestic `G.players` pool, increments domestic IDs, consumes its RNG or changes
the global name cache. Seasonal closing, aging, growth, retirement and refill
run once under independent seeds. Archive retention follows the four-season
history window and preserves watched identities. Current rosters use active
people; historical rosters require an actual matching season, league and club.
Retired spotlight players also enter the archive. A player who only falls out
of the spotlight list transfers into the ordinary roster with the same ID and
already-closed season, without double-counting contract years or records.
League record rankings include archived real lines for their displayed season.

## Presentation

Show public membership and records for all five overseas leagues. Cards use
persisted attributes and the existing scouting error model. Do not infer
individual tools from overall ratings, reveal true potential, or create a full
player while rendering. Unknown tools remain visibly unknown. Preserve ordinary
foreign-market and returning-player actions and the navigation trail. Local
name search stays removed; global search includes overseas players and clubs.

The existing aggregate overseas season model remains in use. This change does
not introduce full game-by-game overseas match simulation or foreign club control.

## Verification

Compare the pre-change and current spotlight data, domestic RNG, ID counters and
name cache across migration and multiple seasons. Check complete position/role
coverage, unique IDs, bounded data size, actual historical membership, retirement
and reload. Exercise all source kinds and real card navigation at desktop/mobile
sizes, including low scouting, estimated tools, portraits, charts and global
search. Confirm read-only views do not mutate saved state or consume RNG.
