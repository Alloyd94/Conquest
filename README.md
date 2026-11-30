# CONQUEST

An offline-first, turn-based territorial conquest strategy game focused on strategic depth, replayability, customization, and accessibility.

## Project Vision

Conquest aims to deliver a streamlined territorial strategy experience without advertisements, mandatory online connectivity, or forced multiplayer.

The game is built around three core pillars:

- **Strategy:** Meaningful military, economic, and geographic decisions.
- **Customization:** Flexible battlefields, factions, opponents, and campaign rules.
- **Replayability:** Distinct AI behaviors and emergent conflicts that make every campaign different.

## Current Development

**Current Version:** v0.0.8-alpha.18 — Balanced

**Status:** Installable offline-first browser game with IndexedDB saves, backups, spectator campaigns and verified offline launch/save/resume on iPhone. See [project guardrails](docs/guardrails.md).

## Core Gameplay

- Manual territory drafting; randomized opening planned.
- Initial troop deployment.
- Dice-based combat with manual rolls and optional blitz attacks.
- Regional reinforcement bonuses.
- Connected-territory fortification.
- Strategic AI opponents.
- Configurable reinforcement cards.
- Territorial conquest and faction elimination.

## Reinforcement Cards

Players earn one random card per turn in which they conquer at least one territory.

Three card symbols: Circle, Triangle, and Square.

| Combination | Reinforcements |
|---|---:|
| Matching pair | +4 |
| Matching trio | +8 |
| Three different symbols | +12 |

- Maximum of five cards per faction.
- Maximum of one exchange per turn.
- Voluntary exchanges during reinforcement.
- No progressive reward inflation.
- No territory-specific card associations.
- Eliminated factions transfer cards within the victor's available hand capacity.

## AI Personalities

AI personalities represent different strategic approaches rather than difficulty levels.

### Established Personalities

| Personality | Strategic Focus |
|---|---|
| Consolidator | Connected territories and secure borders |
| Economist | Regional income and economic growth |
| Geographer | Chokepoints and geographic advantages |
| Disruptor | Economic sabotage and territorial disruption |
| Strategist | Adaptive battlefield priorities |
| Balanced | Neutral strategic weights (explicit selection during playtesting) |

### Planned Personalities

| Personality | Strategic Focus |
|---|---|
| Expansionist | Rapid territorial expansion |
| Opportunist | Exploiting weakened opponents |
| Isolationist | Defensive consolidation and calculated offensives |

All AI factions operate under the same fundamental gameplay rules as human players.

## Battlefields

### Existing Prototype Maps

| Battlefield | Territories | Regions |
|---|---:|---:|
| The Six Realms | 30 | 6 |
| The Crown Isles | 63 | 13 |

### Planned Battlefields

- World map
- United States map
- Additional original fictional worlds
- Community-created and custom battlefields

Maps will be independent of the core game engine.

## Custom Campaigns

Planned customization options include:

- 2–12 factions.
- Any combination of local human and AI players.
- AI-only spectator campaigns.
- Faction names and colors.
- Manual or randomized AI personality assignments.
- Duplicate AI personalities.
- Configurable starting armies.
- Multiple territory drafting methods.
- Optional reinforcement cards.
- Adjustable AI and combat animation speeds.
- Custom battlefield selection.

The underlying architecture will avoid unnecessary hardcoded faction limits.

## Technical Architecture

- HTML, CSS, and JavaScript.
- Modular gameplay engine.
- Independent combat, AI, card, storage, and interface modules.
- Data-driven battlefield definitions.
- Browser-based persistent saves.
- Persistent match history and playtest reports.
- Responsive desktop and mobile interfaces.
- GitHub Pages hosting.
- Installable offline Progressive Web App support.

## Development Roadmap

### v0.0.7 — Foundation

- [ ] Migrate prototype gameplay into a modular engine
- [ ] Implement scalable faction architecture
- [ ] Integrate The Six Realms and The Crown Isles
- [ ] Implement limited reinforcement cards
- [ ] Implement automatic saves and campaign recovery
- [ ] Implement persistent match history
- [ ] Add gameplay validation and error handling
- [ ] Deploy through GitHub Pages

### v0.0.8 — Presentation

- [ ] Redesign the game interface
- [ ] Improve desktop and mobile layouts
- [ ] Improve battlefield navigation
- [ ] Add dice roll animations
- [ ] Streamline combat and troop movement
- [ ] Improve faction information displays

### v0.0.9 — Customization

- [ ] Support 2–12 factions
- [ ] Add local pass-and-play multiplayer
- [ ] Add mixed human and AI campaigns
- [ ] Add AI personality selection
- [ ] Allow duplicate AI personalities
- [ ] Add faction and color customization
- [ ] Add configurable campaign rules

### v0.1.0 — Expansion

- [ ] Expand the battlefield library
- [ ] Add a world map
- [ ] Add a United States map
- [x] Implement installable offline play
- [ ] Establish foundations for custom map creation

### v0.2.0 — Strategic Intelligence

- [ ] Expand the AI personality library
- [ ] Improve long-term threat assessment
- [ ] Improve strategic force concentration
- [ ] Introduce adaptive campaign objectives
- [ ] Implement automated AI-only simulations
- [ ] Analyze personality, geography, and turn-order balance

## Design Philosophy

- Gameplay before graphics.
- Strategic depth without unnecessary complexity.
- Different AI personalities, not unfair AI advantages.
- Player freedom over predetermined experiences.
- Offline play as a priority.
- Expandable systems rather than hardcoded limitations.

## Development Status

Conquest is in early development. Features, balancing, and version targets are subject to change through continued playtesting.
