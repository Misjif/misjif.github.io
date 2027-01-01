'use strict';
// IDEAS: places a family can go most days, not only on an event's date. Hours, seasons and prices were checked against each
// place's own site (or the city's) in December 2026. They change, so each place says to check before you go, with a link where it
// has one: most to their own site, some to the city's or the state's page or to a listing (Visit Lex, Macaroni Kid). Tiny Tots,
// Champs, Fayette Mall and Hamburg Pavilion have no link.
(function (root) {
const D = root.D;

// THE KINDS OF PLACE, with their colors (like the event kinds)
const CATS = [
  { k: 'park', name: 'Parks', icon: 'slide', light: '#C6E584', deep: '#46711C', end: '#4F8220' },
  { k: 'nature', name: 'Nature', icon: 'leaf', light: '#8CE0C3', deep: '#1B6A58', end: '#217D68' },
  { k: 'play', name: 'Indoor play', icon: 'balloon', light: '#FFC896', deep: '#A34E17', end: '#BF6420' },
  { k: 'museum', name: 'Museums', icon: 'museum', light: '#DDBFFF', deep: '#5E3D96', end: '#7652B5' },
  { k: 'library', name: 'Libraries', icon: 'book', light: '#9CD1FF', deep: '#1E5A93', end: '#2C72B4' },
  { k: 'horse', name: 'Horses', icon: 'horse', light: '#FFB4A6', deep: '#8E3341', end: '#AE4252' },
  { k: 'shop', name: 'Shopping', icon: 'bag', light: '#FFDA8A', deep: '#82540F', end: '#A06A14' },
  { k: 'trip', name: 'Day trips', icon: 'car', light: '#8ED8FF', deep: '#1B5878', end: '#226F96' }];
const CAT = Object.fromEntries(CATS.map(c => [c.k, c]));

// hours: the first season that holds the day wins. w: 'Tu-Sa 10-17, Su 13-17', 'daylight' (dawn to dusk), '*' (every day, hours vary),
// 'shut' (closed for the season) or null (not known). x: closed days: 'MM-DD', 'MM-DD..MM-DD', 'thx' (Thanksgiving) ± days, 'derby',
// or a holiday by name (NAMED, below). early: days it closes early, each with the minute.
// 2.13.1: the library's closings are its own list, for every branch (lexpublib.org/holidays-closures, read 24 Dec 2026, through November
// 2027); before, only Christmas Eve and Christmas were here, so New Year's Day looked open, and New Year's Eve open till 7
const LIB = { c: 'library', act: [1, 'Sit and read, with a play area'], cost: 0, io: 'in', ages: 'All ages', tots: true, time: '30 min – 2 hr', crowd: 'library', url: 'https://www.lexpublib.org/',
  h: [{ w: 'Mo-Th 9:30-19, Fr 9:30-18, Sa 9:30-17, Su 13-17' }], x: ['01-01', 'mlk', 'easter', 'memorial', '06-19', '07-04', 'labor', 'thx', '12-24', '12-25'], early: { '12-31': 1020, 'thx-1': 1020 } };
const LIBTIP = 'Storytimes and free programs here show up in Find.';
const LIST = [
  // PARKS
  { id: 'gatton', n: 'Gatton Park on the Town Branch', c: 'park', act: [2, 'Playground and water play'], what: 'Downtown’s newest park: an adventure playground, water play, the Town Branch creek and two dog parks.', area: 'Downtown, behind Rupp Arena', addr: '795 Manchester St, Lexington, KY 40508', url: 'https://gattonpark.org/', cost: 0, io: 'out', ages: 'All ages', tots: true, time: '1–2 hr', crowd: 'park', h: [{ w: 'daylight' }],
    tips: ['Opened in August 2025 on what used to be a parking lot behind Rupp Arena.', 'The playground has climbing obstacles and a big metal slide, with a smaller water play area beside it.', 'Its holiday events, like Winter Village, show up in Find.'], match: 'gatton' },
  { id: 'jacobson', n: 'Jacobson Park', c: 'park', act: [2, 'Playground (with an under-2 area) and lake paths'], what: 'A 216-acre park on a lake: a big accessible playground with an area for under-2s, a dog park and fishing.', area: 'East, Athens-Boonesboro Rd', addr: '4001 Athens-Boonesboro Rd, Lexington, KY 40509', url: 'https://www.lexingtonky.gov/jacobson-park', cost: 0, io: 'out', ages: 'All ages', tots: true, time: '1–3 hr', crowd: 'park', h: [{ w: 'daylight' }],
    tips: ['Its playground was Lexington’s first with a play area just for kids under 2.', 'Pedal boats, kayaks and the sprayground run in the warm months.', 'Indoor restrooms are by picnic shelters 1, 2 and 3.'], match: 'jacobson' },
  { id: 'shillito', n: 'Shillito Park', c: 'park', act: [2, 'Playground; the trail loop is optional'], what: 'A big, fully accessible playground with climbing walls and a water feature, plus trails, next to Fayette Mall.', area: 'South, by Fayette Mall', addr: '300 W Reynolds Rd, Lexington, KY 40503', url: 'https://www.visitlex.com/listing/shilito-park/7363/', cost: 0, io: 'out', ages: 'All ages', tots: true, time: '1–2 hr', crowd: 'park', h: [{ w: 'daylight' }],
    tips: ['The playground was rebuilt in 2019 with swings, slides, climbing walls and a labyrinth.', 'Pair it with Fayette Mall next door.', 'A 2.5-mile trail loops the park; the pool opens in summer.'], match: 'shillito' },
  { id: 'cardinal', n: 'Cardinal Run Park North', c: 'park', act: [2, 'Playground and a paved mile'], what: 'Lexington’s newest big park: a large playground, two miles of hiking trails and a paved mile.', area: 'West, Parkers Mill Rd', addr: 'Cardinal Run Park North, Parkers Mill Rd, Lexington, KY', url: 'https://www.lexingtonky.gov/playing/parks-natural-areas/cardinal-run-park', cost: 0, io: 'out', ages: 'All ages', tots: true, time: '1–3 hr', crowd: 'park', h: [{ w: 'daylight' }],
    tips: ['Opened in October 2025, the first large park Lexington has opened in over 25 years.', 'Two miles of natural trails and a mile of paved trail.', 'Its dog park has separate areas for small and large dogs.'], match: 'cardinal run' },
  // NATURE
  { id: 'arboretum', n: 'The Arboretum', c: 'nature', act: [2, 'Garden paths, fine for a stroller'], what: '100 acres of gardens and paths on the UK campus, home of the Kentucky Children’s Garden.', area: 'South, UK campus', addr: '500 Alumni Dr, Lexington, KY 40503', url: 'https://arboretum.mgcafe.uky.edu/', wiki: 'The Arboretum, State Botanical Garden of Kentucky', cost: 0, costNote: 'The grounds are free. The Children’s Garden is $4 (under 2 free).', io: 'out', ages: 'All ages', tots: true, time: '1–2 hr', crowd: 'park', h: [{ w: 'daylight' }],
    tips: ['The grounds are open every day, dawn to dusk.', 'The Kentucky Children’s Garden (best for ages 2–6) is open April through October, Wednesday to Saturday.', 'On UK home football Saturdays the parking lot, Children’s Garden and visitor center close.'], match: 'arboretum|children.s garden' },
  { id: 'ravenrun', n: 'Raven Run Nature Sanctuary', c: 'nature', act: [3, 'Hiking trails on hills'], hard: 'mostly hiking trails (only the paved Freedom Trail suits a stroller)', what: '734 acres of woods and meadows along the Kentucky River, with over 10 miles of trails.', area: 'Southeast, near the Kentucky River', addr: 'Raven Run Nature Sanctuary, 3885 Raven Run Way, Lexington, KY', url: 'https://www.lexingtonky.gov/raven-run-nature-sanctuary', wiki: 'Raven Run Nature Sanctuary', cost: 0, io: 'out', ages: 'All ages', time: '2–3 hr', crowd: 'nature',
    h: [{ f: '11-01', t: '03-31', w: 'Su-Sa 9-17' }, { f: '05-01', t: '09-30', w: 'Su-Sa 9-19' }, { w: 'Su-Sa 9-18' }], x: ['thx', '12-24', '12-25', '12-26'],
    tips: ['Sign in at the nature center before you head out.', 'The paved Freedom Trail (about a mile) and Discovery Trail work for strollers.', 'Trails close 30 minutes before the gate.'], match: 'raven run' },
  { id: 'mcconnell', n: 'McConnell Springs', c: 'nature', act: [2, 'A short paved loop'], what: 'The springs where Lexington was named in 1775: a 26-acre sanctuary with a paved loop and a nature center.', area: 'West, off Old Frankfort Pike', addr: '416 Rebmann Ln, Lexington, KY 40504', url: 'https://mcconnellsprings.org/', wiki: 'McConnell Springs Park', cost: 0, io: 'out', ages: 'All ages', tots: true, time: '1 hr', crowd: 'nature', h: [{ w: 'daylight' }],
    tips: ['The half-mile paved loop is an easy walk for toddlers and strollers.', 'The education center has live animals and hands-on exhibits (Mon–Sat 9–5, Sun 1–5).', 'No pets or bikes in the park.'], match: 'mcconnell' },
  { id: 'hisle', n: 'Hisle Farm Park', c: 'nature', act: [3, 'Trail loops through pasture'], hard: 'unpaved trail loops (a carrier, not a stroller)', what: 'About 280 acres of rolling pasture with quiet 1- and 2.5-mile trail loops.', area: 'Northeast, Briar Hill Rd', addr: '3551 Briar Hill Rd, Lexington, KY 40516', url: 'https://www.lexingtonky.gov/playing/parks-natural-areas/natural-areas/hisle-farm-park', cost: 0, io: 'out', ages: 'All ages', time: '1–2 hr', crowd: 'nature', h: [{ w: 'daylight' }],
    tips: ['The trails are shared with horseback riders; no bikes.', 'Leashed dogs are welcome.'], match: 'hisle' },
  { id: 'legacy', n: 'Legacy Trail', c: 'nature', act: [2, 'A paved trail: an easy stroller walk'], what: 'A 12-mile paved path for walking and biking, from downtown out to the Kentucky Horse Park.', area: 'North, Loudon Ave to the Horse Park', addr: 'Legacy Trail trailhead, Iron Works Pike, Lexington, KY', url: 'https://www.visitlex.com/listing/the-legacy-trail/6757', cost: 0, io: 'out', ages: 'All ages', time: '1–3 hr', crowd: 'nature', h: [{ w: 'daylight' }],
    tips: ['About 8 of its 12 miles are off the street.', 'Easy starts: the trailhead on Iron Works Pike across from the Horse Park campground, or Coldstream Park.', 'There’s little shade, so bring water in summer.'], match: 'legacy trail' },
  { id: 'ashland', n: 'Ashland, the Henry Clay Estate', c: 'nature', act: [2, 'Walking the grounds and gardens'], what: 'Henry Clay’s estate: 17 acres of gardens, lawns and walking paths around the mansion, free to wander.', area: 'Southeast of downtown, off Richmond Rd', addr: '120 Sycamore Rd, Lexington, KY 40502', url: 'https://henryclay.org/', wiki: 'Ashland (Henry Clay estate)', cost: 0, costNote: 'The grounds are free; house tours cost extra.', io: 'out', ages: 'All ages', time: '1 hr', crowd: 'nature', h: [{ w: 'daylight' }],
    tips: ['The formal garden gates close at 5 PM; the rest of the grounds stay open.', 'Mansion tours run Tuesday to Saturday (closed in January).', 'There’s a café and a museum shop.'], match: 'ashland|henry clay' },
  // INDOOR PLAY
  { id: 'malibu', n: 'Malibu Jack’s', c: 'play', act: [3, 'Rides, games and play areas'], what: 'Lexington’s big indoor theme park: go-karts, bowling, laser tag, mini golf, a roller coaster and an arcade.', area: 'South, Nicholasville Rd', addr: '2520 Nicholasville Rd, Lexington, KY 40503', url: 'https://www.visitlex.com/listing/malibu-jacks-family-fun-center/6826/', cost: 1, costNote: 'Free to walk in; you pay per attraction.', io: 'in', ages: 'All ages', tots: true, time: '2–3 hr', crowd: 'play', h: [{ w: null, note: 'Hours change by season' }],
    tips: ['Free to walk in; each attraction is paid separately.', 'Bounce Beach is the soft-play and bounce area for kids 12 and under.'], match: 'malibu' },
  { id: 'monkeyjoes', n: 'Monkey Joe’s', c: 'play', act: [3, 'Bounce houses and slides'], what: 'Inflatable bounce houses, slides and obstacle courses for kids up to 12, with a toddler zone.', area: 'East, Hamburg (Bryant Rd)', addr: '1850 Bryant Rd, Suite 120, Lexington, KY 40509', url: 'https://lexingtonky.macaronikid.com/directory/65439bcaf5d055526b4bb286/monkey-joes-lexington', cost: 1, io: 'in', ages: 'Up to 12', tots: true, time: '1–2 hr', crowd: 'play', h: [{ w: null, note: 'Check open play times' }],
    tips: ['The Mini Monkey zone is just for toddlers.', 'It runs daily deals, like Toddler Tuesday.'], match: 'monkey joe' },
  { id: 'skyzone', n: 'Sky Zone', c: 'play', act: [3, 'Trampolines'], hard: 'trampolines for bigger kids (Little Leapers is its toddler time)', what: 'Wall-to-wall trampolines, dodgeball, foam pits and a ninja course.', area: 'Southwest, Boston Rd', addr: '3644 Boston Rd, Suite 130, Lexington, KY 40514', url: 'https://skyzone.com/lexington', cost: 2, io: 'in', ages: 'All ages, best 5–14', time: '1–2 hr', crowd: 'play', h: [{ w: null, note: 'Jump times change by day' }],
    tips: ['Sky Zone grip socks are required; keep them for next time.', 'Little Leapers sessions are for the youngest jumpers.', 'Kids under 13 need a grown-up there.'], match: 'sky zone' },
  { id: 'tinytots', n: 'Tiny Tots Playhouse', c: 'play', act: [2, 'Indoor play made for little ones'], what: 'A soft-play playhouse for 6 months to 8 years, with sensory areas and a parent lounge.', area: 'South, Partner Pl', addr: '3330 Partner Pl, Suite 124, Lexington, KY 40503', cost: 1, io: 'in', ages: '6 mo – 8 yr', tots: true, time: '1–2 hr', crowd: 'play', h: [{ w: null, note: 'Reservations recommended' }],
    tips: ['Reservations are recommended; walk-ins are welcome when there’s room.'], match: 'tiny tots' },
  { id: 'champs', n: 'Champs Entertainment Complex', c: 'play', act: [3, 'Skating, bowling and laser tag'], hard: 'skating, bowling and laser tag are for bigger kids', what: 'Roller skating, three-level laser tag, glow-in-the-dark mini golf and an arcade.', area: 'South, Ruccio Way', addr: '297 Ruccio Way, Lexington, KY 40503', cost: 1, io: 'in', ages: 'All ages', time: '2–3 hr', crowd: 'play', h: [{ w: null }],
    tips: ['A 50,000-square-foot building with a restaurant inside.'], match: 'champs' },
  { id: 'ice', n: 'Lexington Ice Center', c: 'play', act: [3, 'Ice skating'], hard: 'ice skating', what: 'Public ice skating on two indoor rinks, with skate rentals.', area: 'South, Eureka Springs Dr', addr: '560 Eureka Springs Dr, Lexington, KY 40517', url: 'https://www.visitlex.com/listing/lexington-ice-center/6987/', cost: 1, io: 'in', ages: 'All ages', time: '2 hr', crowd: 'play', h: [{ w: null, note: 'Public skating times change each week' }],
    tips: ['Public skating runs in two-hour sessions, with a break to smooth the ice.', 'Check the session times before you go.'], match: 'ice center|ice rink' },
  // MUSEUMS
  { id: 'childrens', n: 'Lexington Children’s Museum', c: 'museum', act: [2, 'Hands-on play, on your feet'], what: 'Two floors of hands-on exhibits for toddlers to about 12, downtown. It used to be called the Explorium.', area: 'Downtown, W Short St', addr: '440 W Short St, Lexington, KY 40507', url: 'https://lexingtonchildrensmuseum.org/', wiki: "Lexington Children's Museum", cost: 1, costNote: 'About $10 a person.', io: 'in', ages: '1–12', tots: true, time: '2–3 hr', crowd: 'museum', h: [{ w: 'Tu-Sa 10-17, Su 13-17' }],
    tips: ['Plan about 2–3 hours to see both floors.', 'It offers quiet hours for kids with sensory needs.', 'Drop-in activities run most weekend afternoons.'], match: 'children.s museum|explorium' },
  { id: 'lasc', n: 'Living Arts & Science Center', c: 'museum', act: [2, 'Exhibits and art, on your feet'], what: 'Hands-on art and science, animal ambassadors and Lexington’s only public planetarium.', area: 'Downtown, N MLK Blvd', addr: '362 N Martin Luther King Blvd, Lexington, KY 40508', url: 'https://www.lasclex.org/', wiki: 'Living Arts and Science Center', cost: 1, costNote: 'Adults $8, students $5, 3 and under free.', io: 'in', ages: 'All ages', tots: true, time: '1–2 hr', crowd: 'museum',
    h: [{ w: 'Tu-Fr 10-18, Sa 10-14' }], x: ['thx', 'thx+1', 'thx+2', '12-22..01-01'],
    tips: ['Planetarium shows are included with admission.', 'Closed for the holidays December 22 to January 1.', 'Discovery Saturday, the third Saturday of the month, is free.'], match: 'living arts' },
  { id: 'aviation', n: 'Aviation Museum of Kentucky', c: 'museum', act: [2, 'Walking through the hangar'], what: 'Two hangars of military and vintage planes at Blue Grass Airport, with flight simulators.', area: 'West, Blue Grass Airport', addr: '4029 Airport Rd, Lexington, KY 40510', url: 'https://aviationky.org/', wiki: 'Aviation Museum of Kentucky', cost: 2, costNote: 'Kids 5 and under free with a paid adult; family tickets.', io: 'in', ages: 'All ages', time: '1–2 hr', crowd: 'museum',
    h: [{ f: '01-01', t: '03-31', w: null, note: 'Shorter winter hours, January to March' }, { w: 'Tu-Sa 10-17, Su 13-17' }], x: ['12-24', '12-25', '12-31', '01-01'],
    tips: ['Closed Mondays.', 'Last admission is 30 minutes before closing.'], match: 'aviation' },
  // LIBRARIES
  { ...LIB, id: 'lib-central', n: 'Central Library', what: 'Downtown’s big library: a children’s play space, a STEAM lab and a giant Foucault pendulum.', area: 'Downtown, E Main St', addr: '140 E Main St, Lexington, KY 40507', wiki: 'Lexington Public Library',
    tips: ['Drop in to Open STEAM Play at the Kloiber Foundation STEAM Lab, 4th floor.', 'Two hours free in the library garage with a ticket validated inside (6′4″ clearance).', LIBTIP], match: 'central library' },
  { ...LIB, id: 'lib-marksbury', n: 'Marksbury Family Branch', what: 'The newest branch (2024): the Tempur Sealy Children’s Discovery Zone, a makerspace and lots of study rooms.', area: 'West, Versailles Rd', addr: '2197 Versailles Rd, Lexington, KY 40504',
    tips: ['The makerspace’s open studio is free for all ages; kids 7 and under need a grown-up.', LIBTIP], match: 'marksbury|village branch' },
  { ...LIB, id: 'lib-eastside', n: 'Eastside Branch', what: 'The east-side branch near Hamburg, with a children’s area and the free Eastside Makerspace.', area: 'East, Blake James Dr', addr: '3000 Blake James Dr, Lexington, KY 40509', tips: ['The makerspace runs free programs for all ages.', LIBTIP], match: 'eastside' },
  { ...LIB, id: 'lib-beaumont', n: 'Beaumont Branch', what: 'The southwest branch off Harrodsburg Road, with a children’s area and storytimes.', area: 'Southwest, Fieldstone Way', addr: '3080 Fieldstone Way, Lexington, KY 40513', tips: [LIBTIP], match: 'beaumont' },
  { ...LIB, id: 'lib-northside', n: 'Northside Branch', what: 'The north-side branch on Russell Cave Road, with a children’s area and storytimes.', area: 'North, Russell Cave Rd', addr: '1733 Russell Cave Rd, Lexington, KY 40505', tips: [LIBTIP], match: 'northside' },
  { ...LIB, id: 'lib-tates', n: 'Tates Creek Branch', what: 'The south-side branch on Walden Drive, with a children’s area and storytimes.', area: 'South, Walden Dr', addr: '3628 Walden Dr, Lexington, KY 40517', tips: [LIBTIP], match: 'tates creek' },
  // HORSES
  { id: 'horsepark', n: 'Kentucky Horse Park', c: 'horse', act: [2, 'Walking big grounds'], what: 'Meet retired racing champions and horses of many breeds; the International Museum of the Horse is inside.', area: 'North, off I-75', addr: '4089 Iron Works Pkwy, Lexington, KY 40511', url: 'https://kyhorsepark.com/', wiki: 'Kentucky Horse Park', cost: 2, costNote: 'Kids 4 and under get in free.', io: 'both', ages: 'All ages', tots: true, time: '2–4 hr', crowd: 'horse',
    h: [{ f: '11-02', t: '03-17', w: 'We-Su 10-16', note: 'Winter season' }, { w: null, note: 'Main season, mid-March to early November: 9 AM – 5 PM' }], x: ['thx-1', 'thx', '12-24', '12-25', '12-31', '01-01'],
    sp: [{ f: '11-02', t: '03-17', n: -8, why: 'Winter is the park’s quiet season' }],
    tips: ['In winter (November to mid-March) it’s open Wednesday to Sunday, 10 to 4, and horses take turns visiting guests at Stall-Side Chats.', 'Your ticket includes the next day free, except during big events and holidays.', 'Pets are welcome.'], match: 'horse park|southern lights' },
  { id: 'keeneland', n: 'Keeneland', c: 'horse', act: [2, 'Walking the grounds'], what: 'Watch thoroughbreds train at dawn at Lexington’s famous racetrack, free.', area: 'West, Versailles Rd', addr: '4201 Versailles Rd, Lexington, KY 40510', url: 'https://www.keeneland.com/', wiki: 'Keeneland', cost: 0, costNote: 'Watching morning workouts is free; race days are ticketed.', io: 'out', ages: 'All ages', time: '1 hr', crowd: 'horse', h: [{ w: null, note: 'Morning workouts, about 6 to 10 AM, weather permitting' }],
    tips: ['Horses train on the main track early, about 6 to 10 AM, weather permitting.', 'Come before 9 AM to see the most horses.', 'The race meets are in April and October; those days run differently.'], match: 'keeneland' },
  // SHOPPING
  { id: 'fayette', n: 'Fayette Mall', c: 'shop', act: [2, 'Walking the mall'], what: 'Kentucky’s largest mall, with an indoor play area near the food court.', area: 'South, Nicholasville Rd', addr: '3401 Nicholasville Rd, Lexington, KY 40503', wiki: 'Fayette Mall', cost: 0, costNote: 'Free to visit.', io: 'in', ages: 'All ages', tots: true, time: '1–3 hr', crowd: 'shop', h: [{ w: null, note: 'Store hours vary' }],
    tips: ['The indoor play area is near the food court.', 'Shillito Park’s big playground is next door.'], match: 'fayette mall' },
  { id: 'hamburg', n: 'Hamburg Pavilion', c: 'shop', act: [2, 'Walking between shops'], what: 'A big outdoor shopping center by I-75: Target, Barnes & Noble, a movie theater and lots of places to eat.', area: 'East, Man o’ War & I-75', addr: '2308 Sir Barton Way, Lexington, KY 40509', wiki: 'Hamburg Pavilion', cost: 0, io: 'both', ages: 'All ages', time: '1–3 hr', crowd: 'shop', h: [{ w: null, note: 'Store hours vary' }],
    tips: ['The parking lots are big: park near the stores you want.'], match: 'hamburg pavilion|hamburg place' },
  { id: 'summit', n: 'The Summit at Fritz Farm', c: 'shop', act: [2, 'Walking between shops'], what: 'A walkable outdoor shopping street with about 60 shops and 20-plus places to eat.', area: 'South, Nicholasville Rd & Man o’ War', addr: '120 Summit at Fritz Farm, Lexington, KY 40517', url: 'https://thesummitatfritzfarm.com/', wiki: 'The Summit at Fritz Farm', cost: 0, io: 'both', ages: 'All ages', time: '1–2 hr', crowd: 'shop', h: [{ w: null, note: 'Store hours vary' }],
    tips: ['It’s an open-air street, best on a dry day.'], match: 'fritz farm' },
  { id: 'josephbeth', n: 'Joseph-Beth Booksellers', c: 'shop', act: [1, 'Browsing books'], what: 'A huge independent bookstore with a children’s floor, play stations and storytimes.', area: 'South, Lexington Green', addr: '161 Lexington Green Cir, Lexington, KY 40503', url: 'https://www.josephbeth.com/', wiki: 'Joseph-Beth Booksellers', cost: 0, io: 'in', ages: 'All ages', tots: true, time: '1 hr', crowd: 'shop', h: [{ w: null, note: 'Store hours vary' }],
    tips: ['The kids’ section is downstairs, on the lakeside level.', 'Storytimes run some days, and there’s a café, Brontë Bistro.'], match: 'joseph.beth' },
  { id: 'market', n: 'Lexington Farmers Market', c: 'shop', act: [2, 'Walking the stalls'], what: 'Kentucky’s biggest farmers market, every Saturday all year: produce, baked goods and flowers.', area: 'Downtown, Saturdays', at: [{ f: '04-01', t: '10-31', a: 'Tandy Centennial Park, 251 W Main St, Lexington, KY 40507', where: 'Tandy Park, downtown' }, { a: 'Greyline Station, 101 W Loudon Ave, Lexington, KY 40508', where: 'Greyline Station, indoors' }],
    url: 'https://www.lexingtonfarmersmarket.com/', cost: 0, io: 'both', ages: 'All ages', tots: true, time: '1 hr', crowd: 'market', h: [{ f: '04-01', t: '10-31', w: 'Sa 8-14', note: 'Downtown at Tandy Park' }, { w: 'Sa 9-13', note: 'Winter: indoors at Greyline Station' }],
    sp: [{ m: [540, 660], n: 8, why: 'Mid-morning is the market’s busiest stretch' }],
    tips: ['April to October it’s downtown under the pavilion at Tandy Park, 8 AM – 2 PM.', 'In winter it moves indoors to Greyline Station on Loudon Avenue, 9 AM – 1 PM. Check the market’s site for the exact switch dates.'], match: 'farmers.? market' },
  // DAY TRIPS
  { id: 'newport', n: 'Newport Aquarium', c: 'trip', act: [2, 'Walking through the exhibits'], what: 'Sharks, penguins, jellies and a rope bridge right over a shark tank, on the river across from Cincinnati.', area: 'Newport, KY', drive: 'About 1 hr 20 min', addr: '1 Aquarium Way, Newport, KY 41071', url: 'https://www.newportaquarium.com/', wiki: 'Newport Aquarium', cost: 2, costNote: 'Prices change by day, and busy days sell out. Cashless.', io: 'in', ages: 'All ages', tots: true, time: '2–3 hr', crowd: 'aqua',
    h: [{ w: '*', note: 'Open every day of the year; hours vary by season' }], x: [], sp: [{ f: '11-27', t: '12-24', n: 8, why: 'Scuba Santa season' }],   // x: no closed days, so a holiday isn't in doubt
    tips: ['Open every day of the year; hours change by season.', 'Scuba Santa swims with the sharks from November 27 to December 24.', 'Buy ahead: tickets cost less in advance, and busy days sell out.'], match: 'newport aquarium' },
  { id: 'louzoo', n: 'Louisville Zoo', c: 'trip', act: [3, 'Lots of walking, on stroller-friendly paths'], what: 'Kentucky’s state zoo, open all year, with cozy indoor animal spaces for cold days.', area: 'Louisville', drive: 'About 1 hr 15 min', addr: '1100 Trevilian Way, Louisville, KY 40213', url: 'https://louisvillezoo.org/', wiki: 'Louisville Zoo', cost: 2, costNote: 'Winter prices change with demand: adults about $11–17, kids 3–11 about $8–14, 2 and under free.', io: 'both', ages: 'All ages', tots: true, time: '3–4 hr', crowd: 'zoo',
    h: [{ f: '09-20', t: '03-19', w: 'Su-Sa 10-16', note: 'Exit by 5 PM' }, { w: 'Su-Sa 10-17', note: 'Exit by 6 PM' }], x: ['thx', '12-25', '01-01'], sp: [{ f: '11-01', t: '02-28', n: -10, why: 'Winter is the zoo’s quiet season' }],
    tips: ['Open every day except Thanksgiving, Christmas and New Year’s Day.', 'Wild Winter Days (November to February): bring a canned food item for a discount.', 'Winter hours are 10 AM to 4 PM until March 19, 2027.'], match: 'louisville zoo' },
  { id: 'cinzoo', n: 'Cincinnati Zoo & Botanical Garden', c: 'trip', act: [3, 'Lots of walking, with some hills'], what: 'A big zoo and botanical garden. In winter its Festival of Lights, voted the country’s best zoo lights, fills it with millions of lights.', area: 'Cincinnati, OH', drive: 'About 1 hr 30 min', addr: '3400 Vine St, Cincinnati, OH 45220', url: 'https://cincinnatizoo.org/', wiki: 'Cincinnati Zoo and Botanical Garden', cost: 2, io: 'both', ages: 'All ages', tots: true, time: '3–5 hr', crowd: 'zoo',
    h: [{ f: '11-19', t: '01-03', w: 'Su-Th 10-21, Fr-Sa 10-22', note: 'PNC Festival of Lights' }, { w: 'Su-Sa 10-17' }], x: ['thx', '12-24', '12-25'], sp: [{ f: '11-19', t: '01-03', m: [960, 1320], n: 14, wk: 8, why: 'Festival of Lights crowds come after dark, most on weekends' }],
    tips: ['The PNC Festival of Lights runs through January 3, 2027; the lights come on at 4 PM.', 'Come early for the animals, then stay for the lights.', 'Closed Thanksgiving, Christmas Eve and Christmas Day.'], match: 'cincinnati zoo' },
  { id: 'kysci', n: 'Kentucky Science Center', c: 'trip', act: [2, 'Hands-on exhibits, on your feet'], what: 'Kentucky’s largest science museum: three floors of hands-on exhibits in downtown Louisville.', area: 'Louisville', drive: 'About 1 hr 15 min', addr: '727 W Main St, Louisville, KY 40202', url: 'https://kysciencecenter.org/', wiki: 'Kentucky Science Center', cost: 2, costNote: 'Parking behind the building is $10.', io: 'in', ages: 'All ages', tots: true, time: '2–4 hr', crowd: 'aqua',
    h: [{ w: 'Su-Sa 9:30-17' }], x: ['thx', '12-24', '12-25', 'derby'],
    tips: ['Open every day, 9:30 AM to 5 PM, except Thanksgiving, Christmas Eve and Christmas Day.', 'Most families stay 3–4 hours.'], match: 'kentucky science center' },
  { id: 'shaker', n: 'Shaker Village of Pleasant Hill', c: 'trip', act: [2, 'Walking the village grounds'], what: 'A restored 1800s Shaker village with farm animals, trails, and tours and talks through the day.', area: 'Harrodsburg', drive: 'About 45 min', addr: '3501 Lexington Rd, Harrodsburg, KY 40330', url: 'https://shakervillageky.org/', wiki: 'Shaker Village of Pleasant Hill', cost: 2, io: 'both', ages: 'All ages', time: '2–4 hr', crowd: 'trip',
    h: [{ f: '01-04', t: '03-23', w: 'We-Su 10-17', note: 'Winter hours' }, { w: 'Tu-Su 10-17' }], x: ['12-24', '12-25'],
    tips: ['Admission covers the historic village, the farm and the trails, with talks and tours through the day.', 'From early January into March its tours, shops and restaurant have closed on Mondays and Tuesdays, three winters running. This winter’s dates weren’t up in December 2026, so check its page.', 'Closed Christmas Eve and Christmas Day.'], match: 'shaker village' },
  { id: 'salato', n: 'Salato Wildlife Education Center', c: 'trip', act: [2, 'Short walks between the animals'], what: 'Kentucky wildlife up close in Frankfort: a bear, bison, bobcats, eagles and more.', area: 'Frankfort', drive: 'About 35 min', addr: '1 Sportsman’s Ln, Frankfort, KY 40601', url: 'https://fw.ky.gov/Education/Pages/Plan-Your-Visit.aspx', wiki: 'Salato Wildlife Education Center', cost: 1, costNote: 'Adults $5, ages 5–17 $3, under 5 free.', io: 'both', ages: 'All ages', tots: true, time: '1–2 hr', crowd: 'zoo',
    h: [{ f: '03-10', t: 'thx-1', w: 'Tu-Sa 9-16' }, { w: 'shut', note: 'Closed for the season; it reopens in mid-March' }],
    tips: ['Open mid-March to the day before Thanksgiving, Tuesday to Saturday, 9 AM to 4 PM.', 'The rest of the Fish and Wildlife grounds stay open every day, sunrise to sunset.'], match: 'salato' },
  { id: 'natbridge', n: 'Natural Bridge State Resort Park', c: 'trip', act: [3, 'A steep trail up to the arch'], hard: 'a steep trail hike to the arch', what: 'Hike up to a 78-foot natural sandstone arch at the edge of the Red River Gorge.', area: 'Slade, KY', drive: 'About 1 hr', addr: 'Natural Bridge State Resort Park, Slade, KY', url: 'https://parks.ky.gov/', wiki: 'Natural Bridge State Resort Park', cost: 0, costNote: 'Free to hike; the Skylift costs extra when it runs.', io: 'out', ages: 'All ages', time: '2–4 hr', crowd: 'trip', h: [{ w: 'daylight' }],
    tips: ['The trails are open all year but can be icy in winter.', 'The Skylift is closed December to February, runs weekends in March, and daily from April to late October.'], match: 'natural bridge' }];
for (const p of LIST) p.cat = CAT[p.c];

// DATES: 'MM-DD', 'thx' ± days, 'derby', or a holiday that moves, by name, for a given year
const DAYN = { Su: 0, Mo: 1, Tu: 2, We: 3, Th: 4, Fr: 5, Sa: 6 };
const thanksgiving = y => D.dayAt(y, 11, 1) + ((4 - D.partsOf(D.dayAt(y, 11, 1)).weekday + 7) % 7) + 21;
const derby = y => D.dayAt(y, 5, 1) + ((6 - D.partsOf(D.dayAt(y, 5, 1)).weekday + 7) % 7);
const NAMED = { mlk: 'Martin Luther King Jr. Day', pres: 'Presidents’ Day', easter: 'Easter', memorial: 'Memorial Day', labor: 'Labor Day' }, NAMEDAY = new Map();   // 2.13.1
const namedDay = (s, y) => { const k = s + y; if (!NAMEDAY.has(k)) NAMEDAY.set(k, D.holidaysOf(y).find(([, n]) => n === NAMED[s])[0]); return NAMEDAY.get(k); };
const dateOf = (s, y) => { const m = /^thx([+-]\d+)?$/.exec(s); if (m) return thanksgiving(y) + (+m[1] || 0); if (s === 'derby') return derby(y); if (NAMED[s]) return namedDay(s, y); const [mo, d] = s.split('-').map(Number); return D.dayAt(y, mo, d); };
const inRange = (day, f, t) => { if (!f) return true; const y = D.partsOf(day).year, a = dateOf(f, y), b = dateOf(t, y); return a <= b ? day >= a && day <= b : day >= a || day <= b; };
const closedOn = (p, day) => (p.x ?? []).some(s => (s.includes('..') ? inRange(day, ...s.split('..')) : dateOf(s, D.partsOf(day).year) === day));
const earlyOn = (p, day) => { for (const s in p.early ?? {}) if (dateOf(s, D.partsOf(day).year) === day) return p.early[s]; return null; };   // 2.13.1: the minute it closes early that day, or null
const seasonOf = (p, day) => (p.h ?? []).find(s => inRange(day, s.f, s.t)) ?? null;
const whereOf = (p, day) => (p.at ? p.at.find(s => inRange(day, s.f, s.t)) ?? p.at.at(-1) : { a: p.addr, where: '' });
// 'Tu-Sa 10-17, Su 13-17' → [[open, close] or null] by weekday, in minutes
const WEEK = new Map();
const weekOf = w => {
  if (WEEK.has(w)) return WEEK.get(w);
  const out = Array(7).fill(null), mins = s => { const [h, m] = s.split(':'); return +h * 60 + (+m || 0); };
  for (const part of w.split(',')) {
    const m = /^\s*(\w\w)(?:-(\w\w))?\s+([\d:]+)-([\d:]+)\s*$/.exec(part); if (!m) continue;
    const a = DAYN[m[1]], b = DAYN[m[2] ?? m[1]];
    for (let i = a, n = 0; n < 7; i = (i + 1) % 7, n++) { out[i] = [mins(m[3]), mins(m[4])]; if (i === b) break; }
  }
  WEEK.set(w, out); return out;
};
const daylight = (wx, day) => { const x = D.wxDay(wx, day); return [x?.rise > 0 ? x.rise : 450, x?.set > 0 ? x.set : 1050]; };

// OPEN OR NOT: k is open (now), later (opens later today), done (closed for the rest of today), shut (closed that day),
// season (closed for the season), daily (open every day, hours vary) or unknown. a/b: the day's hours in minutes. early: closing early that day.
// 3.0: Christmas Day and Thanksgiving, for a place that doesn't list its closings: not known, so it's never a pick then (a park is always open)
const holUnknown = (p, day) => { const P = D.partsOf(day); return !p.x && ((P.month === 12 && P.n === 25) || day === thanksgiving(P.year)); };
// a place whose hours aren't known is never a pick from 5 PM on, or from the closing its note gives ("9 AM – 5 PM", "about 6 to 10 AM")
const lateOf = note => { const m = /(?:–|-|\bto)\s*(\d\d?)(?::(\d\d))?\s*([AP])M\b/i.exec(note ?? ''); return m ? (+m[1] % 12 + (/p/i.test(m[3]) ? 12 : 0)) * 60 + (+m[2] || 0) : 1020; };
const statusOf = (p, day, min, wx) => {
  if (closedOn(p, day)) return { k: 'shut', holiday: true };
  const s = seasonOf(p, day), note = s?.note ?? '';
  if (s?.w === 'shut') return { k: 'season', note };   // closed for the season, holiday or not
  if (holUnknown(p, day) && s?.w !== 'daylight') return { k: 'unknown', note: 'Likely closed for the holiday: call first', hol: true };
  if (!s || s.w == null) return { k: 'unknown', note };
  if (s.w === '*') return { k: 'daily', note };
  const [a, b0] = s.w === 'daylight' ? daylight(wx, day) : weekOf(s.w)[D.partsOf(day).weekday] ?? [];
  if (a == null) return { k: 'shut', note };
  const dusk = s.w === 'daylight', cut = earlyOn(p, day), early = cut != null && cut < b0, b = early ? cut : b0;
  if (min == null) return { k: 'open', a, b, dusk, note, early };
  return { k: min < a ? 'later' : min < b ? 'open' : 'done', a, b, dusk, note, early };
};
// the next day it opens (within two weeks)
const nextOpen = (p, day, wx) => { for (let d = day + 1; d <= day + 14; d++) { const s = statusOf(p, d, null, wx); if (s.k === 'open' || s.k === 'daily') return { d, a: s.a }; if (s.k === 'unknown') return null; } return null; };
// the week's hours in words, for the season of that day
const weekText = (p, day) => {
  const s = seasonOf(p, day);
  if (!s || s.w == null) return s?.note || 'Hours vary: check before you go';
  if (s.w === 'shut') { const o = p.h.find(x => x.w && x.w !== 'shut'); return o ? 'In season: ' + weekWords(o.w) : s.note; }
  if (s.w === '*') return s.note;
  if (s.w === 'daylight') return 'Every day, dawn to dusk';
  return weekWords(s.w);
};
const weekWords = ww => {
  const w = weekOf(ww), names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], runsOf = order => { const runs = []; for (const i of order) { const k = w[i] ? w[i].join('-') : 'x', last = runs.at(-1); if (last && last.k === k) last.to = i; else runs.push({ k, from: i, to: i, h: w[i] }); } return runs; };
  const a = runsOf([1, 2, 3, 4, 5, 6, 0]), b = runsOf([0, 1, 2, 3, 4, 5, 6]), runs = b.length < a.length ? b : a, name = r => (r.from === r.to ? names[r.from] : names[r.from] + '–' + names[r.to]);
  if (runs.length === 1 && runs[0].h) return 'Every day, ' + D.span(...runs[0].h);
  const open = runs.filter(r => r.h), shut = runs.filter(r => !r.h).sort((x, y) => x.from - y.from);
  if (open.length === 1 && open[0].from === open[0].to) return names[open[0].from].replace(/^(\w+)$/, m => ({ Sun: 'Sundays', Mon: 'Mondays', Tue: 'Tuesdays', Wed: 'Wednesdays', Thu: 'Thursdays', Fri: 'Fridays', Sat: 'Saturdays' }[m])) + ' only, ' + D.span(...open[0].h);
  const lines = [...open.map(r => name(r) + ' ' + D.span(...r.h)), ...(shut.length ? ['Closed ' + shut.map(name).join(' & ')] : [])];
  return lines.join(lines.length > 2 ? '\n' : ' · ');
};

// HOW BUSY: an estimate, as for the events. No place publishes its visitor counts, so this adds up what usually moves crowds.
const PROF = {
  park: { b: 28, why: 'Playgrounds fill up on nice weekend afternoons' },
  nature: { b: 16, why: 'Trails rarely feel crowded' },
  museum: { b: 30, why: 'Kids’ museums are busiest on weekends and school breaks' },
  play: { b: 34, why: 'Indoor play spots fill up on weekends and rainy days' },
  library: { b: 20, why: 'Libraries stay calm; busiest at storytimes and after school' },
  horse: { b: 22, why: 'Busiest on weekends and big event days' },
  shop: { b: 36, why: 'Stores are busiest on weekend afternoons' },
  market: { b: 40, why: 'The market draws a Saturday-morning crowd' },
  zoo: { b: 34, why: 'Zoos are busiest on nice weekends and school breaks' },
  aqua: { b: 40, why: 'Aquariums and science centers draw big weekend and holiday crowds' },
  trip: { b: 24, why: 'Busiest on weekends' } };
const crowdOf = (p, day, min, wx) => {
  const pr = p.crowd, P = D.partsOf(day), wd = P.weekday, weekend = wd === 0 || wd === 6, sch = D.schoolOn(day), hol = D.holidayOn(day), thx = thanksgiving(P.year), reasons = [];
  let s = PROF[pr].b, evening = false;
  const add = (n, why) => { s += n; reasons.push({ n, why }); };
  reasons.push({ n: 0, why: PROF[pr].why });
  const peak = min >= 600 && min < 960;
  if (weekend) add(peak ? 16 : 8, peak ? 'Weekend late morning and afternoon are peak time' : 'Weekend');
  else if (sch.known && sch.out) add(peak ? 12 : 6, sch.name + ': kids are out of school');
  else if (min >= 510 && min < 900) add(pr === 'library' ? -2 : pr === 'shop' ? -10 : -12, 'School day: mostly little ones and their grown-ups');
  else if (min >= 900 && min < 1080 && ['park', 'library', 'play'].includes(pr)) add(6, 'After school');
  if (['museum', 'play', 'shop', 'library', 'trip'].includes(pr)) {   // 3.0: the shape of a day indoors
    const s1 = seasonOf(p, day), hr = s1?.w && !['shut', '*', 'daylight'].includes(s1.w) ? weekOf(s1.w)[wd] : null;
    if (hr && min >= hr[0] && min < hr[0] + 60) add(-9, 'It’s just opened'); else if (hr && min >= hr[1] - 60 && min < hr[1]) add(-7, 'The last hour is lighter'); else if (min >= 690 && min < 840) add(4, 'The middle of the day is fullest');
  }
  if (day === thx || hol === 'Christmas Day' || hol === 'New Year’s Day') add(-20, (day === thx ? 'Thanksgiving' : hol) + ': most families are home');
  else if (hol === 'Christmas Eve') add(pr === 'shop' ? 14 : -10, pr === 'shop' ? 'Christmas Eve: last-minute shoppers' : 'Christmas Eve: many families are home');
  else if (day === thx + 1) add(pr === 'shop' ? 26 : 8, pr === 'shop' ? 'Black Friday' : 'The day after Thanksgiving: many families are off');
  else if (hol && !weekend && /Day$/.test(hol) && !/Valentine|Patrick|Mother|Father|Halloween|Christmas|New Year|Easter/.test(hol)) add(10, hol + ': a day off for many families');
  if (pr === 'shop' && P.month === 12) { if (P.n >= 17 && P.n <= 23) add(18, 'The last week before Christmas is peak shopping'); else if (P.n < 17) add(9, 'Holiday shopping season'); else if (P.n === 26) add(14, 'Returns and gift cards'); }
  const o = D.wxHour(wx, day, Math.min(23, Math.floor(min / 60)));
  if (o) {
    const wet = D.wetAt(o), cold = o.a <= 0, hot = o.a >= 32, nice = o.a >= 15 && o.a <= 27 && o.p < 30 && !wet, half = p.io === 'both' ? 0.5 : 1;
    if (p.io !== 'in' && (wet || cold || hot)) add(Math.round(-18 * half), wet ? 'Rain or snow keeps most families away' : cold ? 'Cold keeps most families away' : 'Heat keeps people away');
    else if (p.io !== 'in' && nice) add(Math.round((weekend || sch.out ? 12 : 6) * half), 'Nice weather brings families outside');
    else if (p.io === 'in' && (wet || cold) && (weekend || (sch.known && sch.out))) add(10, (wet ? 'Rain' : 'Cold') + ' pushes families indoors');
    else if (p.io === 'in' && nice && weekend) add(-5, 'Nice weather pulls families outside');
  }
  for (const sp of p.sp ?? []) if (inRange(day, sp.f, sp.t) && (!sp.m || (min >= sp.m[0] && min < sp.m[1]))) { add(sp.n + (weekend && sp.wk ? sp.wk : 0), sp.why); if (sp.m && sp.m[0] >= 960) evening = true; }
  if (min >= 1080 && pr !== 'shop' && !evening) add(-8, 'Evening: most families have headed home');
  else if (min < 570 && pr !== 'market') add(-6, 'Early: just getting started');
  s = Math.max(5, Math.min(95, Math.round(s)));
  const level = s < 35 ? 0 : s < 55 ? 1 : s < 72 ? 2 : 3;
  return { s, level, word: D.LEVELS[level], reasons: [reasons[0], ...reasons.slice(1).sort((a, b) => Math.abs(b.n) - Math.abs(a.n))].slice(0, 5) };
};
// the hours to show on its little chart, and the quietest and busiest open times this week
const SLOTS = [540, 660, 780, 900, 1020, 1140];
const slotsOf = (p, day, wx) => SLOTS.map(m => { const st = statusOf(p, day, m + 30, wx), open = st.k === 'open' || st.k === 'daily' || st.k === 'unknown'; return { m, open, c: open ? crowdOf(p, day, m + 30, wx) : null }; });
const weekCrowd = (p, from, wx) => {
  let lo = null, hi = null;
  for (let d = from; d < from + 7; d++) for (const sl of slotsOf(p, d, wx)) { if (!sl.open) continue; const v = { d, m: sl.m, c: sl.c }; if (!lo || v.c.s < lo.c.s) lo = v; if (!hi || v.c.s > hi.c.s) hi = v; }
  return { lo, hi };
};

// GOOD FOR TODAY: open, suits the weather, likely not packed; day trips on days off
const dayWeather = (wx, day, today, clock) => {
  const x = D.wxDay(wx, day); if (!x) return null;
  const story = D.dayStory(wx, day, today, clock), hi = x.hi;
  return { x, story, wet: !!story?.wet, cold: hi <= 4, hot: hi >= 31, nice: hi >= 13 && hi <= 28 && !story?.wet && x.p < 40 };
};
const scoreOf = (p, day, min, wx, w, win, any = false, no = false) => {   // any: a day trip suits any day (him and the little one), not just days off
  if (no) return null;   // too much for the little one, or left out in Settings (hardP, options.js)
  const st = statusOf(p, day, min, wx);
  if (['shut', 'season', 'done'].includes(st.k) || st.hol) return null;
  if (st.k === 'unknown' && min >= lateOf(st.note)) return null;
  // her work day: only a place open for an hour of the family window (from 3:00 to 5:30 PM, or as he moved it), counted from the
  // window's start, or from the time asked or its opening if later; and no day trips
  if (win && (p.c === 'trip' || (st.k === 'open' && st.b - Math.max(min, win[0]) < 60) || (st.k === 'later' && (st.a > win[1] - 60 || st.b - Math.max(st.a, win[0]) < 60)))) return null;
  const P = D.partsOf(day), off = P.weekday === 0 || P.weekday === 6 || (D.schoolOn(day).known && D.schoolOn(day).out), why = [];
  let s = 50;
  if (st.k === 'unknown') s -= 12;
  if (st.k === 'open' && st.b - min < 100) s -= st.b - min < 50 ? 60 : 25;   // about to close
  if (w) {
    if (w.wet || w.cold) { if (p.io === 'in') { s += 26; why.push(w.wet ? 'wet' : 'cold'); } else if (p.io === 'out') s -= 36; else s -= 12; }
    else if (w.nice) { if (p.io === 'out') { s += 24; why.push('nice'); } else if (p.io === 'both') { s += 12; why.push('nice'); } else s -= 6; }
    else if (w.hot) { if (p.io === 'in') { s += 14; why.push('hot'); } else s -= 10; }
  }
  const at = st.k === 'later' ? st.a + 30 : min, c = crowdOf(p, day, at, wx);
  s -= c.level * 7; if (c.level === 0) why.push('quiet');
  if (p.cost === 0) { s += 6; why.push('free'); }
  if (p.c === 'trip') s += off || any ? 6 : -22;
  if (p.c === 'trip' && min > 840) s -= 30;
  if (p.c === 'library' && p.id !== 'lib-central') s -= 6;   // one library is enough for a list of three
  return { p, s, st, c, why };
};

root.IDEAS = { CATS, CAT, LIST, statusOf, nextOpen, weekText, crowdOf, slotsOf, weekCrowd, scoreOf, dayWeather, whereOf, closedOn, seasonOf, inRange, thanksgiving, lateOf };   // 3.8: lateOf, for Plan a day (plans.js, placeDay)
})(typeof window !== 'undefined' ? window : globalThis);
