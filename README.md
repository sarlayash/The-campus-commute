# The Campus Commute

[Play Campus Loop](https://sarlayash.github.io/The-campus-commute/) · Powered By Kapil

Choose a device, enter a learner name, and dispatch a Jodhpur morning pickup or evening drop-off serving JIET Universe, Mogra. The navigation display follows the learner bus along a routed road path with remaining distance and simulated arrival time. Switch to the route overview to inspect its full extent.

## Campus fleet

| Level | Assignment | Total buses | Visiting bays |
| --- | --- | ---: | ---: |
| 1 | First service | 1 | 1 |
| 2 | Shared stand | 5 | 2 |
| 3 | Three-bay rotation | 12 | 3 |
| 4 | Peak dispatch | 20 | 4 |
| 5 | Campus rush | 30 | 5 |

The learner has a dedicated service bay. At Level 5 the other 29 buses arrive in staggered groups, dwell in an assigned bay, and exit. The terminal and roster use the same simulation clock as the learner journey. Pause suspends both. Learners can advance at the end of a service or select a level directly.

Route corridors, numbered vehicles, student demand, times, and the stand layout are educational assumptions. The basemap uses OpenStreetMap-derived geography. Bus positions are simulated. Fleet identifiers such as JIET-101 are game IDs. An official campus survey, operating roster, and GPS feeds would be needed to represent live operations.

## Map and offline data

Street geometry and labels come from [OpenFreeMap](https://openfreemap.org/) using the [OpenMapTiles](https://openmaptiles.org/) schema and [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Seven local raster strips cover the game area at source zoom 13. The bus follows separate OSRM road geometry for each direction. Navigation distance and ETA describe the active simulation leg.

Open the game online once and wait for offline readiness. The service worker caches the map, road routes, English and Hindi voice clips, game and assessment assets. The final 15-question assessment requires 14 correct answers to earn PNG awards.

## Run and check

Serve this directory with a static HTTP server on localhost, or deploy it with HTTPS. Run the dependency-free simulation checks with Node:

    node tests/simulation.cjs

The checks cover 160 route, stop, direction and demand combinations and verify fleet identity, exclusive bay occupancy, arrivals and departures at all five fleet levels.

### City-wide fleet inspection

During Level 5, all 30 numbered buses share a city map and a simulated clock. Tap a number or select it from the accessible bus-number list to inspect its corridor, travel direction, next stop, ETA, load and passenger exchange. Coloured dots show road positions, with leader lines to keep overlapping number labels selectable. The learner's bus follows the configured journey. The other 29 use staggered inbound and outbound shuttle schedules matched to their terminal bay slots. The map and passenger animation work offline after the first online load.
