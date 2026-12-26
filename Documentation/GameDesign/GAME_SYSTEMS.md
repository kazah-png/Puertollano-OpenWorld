# Game systems

## Reputation

Six axes from -100 to 100, in `law.js`.

| Axis | Raised by | Lowered by | Effect |
|---|---|---|---|
| Neighbours | Story, calm policing | Accidents, theft, robbery | Shown only, for now |
| Authority | Police calls | Offences | Recruitment, clearing a record |
| Underworld | Criminal story, escapes | Police calls, arrest | Blocks recruitment |
| Trade | Purchases, deliveries | Robbery | Prices from -10 % to +15 % |
| Community | Culture, donations, story | Accidents | Shown only, for now |
| Professional | Jobs | Misconduct | Job pay up to +40 % |

## Wanted system

Fictional pacing, unrelated to any real force. A witnessed offence raises heat from 0 to 100 and gives one to five levels, with one to four cars. Cars follow the road graph to the last place the player was seen. Officers continue on foot. Out of sight, heat falls after a grace period. Standing still next to a car or being reached on foot means arrest: a penalty, three hours lost, release at the station.

## Police career

1. Apply at the fictional station. Needs a clean standing and no wanted level.
2. Judgement test with three questions, then a timed driving course.
3. Shifts: uniform, patrol car, radio calls. Foot pursuit, car pursuit, neighbour dispute solved by choosing words, vehicle check against a description.
4. Ranks at 5, 14, 28 and 50 solved calls. Pay from 38 to 130 euros per call.
5. Hitting people or wrong decisions bring warnings. Three warnings suspend the badge for three days.

Arrests are abstract: reach the suspect and confirm.

## Everyday police and ambulances

A patrol car joins the traffic now and then, two officers may walk past, and a broken-down car may be attended at the roadside. Never more than one of each near the player. Which force appears is a rule of the game: local or national police in the city, Civil Guard mostly in villages and on open roads. Frequencies and routes are drawn by chance and mean nothing about the real forces. Officers in sight count as witnesses. Talking to them and helping at an incident is free and adds standing.

Ambulances drive by, sometimes on a call. Shifts can start at the hospital or at the invented base near Calle Ana María Matute.

## Jobs

| Job | Where | Loop | Pay |
|---|---|---|---|
| Taxi | Own car, J | Endless fares between real places | By distance and time |
| Courier | Job board | Four timed deliveries to shop doors | About 58 to 116 € |
| Bus | Job board | Eight real stops, comfort score | 45 to 90 € |
| Photography | Job board | Three landmarks, scored by framing, distance and light | 20 to 59 € |
| Food delivery | Job board | Orders on a borrowed scooter, tips by speed | From 41 € |
| Guided walk | Job board | Four stops, one has to know what is being shown | From 60 € |
| Street maintenance | Job board | Four faults: read the symptom, choose the fix | 22 to 66 € |
| Walking with the elderly | Job board | A walk at the pace of a resident, with conversation | 24 to 51 € |
| Vehicle transfer | Job board, after one courier job | Somebody else's car between two workshops; pay by condition | From 34 € |
| Police | Station | See above | 38 to 130 € per call |
| Fire service | Fire station | Bins, cars or grass on fire: drive, hose, water from the engine | 46 € per call and up |
| Ambulance | Hospital | Pick someone up and bring them in smoothly | 26 to 46 € per call and up |

Professional standing adds up to 40 %. Fire and ambulance work is a game loop, not a description of the real services.

## Vehicles

Damage goes to engine, bodywork, tyres and suspension, and each part changes the drive. The garage charges by part. Fuel burns five times faster than in reality; a litre costs 1.55 €. With an empty tank or a dead engine, Backspace calls the tow truck for 20 €. Presets: Arcade, Balanced and Simulation.

## Buses

Three lines over the official stops, 1.20 € a ride. At a stop, E shows the waiting time and the route, or waits. On board, E asks for the next stop and Space skips ahead.


## Police

`police.js` is a state machine: patrol, observe, investigate, approach, stop, pursuit, arrest, transport, detention, resolved. What happens depends on the weight of what was done and on whether one cooperates. Minor things end in a word or a fine; serious ones, or running after being told to stop, end in an arrest, on foot or beside the car. `U` is giving oneself up. In the cell the time is on screen, and sitting down makes it shorter. An arrest takes no money. Fines are separate, and can be paid from the phone. Pace, numbers and behaviour are invented.

## Residents and street life

`life.js` keeps 240 invented residents. Each one is worked out from a number: name, trade, temper, friends, likes and a timetable, so the same person is at the same place at the same hour in every game. Far away they are only that timetable. Within about 130 m they walk about with everybody else, updated every third frame beyond 62 m. Within earshot they also talk: `chats.js` has the conversations, with conditions for hour, weather and day, and they do not repeat until most have been heard. Pressing E talks to anyone.

Queues form at bakers, chemists, food shops, tobacconists and bookshops, five people at most, only during opening hours. Seven events happen now and then, one at a time and out of sight: a street musician, a circle of friends, children with a ball, a lost dog, a delivery, a repair, a lost wallet. Each can be joined or ignored.

Traffic asks what each street is for (homes, shops, works, open road, main street) and gives it its own hours.

## Lika

`lika.js`. One instance at most, never in view when she appears, always on a pavement or path. F8 calls her; she refuses indoors, in a vehicle, with the police around, during other jobs and for 45 seconds after the last time. She talks at three times the normal speed. The instructions always arrive by phone, with accept and decline, and an option gives readable subtitles. Her slippers are our own design.

## Defence gear

`gear.js`. A handgun and five close-range objects, sold only by Tino, an invented dealer with an old van (see Night merchant). Condition drops with use and lowers the effect, down to 55 %; a very worn handgun sometimes does nothing; a maintenance kit restores it. Carrying one in the hand scares people and is an offence if an officer sees it. Whoever is hit falls, gets up and runs. Nobody dies and no wounds are shown.

## Night merchant

`merchant.js`. Tino opens his van at 00:00 and closes at 04:00 of the game clock. The stop of each night is worked out from the number of the day, so a loaded game cannot move him or bring a second van. There is one mesh and one man; both leave after closing time, once nobody looks. The counter checks the clock again when the player pays. The five stops are pieces of empty ground chosen by the game and mean nothing outside it. He writes to the phone on the first night, on every third night, and always once the player has bought something.

## Physical condition

`fitness.js`. Three qualities from 0 to 100: strength, stamina and endurance. Condition is their mean. There is no second stamina bar: the qualities only change numbers of the systems that existed.

| Quality | Effect at 100 |
|---|---|
| Strength | Close-range blows +35 %, five more places in the backpack, 30 % less effort when jumping or training |
| Stamina | Running costs 36 % less |
| Endurance | Stamina returns 55 % faster, tiredness builds up more slowly |
| Condition | Health returns up to 80 % faster |

Training is played. Repetitions ask for E or a click inside the green zone; the treadmill and the bike ask to hold W so that the pace stays in it. Good timing gives up to three times more. Each further session of the same quality on the same day is worth less, higher levels grow more slowly, tiredness lowers the result, and the same exercise needs an hour of rest. Above 88 of tiredness the body refuses; it goes down with the hours and with sleep. Push-ups, squats and jumping jacks can be done anywhere from the phone and are worth 20 % less.

Gyms are the six that the business registry places by address. Their interiors, prices (6 € a day, 28 € for 30 days) and staff are invented. Outside opening hours nobody trains.

## World events

`events.js`. Every kind is an entry of `KINDS`: category (road or street), weight, hours, weather, and the functions that set it up, move it, answer the player and end it. The manager decides when. It allows one of each category at a time, rests 55 to 125 seconds after each start, waits seven minutes before the same kind repeats, avoids the last three kinds and the last six places, and stays quiet during missions, jobs and pursuits. Quiet hours have fewer. A seed taken from the day makes a day repeatable.

Places are drawn out of sight. Cars go round what blocks a lane. Whoever comes to help starts at least 90 m away, follows the streets and brakes behind other cars. When an event ends, people get into their car or walk off, vehicles drive away, and everything is removed once it is out of view; after 90 seconds it is removed in any case. An event that fails is reported in the console and removed.

Arguments may end in a short, non-graphic scuffle. Places are random and people are invented; no neighbourhood is more prone than another.

## Combat

One invented non-lethal device, the Chispa. Energy recharges, so there is no ammunition. Targets fall asleep. Used in one mission; using it on passers-by is an offence.

## Criminal story

Three missions from Rufo Candil: a van, a confrontation, a savings bank that exists only in the game. The bank, its mechanism and its layout are invented. Closed to serving officers.

## Economy

Start with 40 €. Meals 8 to 17 €, clothes 9 to 126 €, weekly rent from 50 €, scooter 290 €, cars 780 to 6,900 €, homes 2,750 to 17,300 €. Selling a vehicle returns less than its price in every tested case.
