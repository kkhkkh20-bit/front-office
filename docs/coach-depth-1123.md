# Coach staffing and specialist abilities

Scope: expand professional coaching from19 to26 slots and ability profiles from12 to20 fields. All professional clubs share the same staffing, compensation and active-service rules.

## Staffing

Add assistant pitching, infield defense and outfield defense to the first team; farm bench, farm baserunning and farm conditioning to the second team; reserve defense to the reserve group. Total14 first-team,8 farm(including farm manager),4 reserve/rehab. Existing role keys are retained.

Free-agent generation supplies4–6 candidates per role, plus retained rights holders, former players and expired contracts. Monthly refresh brings6–10 new candidates and replenishes each role to at least3 after departures. Pruning keeps at least3 candidates per role and protects reserved/loyalty-waiting candidates; ordinary market capacity is156. Recruitment, salary, retirement, internal promotion and AI vacancy rules remain shared.

## Abilities and effects

Keep existing12 ratings and add8: infield defense(ifd), outfield defense(ofd), bunt instruction(bnt), pitching mechanics(mech), pitch instruction(pitch), rehabilitation(rehab), veteran management(vet), teaching(teach).

- Stuff training includes pitch instruction; control training includes mechanics.
- Defensive growth uses infield/outfield specialists for the player's position, with dedicated farm and catcher staff.
- Teaching contributes5% of focused training, with60% domain instruction,25% age-appropriate development,10% communication. Development blends youth/veteran approach across ages26–29, fully veteran at30+.
- Bunt instruction modifies sacrifice-bunt outcomes by at most4 percentage points without an extra RNG draw.
- Defensive coaches share the existing defensive game adjustment. Added staff divide existing weights instead of multiplying total bonuses.
- Rehabilitation affects prevention and the existing post-return aftereffect recovery workload by at most-2%/+7%. It does not shorten calendar diagnoses, bypass hospital care, or restore permanent losses.
- Pending hires and coaches away on training contribute the same vacancy value45. Military-service players do not receive home-club rehabilitation support.

## Save compatibility

cAb is a deterministic read-only projection for incomplete profiles. coachFill materializes missing ratings without replacing existing ratings, skill/development summaries, identities, salaries, contracts, or explicit null seats. Undefined seats are populated under separate deterministic RNG streams with unique IDs and current-season one-year contracts. A version marker prevents repeated market migration. Main gameplay RNG is restored after migration; a second migration or JSON reload produces no further changes.

New-world generation also retains the original19-role and original market draws. Additional seats, contract lengths and candidate top-ups use separate deterministic streams. Auxiliary names are generated against an isolated name cache, so they cannot cause later legacy names to retry and consume extra main draws. Added IDs are checked against current seats, markets, assistants and manager clans.

## Presentation

Coach detail groups20 fields into pitching, hitting/baserunning, defense and development/management. Current role specialties are highlighted; list rows show at most4 headline abilities. Existing focused training options are retained and specialist support is shown underneath. Both desktop and mobile must remain navigable without page-level horizontal overflow.

## Verification

Focused regressions cover new-world staffing/market, legacy migration/read purity/RNG/idempotence, role and age effects, inactive staff parity, actual weekly training, complete game parity for pending vs vacant slots, rehabilitation and PC/mobile rendering. Existing staff, coaching training, contract and static checks remain required. Gameplay balance changes are intentional; old/new final game hashes are not expected to be equal for active expanded coaching staffs.
