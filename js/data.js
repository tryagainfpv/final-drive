// All game data: items, weapons, loot tables, recipes and RV modules. No logic, no drawing.
// Tune the game from here.

// ---------- items ----------
// n name, c category, w/h grid size, kg weight, v base value, st stack limit, r rarity 0..4, d description
export const RARITY = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RCOL = ['#8d99a0', '#4fb477', '#3f9be0', '#b06be0', '#f2a33a'];
const I = (n, c, w, h, kg, v, st, r, d, x) => ({n, c, w, h, kg, v, st, r, d, ...x});
export const ITEMS = {
  // weapons
  // pistols
  pistol:   I('9mm service pistol', 'weapon', 2, 1, .9, 180, 1, 0, 'Reliable and quiet enough. One head shot drops an unarmored scav.', {slot: 'sidearm', gun: 'pistol'}),
  p45:      I('Heavy .45 pistol', 'weapon', 2, 1, 1.1, 270, 1, 1, 'Eight big slow rounds in a steel frame older than your father.', {slot: 'sidearm', gun: 'p45'}),
  revolver: I('Magnum revolver', 'weapon', 2, 1, 1.3, 420, 1, 2, 'Six rounds, big holes. Shares ammo with the rifles.', {slot: 'sidearm', gun: 'revolver'}),
  ptac:     I('Tactical pistol', 'weapon', 2, 1, 1, 560, 1, 2, 'Comes with a red dot and a threaded barrel. Somebody paid for this properly.', {slot: 'sidearm', gun: 'ptac'}),
  pauto:    I('Machine pistol', 'weapon', 2, 2, 1.3, 980, 1, 3, 'Thirty rounds out of one hand in under two seconds. Aim low.', {slot: 'sidearm', gun: 'pauto'}),
  // submachine guns
  mac:      I('Boxy scrap SMG', 'weapon', 3, 2, 2.4, 420, 1, 0, 'A steel box that spits 9mm. Point it at the whole room.', {slot: 'primary', gun: 'mac'}),
  smg:      I('Tactical SMG', 'weapon', 3, 2, 2.6, 760, 1, 1, 'Eats 9mm. Calm, accurate and great indoors.', {slot: 'primary', gun: 'smg'}),
  tommy:    I('Drum SMG', 'weapon', 3, 2, 4.6, 1250, 1, 2, 'Fifty rounds of .45 in a drum. Heavy, loud, and a hundred years old.', {slot: 'primary', gun: 'tommy'}),
  pdw:      I('Bullpup PDW', 'weapon', 3, 2, 2.8, 2400, 1, 3, 'Fifty rounds lie flat along the top. Hardly kicks, and goes through soft armor.', {slot: 'primary', gun: 'pdw'}),
  vector:   I('Low recoil SMG', 'weapon', 3, 2, 2.9, 4200, 1, 4, 'The bolt drops down instead of back, so the muzzle stays put while .45 pours out.', {slot: 'primary', gun: 'vector'}),
  // shotguns
  sawn:     I('Sawed-off double', 'weapon', 3, 1, 2, 260, 1, 0, 'Two barrels, two shots, no manners. Deadly across a table, useless across a street.', {slot: 'primary', gun: 'sawn'}),
  shotgun:  I('Wooden pump shotgun', 'weapon', 4, 1, 3.2, 520, 1, 1, 'Clears a doorway. Wakes the street.', {slot: 'primary', gun: 'shotgun'}),
  trench:   I('Tactical trench gun', 'weapon', 4, 1, 3.7, 900, 1, 2, 'Seven in the tube, four more on the side, and a heat shield so you can keep going.', {slot: 'primary', gun: 'trench'}),
  combat:   I('Combat semi-auto shotgun', 'weapon', 4, 2, 3.8, 2000, 1, 3, 'No pumping. Eight shells as fast as you can pull.', {slot: 'primary', gun: 'combat'}),
  autosg:   I('Auto drum shotgun', 'weapon', 4, 2, 5.4, 4400, 1, 4, 'Full auto 12 gauge with a drum. The argument is over.', {slot: 'primary', gun: 'autosg'}),
  // hunting and sniper rifles
  lever:    I('Lever-action rifle', 'weapon', 5, 1, 3.1, 430, 1, 0, 'Eight rounds, open sights, and a lever you will want to work even when it is empty.', {slot: 'primary', gun: 'lever'}),
  rifle:    I('Wooden hunting rifle', 'weapon', 5, 1, 3.6, 600, 1, 0, 'Bolt action with a 4 to 10 power scope. Goes through two of them.', {slot: 'primary', gun: 'rifle'}),
  dmr:      I('Marksman rifle', 'weapon', 5, 1, 4.6, 1500, 1, 1, 'Semi-auto with real reach. Follow-up shots without working a bolt.', {slot: 'primary', gun: 'dmr'}),
  arctic:   I('Arctic bolt sniper', 'weapon', 5, 2, 6.4, 2300, 1, 2, 'Built to work in the snow by people who wait. Bipod and a 5 to 14 power scope.', {slot: 'primary', gun: 'arctic'}),
  recon:    I('Suppressed recon rifle', 'weapon', 5, 2, 5.8, 3300, 1, 3, 'The silencer is part of the barrel. They hear the bullet, not you.', {slot: 'primary', gun: 'recon'}),
  fifty:    I('Anti-materiel .50', 'weapon', 5, 2, 12.5, 6400, 1, 4, 'Made for engines, not people. Goes through an RV wall and whoever leans on it.', {slot: 'primary', gun: 'fifty'}),
  // assault rifles
  ak:       I('Wood-stock assault rifle', 'weapon', 4, 2, 3.6, 950, 1, 0, 'Hits hard, kicks hard, never jams. There are a hundred million of them for a reason.', {slot: 'primary', gun: 'ak'}),
  cqb:      I('Short-barrel CQB rifle', 'weapon', 3, 2, 2.9, 1150, 1, 1, 'A carbine with the front sawn off at the factory. Fast, loud and close.', {slot: 'primary', gun: 'cqb'}),
  carbine:  I('Tactical carbine', 'weapon', 4, 2, 3.4, 1300, 1, 1, 'Full auto rifle that takes nearly every attachment there is.', {slot: 'primary', gun: 'carbine'}),
  arc:      I('Carry-handle rifle', 'weapon', 4, 2, 3.6, 1700, 1, 2, 'Light, straight shooting, and you can see through the magazine how bad it is.', {slot: 'primary', gun: 'arc'}),
  bull:     I('Bullpup assault rifle', 'weapon', 3, 2, 3.7, 1750, 1, 2, 'The magazine sits behind the grip. Short gun, long barrel, very fast.', {slot: 'primary', gun: 'bull'}),
  aug:      I('Scoped bullpup rifle', 'weapon', 3, 2, 3.8, 2700, 1, 3, 'A small scope built into the carry handle. Steady as a table.', {slot: 'primary', gun: 'aug'}),
  battle:   I('Long battle rifle', 'weapon', 5, 2, 4.4, 3100, 1, 3, 'Full power rounds, twenty at a time. Two hits settle most things.', {slot: 'primary', gun: 'battle'}),
  proto:    I('Prototype rail rifle', 'weapon', 4, 2, 3.9, 5600, 1, 4, 'No maker, no serial number, and it hums. Hits like a battle rifle and barely moves.', {slot: 'primary', gun: 'proto'}),
  crowbar:  I('Crowbar', 'weapon', 1, 3, 2, 45, 1, 0, 'Melee. Also pries open locked cases and safes, loudly.', {slot: 'melee', melee: 'crowbar'}),
  bat:      I('Nail bat', 'weapon', 1, 3, 1.4, 60, 1, 1, 'Faster than the crowbar, with more nails.', {slot: 'melee', melee: 'bat'}),
  fireaxe:  I('Fire axe', 'weapon', 1, 3, 3, 160, 1, 2, 'Slow. Ends the conversation.', {slot: 'melee', melee: 'fireaxe'}),
  machete:  I('Machete', 'weapon', 1, 3, .9, 90, 1, 1, 'Light and quick.', {slot: 'melee', melee: 'machete'}),
  wrench:   I('Pipe wrench', 'weapon', 1, 3, 2.4, 55, 1, 0, 'Every mechanic has one. Every mechanic has used one.', {slot: 'melee', melee: 'wrench'}),
  // ammo
  a9:       I('9mm rounds', 'ammo', 1, 1, .012, 1.2, 60, 0, 'For most pistols and submachine guns.'),
  a45:      I('.45 rounds', 'ammo', 1, 1, .021, 2, 60, 1, 'Slow and heavy. For the .45 pistol, the drum SMG and the low recoil SMG.'),
  hp9:      I('9mm hollow points', 'ammo', 1, 1, .012, 3, 60, 2, 'Hits bare skin a third harder. Armor stops more of it. Loads before plain 9mm.', {of: 'a9'}),
  a12:      I('12 gauge shells', 'ammo', 1, 1, .04, 4, 24, 1, 'For shotguns and the scattergun turret.'),
  slug12:   I('12 gauge slugs', 'ammo', 1, 1, .05, 8, 24, 2, 'One heavy slug instead of nine pellets. Reaches twice as far. Loads before plain shells.', {of: 'a12'}),
  a50:      I('.50 rounds', 'ammo', 1, 1, .11, 22, 20, 4, 'As long as your hand. Only the anti-materiel rifle takes them.'),
  a556:     I('Rifle rounds', 'ammo', 1, 1, .016, 3, 60, 1, 'For rifles, the magnum and the RV machine gun.'),
  ap556:    I('Armor piercing rounds', 'ammo', 1, 1, .017, 7, 60, 3, 'Goes through most of the armor, and one more man behind it. Loads before plain rifle rounds.', {of: 'a556'}),
  // thrown
  pipebomb: I('Pipe bomb', 'thrown', 1, 1, .8, 90, 4, 1, 'Throw with G. Also feeds the mortar turret.', {thrown: 1}),
  molotov:  I('Molotov', 'thrown', 1, 2, .9, 60, 1, 1, 'Throw with G. Burns an area for eight seconds.', {thrown: 1}),
  racket:   I('Noise maker', 'thrown', 1, 1, .3, 40, 3, 1, 'An alarm clock taped to a tin. Throw it, and every scav nearby goes to look.', {thrown: 1}),
  // meds and food
  bandage:  I('Bandage', 'med', 1, 1, .1, 25, 5, 0, 'Heals 20. Quick.', {heal: 20, t: 2.2}),
  medkit:   I('First aid kit', 'med', 2, 2, 1, 160, 1, 1, 'Heals 75.', {heal: 75, t: 3.5}),
  pills:    I('Painkillers', 'med', 1, 1, .1, 55, 3, 1, 'Heals 10 and takes the edge off hits for 60 seconds.', {heal: 10, tough: 60, t: 1.4}),
  stim:     I('Stim shot', 'med', 1, 1, .1, 190, 3, 2, 'Heals 45 in a second. Full stamina, and hits hurt less for 25 seconds.', {heal: 45, stam: 1, boost: 40, tough: 25, t: 1.1}),
  surgery:  I('Field surgery kit', 'med', 2, 2, 1.4, 420, 1, 3, 'Heals everything, if you have six quiet seconds.', {heal: 100, t: 6}),
  beans:    I('Canned beans', 'food', 1, 1, .5, 14, 4, 0, 'Slowly heals 25 over 25 seconds.', {regen: 25, food: 40, water: 6, t: 3.4}),
  chips:    I('Potato chips', 'food', 1, 2, .2, 9, 1, 0, 'Slowly heals 12. Salty.', {regen: 12, food: 20, water: -6, t: 2.6}),
  water:    I('Water bottle', 'food', 1, 1, .5, 10, 4, 0, 'Refills stamina and slowly heals 8.', {regen: 8, stam: 1, water: 45, t: 2.4}),
  energy:   I('Energy drink', 'food', 1, 1, .3, 28, 4, 1, 'Double stamina recovery for 90 seconds.', {boost: 90, stam: 1, water: 22, t: 2.1}),
  coffee:   I('Coffee beans', 'food', 1, 1, .5, 65, 2, 1, 'People at the shop trade a lot for this.'),
  // tools
  lockpick: I('Lockpick set', 'tool', 1, 1, .1, 70, 5, 1, 'Opens a lock without noise. Used up.'),
  hotwire:  I('Hot-wiring kit', 'tool', 2, 2, 1.6, 650, 1, 2, 'Starts another crew\'s empty RV at the driver\'s door. Takes 12 seconds, sets off the alarm, and burns out after one use. Your crew can only keep one RV running, so the old one stays behind.'),
  repair:   I('RV repair kit', 'tool', 2, 2, 4, 170, 1, 1, 'Use beside the RV to restore 150 hull and make the worst damaged part as good as new.'),
  welder:   I('Portable welder', 'tool', 2, 2, 3.4, 260, 1, 1, 'Hold F beside your RV to weld tires, turrets, armor and the hull back together. Runs on a small gas bottle. A propane tank refills it, and so does going home.', {gas: 100}),
  jerry:    I('Jerry can', 'tool', 2, 2, 9, 80, 1, 0, 'Use beside the RV to add 20 litres.'),
  scanner:  I('Crew scanner', 'tool', 1, 2, .6, 380, 1, 2, 'Use it to see everybody within 200 meters on your compass and map for 30 seconds. Scavs, crews and their RVs. Good for five uses.', {uses: 5}),
  prybar:   I('Quiet pry bar', 'weapon', 1, 3, 1.8, 260, 1, 2, 'Opens locks without a sound, and another crew\'s RV in six seconds without setting off the alarm.', {slot: 'melee', melee: 'prybar'}),
  // attachments: right click a gun with one of these in your pack
  dot:      I('Mini reflex sight', 'mod', 1, 1, 0.1, 220, 1, 0, '', {mod: 'dot'}),
  holo:     I('Holographic sight', 'mod', 1, 1, 0.2, 340, 1, 1, '', {mod: 'holo'}),
  prism:    I('2x tactical prism', 'mod', 1, 1, 0.3, 480, 1, 2, '', {mod: 'prism'}),
  scope8:   I('8x long scope', 'mod', 2, 1, 0.6, 900, 1, 3, '', {mod: 'scope8'}),
  thermal:  I('Thermal optic', 'mod', 2, 1, 0.8, 2600, 1, 4, '', {mod: 'thermal'}),
  sup:      I('Pistol silencer', 'mod', 1, 1, 0.25, 420, 1, 1, '', {mod: 'sup'}),
  supr:     I('Rifle silencer', 'mod', 2, 1, 0.5, 780, 1, 2, '', {mod: 'supr'}),
  supb:     I('Bottle silencer', 'mod', 1, 1, .1, 24, 1, 0, '', {mod: 'supb'}),
  choke:    I('Shotgun choke', 'mod', 1, 1, 0.15, 160, 1, 0, '', {mod: 'choke'}),
  comp:     I('Tactical compensator', 'mod', 1, 1, 0.15, 280, 1, 1, '', {mod: 'comp'}),
  brake50:  I('Heavy muzzle brake', 'mod', 1, 1, 0.4, 700, 1, 3, '', {mod: 'brake50'}),
  xmag:     I('Extended pistol mag', 'mod', 1, 1, 0.2, 190, 1, 0, '', {mod: 'xmag'}),
  magar:    I('Fast-pull rifle mag', 'mod', 1, 1, 0.2, 260, 1, 1, '', {mod: 'magar'}),
  saddle:   I('Shell saddle', 'mod', 1, 1, 0.3, 210, 1, 1, '', {mod: 'saddle'}),
  drum:     I('High-capacity drum', 'mod', 2, 1, 1.1, 950, 1, 3, '', {mod: 'drum'}),
  magsn:    I('Match sniper mag', 'mod', 1, 1, 0.25, 420, 1, 2, '', {mod: 'magsn'}),
  grip:     I('Vertical grip', 'mod', 1, 1, 0.15, 150, 1, 0, '', {mod: 'grip'}),
  agrip:    I('Angled grip', 'mod', 1, 1, 0.15, 240, 1, 1, '', {mod: 'agrip'}),
  laser:    I('Laser module', 'mod', 1, 1, 0.2, 460, 1, 2, '', {mod: 'laser'}),
  light:    I('Tactical flashlight', 'mod', 1, 1, 0.2, 170, 1, 0, '', {mod: 'light'}),
  bipod:    I('Heavy bipod', 'mod', 2, 1, 0.5, 430, 1, 2, '', {mod: 'bipod'}),
  swire:    I('Wire folding stock', 'mod', 1, 1, 0.4, 140, 1, 0, '', {mod: 'swire'}),
  stac:     I('Carbine stock', 'mod', 1, 1, 0.5, 300, 1, 1, '', {mod: 'stac'}),
  brace:    I('Pistol brace', 'mod', 1, 1, 0.4, 420, 1, 2, '', {mod: 'brace'}),
  ssnip:    I('Sniper stock', 'mod', 2, 1, 0.9, 820, 1, 3, '', {mod: 'ssnip'}),
  gripkit:  I('Grip and pad kit', 'mod', 1, 1, 0.2, 120, 1, 0, '', {mod: 'gripkit'}),
  // one of a kind machine parts: each one raises a workshop station
  p_drill:  I('Drill press head', 'part', 2, 2, 7, 700, 1, 3, 'For the workbench, level 2.'),
  p_lathe:  I('Lathe chuck', 'part', 2, 2, 8, 1500, 1, 4, 'For the workbench, level 3.'),
  p_vise:   I('Barrel vise', 'part', 2, 1, 4, 700, 1, 3, 'For the gun bench, level 2.'),
  p_mill:   I('Milling head', 'part', 2, 2, 8, 1500, 1, 4, 'For the gun bench, level 3.'),
  p_dies:   I('Reloading dies', 'part', 2, 1, 1.2, 700, 1, 3, 'For the reloading press, level 2.'),
  p_feed:   I('Case feeder', 'part', 2, 2, 5, 1500, 1, 4, 'For the reloading press, level 3.'),
  p_ster:   I('Sterilizer', 'part', 2, 2, 6, 700, 1, 3, 'For the med station, level 2. Winnie wants one too.'),
  p_mon:    I('Heart monitor', 'part', 2, 2, 4, 1500, 1, 4, 'For the med station, level 3.'),
  p_roll:   I('Leather roller', 'part', 2, 1, 5, 700, 1, 3, 'For the sewing bench, level 2.'),
  p_jack:   I('Hydraulic jack', 'part', 2, 2, 9, 1500, 1, 4, 'For the sewing bench, level 3.'),
  p_scope:  I('Oscilloscope', 'part', 2, 2, 5, 700, 1, 3, 'For the electronics bench, level 2.'),
  p_arm:    I('Robot arm', 'part', 2, 2, 6, 1500, 1, 4, 'For the electronics bench, level 3.'),
  // what only one kind of place has. Nobody sells it
  l_saw:    I('Circular saw blade', 'mat', 2, 2, 3, 190, 1, 2, 'Only at Pritchard Sawmill. For the workbench, the saw ram and the wheel scythes.'),
  l_caps:   I('Blasting caps', 'mat', 1, 1, .4, 240, 3, 2, 'Only at Harlan Quarry. For the reloading press and the pipe bomb mortar.'),
  l_coil:   I('Transformer coil', 'mat', 2, 2, 6, 340, 1, 2, 'Only at the County Substation. For the electronics bench, the arc coil and the electric skin.'),
  l_gear:   I('Truck gearbox', 'mat', 3, 2, 16, 460, 1, 2, 'Only at Pete\'s Salvage. For the workbench and the bigger engines.'),
  l_hide:   I('Tanned hide', 'mat', 2, 1, 1.5, 130, 3, 1, 'Only in the cabins in the woods. For the gun bench and the sewing bench.'),
  l_still:  I('Copper still coil', 'mat', 2, 2, 2, 220, 1, 2, 'Only at Sunny Acres. For the med station.'),
  l_marine: I('Marine battery', 'mat', 2, 2, 11, 360, 1, 2, 'Only at the pier on Lake Harlan. For the electronics bench, the sentry brain and the floodlights.'),
  l_cup:    I('Silver chalice', 'val', 1, 2, .8, 900, 1, 3, 'Only at St. Mary Chapel. Traders give their best things for it.'),
  l_lens:   I('Lookout lens', 'mat', 1, 1, .6, 380, 1, 2, 'Only in the lookout towers. For the gun bench and good optics.'),
  l_cold:   I('Medical cold box', 'mat', 2, 2, 4, 400, 1, 2, 'Only at the train wreck. For the med station and the med bay.'),
  l_fert:   I('Fertilizer', 'mat', 1, 2, 8, 90, 1, 1, 'Only on farms. For the reloading press, and a cheap way to gunpowder.'),
  l_pump:   I('Fuel pump', 'mat', 1, 2, 3, 170, 1, 1, 'Only at gas stations. For the fuel tank, the flamethrower and the nitro.'),
  l_book:   I('Motel guest book', 'val', 1, 1, .5, 420, 1, 2, 'Only at the Starlite Motel. Pell knows some of the names in it.'),
  // materials
  scrap:    I('Scrap metal', 'mat', 1, 1, .8, 8, 10, 0, 'The base of nearly everything.'),
  bolts:    I('Nuts and bolts', 'mat', 1, 1, .3, 7, 20, 0, 'Holds the RV together. Literally.'),
  tape:     I('Duct tape', 'mat', 1, 1, .2, 16, 6, 0, 'Holds everything else together. Drag it onto an empty water bottle.'),
  bottle:   I('Empty water bottle', 'mat', 1, 1, .03, 1, 4, 0, 'Light, and nearly worthless. Drag duct tape onto it and it goes on a gun as a silencer, for one magazine.'),
  cloth:    I('Cloth', 'mat', 1, 1, .2, 6, 10, 0, 'For bandages, bags and fuses.'),
  pipe:     I('Steel pipe', 'mat', 1, 2, 1.4, 20, 2, 0, 'Barrels, frames and bombs.'),
  plate:    I('Steel plate', 'mat', 2, 2, 6, 60, 2, 1, 'Armor and rams.'),
  spring:   I('Heavy spring', 'mat', 1, 1, .7, 24, 4, 1, 'Feeds, recoil and suspension.'),
  hose:     I('Rubber hose', 'mat', 1, 1, .4, 14, 4, 0, 'Fuel lines and flamethrowers.'),
  oil:      I('Motor oil', 'mat', 1, 2, 1, 30, 1, 0, 'Engine work.'),
  engpart:  I('Engine parts', 'mat', 2, 2, 5, 140, 1, 2, 'Pistons, gaskets, a turbine if you are lucky.'),
  motor:    I('Electric motor', 'mat', 2, 1, 2.2, 95, 1, 1, 'Turns turrets and saws.'),
  battery:  I('Car battery', 'mat', 2, 1, 7, 75, 1, 1, 'Heavy, and worth it.'),
  wire:     I('Wiring', 'mat', 1, 1, .2, 12, 10, 0, 'Copper with a bit of house still attached.'),
  circuit:  I('Circuit board', 'mat', 1, 1, .1, 65, 5, 1, 'Anything that thinks needs one.'),
  optic:    I('Optics', 'mat', 1, 1, .3, 85, 3, 2, 'Lenses for sentries, or a scope for a carbine.'),
  powder:   I('Gunpowder', 'mat', 1, 1, .3, 22, 10, 1, 'Ammo and bombs.'),
  chem:     I('Chemicals', 'mat', 1, 1, .5, 18, 6, 0, 'From under the sink. Do not sniff.'),
  propane:  I('Propane tank', 'mat', 2, 2, 8, 90, 1, 1, 'Flamethrower fuel cell.'),
  // valuables
  cash:     I('Cash', 'cash', 1, 1, 0, 1, 200000, 0, 'Banked as soon as you get home.'),
  phone:    I('Smartphone', 'val', 1, 1, .2, 110, 1, 1, 'No signal. Sells anyway.'),
  watch:    I('Gold watch', 'val', 1, 1, .1, 320, 1, 2, 'Still ticking.'),
  jewel:    I('Jewelry', 'val', 1, 1, .1, 240, 3, 2, 'Rings and a chain.'),
  silver:   I('Silverware', 'val', 1, 2, .9, 95, 1, 1, 'The good set, for guests.'),
  camera:   I('Camera', 'val', 2, 1, .8, 210, 1, 1, 'Can be broken down for optics.'),
  laptop:   I('Laptop', 'val', 2, 2, 2, 330, 1, 2, 'Sell it, or strip it for boards.'),
  console:  I('Game console', 'val', 3, 1, 2.6, 270, 1, 1, 'Someone was one save from the end.'),
  gpu:      I('Graphics card', 'val', 2, 1, 1.1, 620, 1, 3, 'Holds its value even now.'),
  whiskey:  I('Old whiskey', 'val', 1, 2, 1.2, 150, 1, 1, 'Older than whoever stashed it.'),
  // one for each storage at level 3. Very few people in the county have ever held one
  x_plaque: I('Founder\'s plaque', 'part', 2, 2, 4, 5200, 1, 4, 'Turns up in containers at Fort Harlan, hardly ever. For the gun wall, level 3.'),
  x_gauge:  I('Master gauge blocks', 'part', 2, 1, 3, 4800, 1, 4, 'Turns up in containers at Tolliver Freight, hardly ever. For the parts bins, level 3.'),
  x_wheel:  I('Blast door wheel', 'part', 2, 2, 9, 5000, 1, 4, 'Turns up in containers at Harlan Quarry, hardly ever. For the ammo locker, level 3.'),
  x_cryo:   I('Cryo compressor', 'part', 2, 2, 11, 5400, 1, 4, 'Turns up in containers at the train wreck, hardly ever. For the fridge, level 3.'),
  x_dial:   I('Swiss vault dial', 'part', 1, 1, 1.2, 6000, 1, 4, 'Turns up in containers at Lakeview Flats, hardly ever. For the safe, level 3.'),
  x_shears: I('Golden tailor shears', 'part', 2, 1, .8, 5000, 1, 4, 'Turns up in containers at Silver Pines Resort, hardly ever. For the wardrobe, level 3.'),
  goldbar:  I('Gold bar', 'val', 1, 1, 6, 1600, 1, 4, 'Heavier than it looks.'),
  // schematics: learned the moment you get them home
  s_sentry: I('Schematic: sentry brain', 'sch', 1, 1, .1, 450, 1, 3, 'Lets you build the module that fires turrets for you.'),
  s_arc:    I('Schematic: arc coil', 'sch', 1, 1, .1, 450, 1, 3, 'Lets you build a turret that needs no ammo.'),
  s_saw:    I('Schematic: saw ram', 'sch', 1, 1, .1, 450, 1, 3, 'Lets you build the loudest front bumper there is.'),
  s_comp:   I('Schematic: composite armor', 'sch', 1, 1, .1, 500, 1, 3, 'Lets you build the best plating.')
};
// ---------- things to wear ----------
// slot: head face top vest pants hands bag. m models worn, t their colours by slot letter (see rig.js), arm share of damage stopped,
// g pockets or pack space, mv walking speed, see how easily you are noticed, hair 0 hides it 1 trims it, full covers the face, z thickness under a pack
const G = (id, n, slot, w, h, kg, v, r, d, m, t, x) => { ITEMS[id] = {n, c: slot === 'bag' ? 'pack' : slot === 'vest' ? 'armor' : 'cloth', w, h, kg, v, st: 1, r, d, slot, m, t, ...x}; };
// hats and helmets
G('beanie', 'Wool beanie', 'head', 1, 1, .1, 14, 0, 'Warm. Stops nothing.', ['beanie'], {D: ['#7c3d34']}, {arm: .02, hair: 1});
G('beanie2', 'Watch cap', 'head', 1, 1, .1, 14, 0, 'Dark, quiet, itchy.', ['beanie'], {D: ['#2f343c']}, {arm: .02, hair: 1, see: .97});
G('cap', 'Ball cap', 'head', 1, 1, .1, 12, 0, 'Keeps the sun out of your sights.', ['cap'], {D: ['#3d5a6a']}, {arm: .01, hair: 1});
G('boonie', 'Boonie hat', 'head', 2, 1, .2, 40, 0, 'Breaks up your outline.', ['bucket'], {D: ['#77805a', 'camo']}, {arm: .02, hair: 1, see: .9});
G('cowboy', 'Cowboy hat', 'head', 2, 2, .3, 75, 1, 'Somebody loved this hat.', ['cowboy'], {D: ['#8a6238']}, {arm: .03, hair: 1});
G('ushanka', 'Ushanka', 'head', 2, 1, .4, 65, 1, 'Fur flaps, brass star.', ['ushanka'], {D: ['#5d6b52']}, {arm: .05, hair: 1});
G('dorag', 'Biker rag', 'head', 1, 1, .1, 10, 0, 'Tie it tight.', ['dorag'], {D: ['#b03a30', 'floral']}, {arm: .01, hair: 1});
G('pot', 'Saucepan helmet', 'head', 2, 1, .8, 12, 0, 'It rings when they hit it.', ['pot'], {}, {arm: .12, hair: 1, see: 1.05});
G('hardhat', 'Hard hat', 'head', 2, 1, .5, 35, 0, 'Rated for falling bolts.', ['hardhat'], {D: ['#f6c02c']}, {arm: .14, hair: 1, see: 1.05});
G('football', 'Football helmet', 'head', 2, 2, 1.8, 90, 1, 'Dunmore Badgers, third string.', ['football'], {D: ['#2f5f9a']}, {arm: .22, hair: 0});
G('moto', 'Motorcycle helmet', 'head', 2, 2, 1.4, 150, 1, 'Full face, dark visor.', ['moto'], {D: ['#d2322b']}, {arm: .28, hair: 0, full: 1});
G('combathelm', 'Combat helmet', 'head', 2, 2, 1.5, 380, 2, 'Stops pistol rounds, usually.', ['combathelm'], {D: ['#6d7550', 'camo']}, {arm: .42, hair: 1});
G('riothelm', 'Riot helmet', 'head', 2, 2, 1.9, 320, 2, 'With a visor you can flip.', ['riothelm'], {D: ['#2b2f3a']}, {arm: .36, hair: 0});
G('nvg', 'Night vision helmet', 'head', 2, 2, 1.9, 1100, 3, 'Goggles on a hinge. Press N to bring them down and see in the dark.', ['nvg'], {D: ['#6a6250']}, {arm: .45, hair: 1, nv: 1});
// masks and glasses
G('bandana', 'Bandana', 'face', 1, 1, .05, 10, 0, 'Dust, smell, anonymity.', ['bandana'], {E: ['#b03a30', 'floral']}, {arm: .01});
G('bandana2', 'Black bandana', 'face', 1, 1, .05, 10, 0, 'The unofficial scav uniform.', ['bandana'], {E: ['#2f343c']}, {arm: .01, see: .98});
G('surgical', 'Surgical mask', 'face', 1, 1, .02, 6, 0, 'Only the one left in the box.', ['surgical'], {E: ['#a9cfe0']}, {});
G('shades', 'Aviator shades', 'face', 1, 1, .05, 45, 1, 'Gold frames.', ['shades'], {}, {});
G('goggles', 'Ski goggles', 'face', 1, 1, .2, 55, 1, 'Orange lens. Makes dusk look friendly.', ['goggles'], {E: ['#e6e2d6']}, {arm: .04});
G('balaclava', 'Balaclava', 'face', 1, 1, .1, 24, 0, 'Harder to spot at a distance.', ['balaclava'], {E: ['#33363c']}, {arm: .02, see: .93, hood: 1});
G('respirator', 'Half respirator', 'face', 1, 1, .3, 60, 1, 'Pink cartridges mean organic vapour.', ['respirator'], {}, {arm: .03});
G('gasmask', 'Gas mask', 'face', 2, 1, .7, 140, 1, 'Old stock, fresh filter.', ['gasmask'], {}, {arm: .08});
G('hockey', 'Goalie mask', 'face', 1, 1, .5, 85, 1, 'Built for pucks.', ['hockey'], {E: ['#ece6d6']}, {arm: .14});
G('skull', 'Bone mask', 'face', 1, 1, .4, 120, 2, 'Resin, hand painted. Bad for making friends.', ['skull'], {E: ['#e8e0cc']}, {arm: .1});
G('weldmask', 'Welding mask', 'face', 2, 2, 1.1, 110, 1, 'Quarter inch of steel in front of your nose.', ['weldmask'], {}, {arm: .24});
// tops
G('tank', 'Undershirt', 'top', 1, 1, .1, 6, 0, 'Better than nothing.', ['tank'], {A: ['#e6e2d6']}, {});
G('tee', 'Grey t-shirt', 'top', 1, 1, .2, 8, 0, 'You have had it for years.', ['tee'], {A: ['#8a8588']}, {});
G('tee2', 'Striped t-shirt', 'top', 1, 1, .2, 10, 0, 'Nautical.', ['tee'], {A: ['#4a7a8a', 'stripe']}, {});
G('polo', 'Work polo', 'top', 1, 1, .2, 12, 0, 'Somebody else\'s name is on it.', ['polo'], {A: ['#7a3f4a']}, {g: [1, 1]});
G('longsleeve', 'Thermal shirt', 'top', 1, 1, .3, 16, 0, 'Waffle knit.', ['longsleeve'], {A: ['#6a7a5a']}, {arm: .02});
G('campshirt', 'Hawaiian shirt', 'top', 2, 2, .2, 30, 1, 'Visible from space.', ['campshirt'], {A: ['#2f8f8a', 'floral']}, {g: [1, 1], see: 1.12, z: .01, bulk: .01});
G('flannel', 'Red flannel', 'top', 2, 2, .4, 26, 0, 'Two chest pockets.', ['under', 'flannel'], {A: ['#a8443a', 'plaid']}, {g: [2, 1], arm: .03, z: .01, bulk: .01});
G('flannel2', 'Mustard flannel', 'top', 2, 2, .4, 26, 0, 'Two chest pockets.', ['under', 'flannel'], {A: ['#b8863e', 'plaid']}, {g: [2, 1], arm: .03, z: .01, bulk: .01});
G('hoodie', 'Hoodie', 'top', 2, 2, .7, 32, 0, 'Big front pouch.', ['hoodie'], {A: ['#5d6b52']}, {g: [3, 1], arm: .04, z: .016, bulk: .013});
G('hoodie2', 'Black hoodie', 'top', 2, 2, .7, 34, 0, 'Big front pouch, small profile.', ['hoodie'], {A: ['#34343b']}, {g: [3, 1], arm: .04, see: .94, z: .016, bulk: .013});
G('hivis', 'Hi-vis vest', 'top', 2, 2, .3, 18, 0, 'Do not wear this if you are hiding.', ['hivis'], {A: ['#f0742a']}, {g: [2, 1], see: 1.35, z: .022, bulk: .012});
G('denimjacket', 'Denim jacket', 'top', 2, 2, 1.1, 60, 0, 'Brass buttons, four pockets.', ['under', 'denimj'], {A: ['#4f7396', 'denim']}, {g: [4, 1], arm: .07, z: .018, bulk: .014});
G('jacket', 'Leather jacket', 'top', 2, 2, 2, 110, 1, 'Takes a knife better than you do.', ['under', 'jacket'], {A: ['#7d4e30', 'leather']}, {g: [4, 1], arm: .12, z: .018, bulk: .014});
G('puffer', 'Puffer jacket', 'top', 2, 2, .9, 85, 1, 'Mostly air.', ['puffer'], {A: ['#c8582e']}, {g: [4, 1], arm: .08, see: 1.08, z: .05, bulk: .036});
G('coat', 'Duster coat', 'top', 2, 3, 1.8, 130, 1, 'Deep pockets, long shadow.', ['under', 'coat'], {A: ['#8a7452']}, {g: [5, 1], arm: .1, mv: .98, z: .024, bulk: .019});
G('raincoat', 'Yellow raincoat', 'top', 2, 3, .9, 48, 0, 'Keeps the weather and everyone\'s attention.', ['under', 'coat'], {A: ['#e8b92e', 'gloss']}, {g: [5, 1], arm: .03, see: 1.2, z: .024, bulk: .019});
G('combatshirt', 'Combat shirt', 'top', 2, 2, .6, 95, 1, 'Elbow pads sewn in.', ['combatshirt'], {A: ['#3b3e47']}, {g: [2, 1], arm: .08, see: .95, z: .006, bulk: .006});
G('combatshirt2', 'Field shirt, camo', 'top', 2, 2, .6, 120, 2, 'Elbow pads sewn in.', ['combatshirt'], {A: ['#6d7550', 'camo']}, {g: [2, 1], arm: .08, see: .86, z: .006, bulk: .006});
// trousers
G('jeans', 'Blue jeans', 'pants', 1, 2, .7, 16, 0, 'Four pockets and a tiny useless one.', ['legs'], {B: ['#4f7396', 'denim']}, {g: [4, 1], arm: .03});
G('jeans2', 'Black jeans', 'pants', 1, 2, .7, 18, 0, 'Four pockets.', ['legs'], {B: ['#3a3d46', 'denim']}, {g: [4, 1], arm: .03});
G('shorts', 'Cargo shorts', 'pants', 1, 2, .4, 14, 0, 'All pockets, no knees.', ['shorts'], {B: ['#8a7a5a']}, {g: [5, 1], mv: 1.02});
G('track', 'Track pants', 'pants', 1, 2, .4, 22, 0, 'Fast, thin.', ['track'], {B: ['#26304a']}, {g: [2, 1], mv: 1.05});
G('cargo', 'Torn cargo pants', 'pants', 1, 2, .8, 26, 0, 'More holes than pockets.', ['legsTorn'], {B: ['#6a6048']}, {g: [6, 1], arm: .03});
G('fatigues', 'Camo fatigues', 'pants', 1, 2, .8, 60, 1, 'Woodland pattern.', ['legsTorn'], {B: ['#77805a', 'camo']}, {g: [6, 1], arm: .04, see: .92});
G('overalls', 'Overalls', 'pants', 1, 2, 1, 38, 0, 'A bib pocket for the good pencil.', ['overalls'], {B: ['#4f7396', 'denim']}, {g: [6, 1], arm: .05});
G('leathers', 'Leather pants', 'pants', 1, 2, 1.4, 90, 1, 'They creak.', ['legs'], {B: ['#3a302c', 'leather']}, {g: [3, 1], arm: .1});
G('tacpants', 'Tactical pants', 'pants', 1, 2, 1.3, 160, 2, 'Knee pads, holster, thigh rig.', ['tacpants'], {B: ['#3f424a']}, {g: [7, 1], arm: .12, see: .95});
G('greaves', 'Scrap greaves', 'pants', 1, 2, 4.2, 120, 1, 'Shin plates cut from a filing cabinet.', ['greaves'], {B: ['#5a4a3a']}, {g: [4, 1], arm: .22, mv: .95});
G('snowpants', 'Snow pants', 'pants', 1, 2, 1.1, 48, 0, 'Swish, swish, swish.', ['snowpants'], {B: ['#33506a']}, {g: [4, 1], arm: .07, mv: .97, see: 1.05});
// gloves: faster hands
G('workgloves', 'Work gloves', 'hands', 1, 1, .2, 14, 0, 'Searches go 10% faster.', ['gloves'], {H: ['#8a6a3a', 'leather']}, {arm: .01, hand: 1.1});
G('fingerless', 'Fingerless gloves', 'hands', 1, 1, .1, 22, 0, 'Reloads go 10% faster.', ['fingerless'], {H: ['#4a3626', 'leather']}, {rel: 1.1});
G('tacgloves', 'Tactical gloves', 'hands', 1, 1, .2, 85, 1, 'Reloads and searches go 15% faster.', ['tacgloves'], {H: ['#2f3138']}, {arm: .02, hand: 1.15, rel: 1.15});
// body armor, weakest first
G('padvest', 'Quilted vest', 'vest', 2, 2, .8, 45, 0, 'Level 1. Takes the edge off.', ['padvest'], {F: ['#a8442e']}, {arm: .1, g: [3, 1], z: .034});
G('books', 'Phone book vest', 'vest', 2, 3, 5, 20, 0, 'Level 1. Two county directories and a roll of tape.', ['books'], {}, {arm: .14, mv: .97, z: .034});
G('chestrig', 'Chest rig', 'vest', 2, 2, 1.2, 140, 1, 'Level 1. It is here for the pouches.', ['chestrig'], {F: ['#9d895a']}, {arm: .06, g: [6, 2], z: .022});
G('pads', 'Football pads', 'vest', 3, 2, 2.4, 80, 1, 'Level 2. Good shoulders, thin belly.', ['pads'], {F: ['#e8e2d2']}, {arm: .18, z: .036});
G('tirevest', 'Tire tread vest', 'vest', 2, 3, 6.5, 60, 0, 'Level 2. All weather.', ['tirevest'], {}, {arm: .22, mv: .95, z: .04});
G('scraparmor', 'Scrap plate harness', 'vest', 2, 3, 7, 95, 1, 'Level 2. Road signs and a tire on one shoulder.', ['scraparmor'], {}, {arm: .26, mv: .95, z: .03});
G('police', 'Kevlar vest', 'vest', 2, 2, 2.8, 380, 2, 'Level 3. Thin enough to forget about.', ['police'], {F: ['#2b3040']}, {arm: .32, g: [2, 1], z: .028});
G('riot', 'Riot armor', 'vest', 3, 3, 5, 420, 2, 'Level 3. Hard cells over the ribs and shoulders.', ['riot'], {F: ['#5b6270']}, {arm: .36, mv: .97, z: .036});
G('harness', 'Forged cuirass', 'vest', 3, 3, 11, 520, 2, 'Level 4. The blacksmith on Route 9 was very good.', ['harness'], {}, {arm: .44, mv: .9, z: .04});
G('plates', 'Plate carrier', 'vest', 3, 3, 8, 950, 3, 'Level 4. Ceramic plates and three mag pouches.', ['plates'], {F: ['#8a9455']}, {arm: .48, g: [6, 2], mv: .94, z: .034});
G('assault', 'Assault armor', 'vest', 3, 4, 12, 1900, 3, 'Level 5. Plates, collar, shoulders and groin.', ['assault'], {F: ['#8a8056', 'digital']}, {arm: .58, g: [7, 2], mv: .9, z: .046});
G('eod', 'Bomb suit', 'vest', 4, 4, 26, 3200, 4, 'Level 6. You will walk. You will not run.', ['eod'], {F: ['#5d6640']}, {arm: .72, g: [4, 1], mv: .74, slow: 1, z: .088});
// packs, smallest first
G('sack', 'Burlap sack', 'bag', 2, 2, .4, 12, 0, 'Holds 4 x 3.', ['sack'], {G: ['#b59a6a']}, {g: [4, 3]});
G('sling', 'Courier sling', 'bag', 2, 2, .6, 38, 0, 'Holds 5 x 3. One strap, quick to open.', ['sling'], {G: ['#7a5a3a', 'leather']}, {g: [5, 3]});
G('bag1', 'School bag', 'bag', 2, 2, .6, 50, 0, 'Holds 5 x 4.', ['bag1'], {G: ['#3a7fb0']}, {g: [5, 4]});
G('roll', 'Roll-top pack', 'bag', 2, 3, .9, 110, 1, 'Holds 5 x 5. Waterproof.', ['roll'], {G: ['#e0a52e']}, {g: [5, 5], see: 1.06});
G('medic', 'Medic pack', 'bag', 2, 3, 1.2, 180, 1, 'Holds 5 x 5. Healing items work 25% faster.', ['medic'], {G: ['#c2362e']}, {g: [5, 5], med: 1.25, see: 1.05});
G('duffel', 'Duffel bag', 'bag', 3, 2, 1, 90, 0, 'Holds 7 x 4. Wide things fit.', ['duffel'], {G: ['#4f5a3a']}, {g: [7, 4]});
G('assaultpack', 'Assault pack', 'bag', 2, 3, 1.1, 240, 2, 'Holds 6 x 5. Sits tight, stays quiet.', ['assaultpack'], {G: ['#a08a5a', 'digital']}, {g: [6, 5], see: .95});
G('bag2', 'Hiking pack', 'bag', 3, 3, 1.4, 260, 1, 'Holds 6 x 6.', ['bag2'], {G: ['#e8783f']}, {g: [6, 6]});
G('crate', 'Crate rig', 'bag', 3, 3, 4.5, 130, 1, 'Holds 7 x 6. A fruit crate on a welded frame.', ['crate'], {G: ['#a8743e']}, {g: [7, 6], mv: .95});
G('alice', 'Army rucksack', 'bag', 3, 3, 2.6, 480, 2, 'Holds 7 x 7. External frame, canteen, shovel.', ['alice'], {G: ['#66704a']}, {g: [7, 7]});
G('bag3', 'Expedition pack', 'bag', 3, 4, 2.4, 850, 3, 'Holds 8 x 8.', ['bag3'], {G: ['#8a9455']}, {g: [8, 8]});
G('nomad', 'Nomad hauler', 'bag', 4, 4, 4.8, 1700, 4, 'Holds 9 x 9. A whole life on two straps.', ['nomad'], {G: ['#6a5a4a']}, {g: [9, 9], mv: .95});
// empty and folded up: every rig and every pack is two wide and one high, shirts and pants that need more than one cell take up one
for (const id in ITEMS) { const d = ITEMS[id]; if (d.slot === 'bag' || d.slot === 'vest') d.fold = [2, 1]; else if ((d.slot === 'top' || d.slot === 'pants') && d.w * d.h > 1) d.fold = [1, 1]; }
export const WEARSLOTS = {head: 'Hat', face: 'Mask', top: 'Top', vest: 'Armor', pants: 'Pants', hands: 'Gloves', bag: 'Pack'};
export const CATS = {weapon: 'Weapon', ammo: 'Ammo', thrown: 'Thrown', med: 'Medical', food: 'Food', cloth: 'Clothing', armor: 'Body armor', pack: 'Pack', mod: 'Attachment', part: 'Machine part', tool: 'Tool', mat: 'Material', cash: 'Money', val: 'Valuable', sch: 'Schematic'};
// What the parts dealer pays, as a share of value
export const SELL = {val: 1, cash: 1, sch: .6, weapon: .5, cloth: .5, armor: .5, pack: .5, ammo: .5, thrown: .5, med: .5, food: .6, tool: .5, mat: .5};

// dmg per pellet, head multiplier, rate seconds between shots, spread radians, noise metres
export const GUNS = {
  // kind: how it is held and loaded. mag: a magazine or drum, tube: shell by shell, cyl: a revolver, brk: breaks open
  pistol:   {ammo: 'a9', mag: 15, dmg: 36, head: 3, rate: .16, reload: 1.3, spread: .012, kick: .018, eff: 70, range: 110, noise: 38, snd: 'pistol'},
  p45:      {ammo: 'a45', mag: 8, dmg: 56, head: 2.8, rate: .2, reload: 1.4, spread: .013, kick: .028, eff: 65, range: 100, noise: 42, snd: 'p45'},
  revolver: {ammo: 'a556', mag: 6, dmg: 95, head: 2.5, rate: .42, reload: 2.4, spread: .009, kick: .05, eff: 90, range: 150, noise: 55, pierce: 2, snd: 'magnum', load: 'cyl'},
  ptac:     {ammo: 'a9', mag: 17, dmg: 38, head: 3, rate: .135, reload: 1.2, spread: .009, kick: .015, eff: 80, range: 120, noise: 38, dot: 1, snd: 'pistol'},
  pauto:    {ammo: 'a9', mag: 30, dmg: 29, head: 2.5, rate: .055, reload: 1.6, spread: .034, kick: .016, eff: 50, range: 80, noise: 42, auto: 1, snd: 'smg'},
  mac:      {ammo: 'a9', mag: 32, dmg: 23, head: 2.4, rate: .052, reload: 1.8, spread: .045, kick: .014, eff: 42, range: 75, noise: 44, auto: 1, snd: 'mac'},
  smg:      {ammo: 'a9', mag: 30, dmg: 28, head: 2.6, rate: .075, reload: 1.8, spread: .024, kick: .0095, eff: 68, range: 130, noise: 42, auto: 1, snd: 'smg'},
  tommy:    {ammo: 'a45', mag: 50, dmg: 33, head: 2.4, rate: .088, reload: 2.9, spread: .032, kick: .012, eff: 62, range: 115, noise: 48, auto: 1, snd: 'tommy'},
  pdw:      {ammo: 'a9', mag: 50, dmg: 30, head: 2.6, rate: .066, reload: 2.4, spread: .019, kick: .007, eff: 80, range: 170, noise: 42, auto: 1, pierce: 2, snd: 'pdw'},
  vector:   {ammo: 'a45', mag: 30, dmg: 34, head: 2.6, rate: .05, reload: 1.7, spread: .018, kick: .006, eff: 72, range: 125, noise: 46, auto: 1, snd: 'vector'},
  sawn:     {ammo: 'a12', mag: 2, dmg: 27, pellets: 10, head: 1.5, rate: .24, reload: 1.9, spread: .12, kick: .09, range: 22, noise: 64, push: 7, snd: 'sawn', load: 'brk'},
  shotgun:  {ammo: 'a12', mag: 6, dmg: 24, pellets: 9, head: 1.6, rate: .75, reload: 2.6, spread: .07, kick: .06, range: 40, noise: 60, push: 5, snd: 'shotgun', load: 'tube', pump: 1},
  trench:   {ammo: 'a12', mag: 7, dmg: 25, pellets: 9, head: 1.6, rate: .66, reload: 2.7, spread: .062, kick: .056, range: 42, noise: 62, push: 5, snd: 'shotgun', load: 'tube', pump: 1},
  combat:   {ammo: 'a12', mag: 8, dmg: 23, pellets: 9, head: 1.6, rate: .29, reload: 2.9, spread: .066, kick: .05, range: 42, noise: 62, push: 4, snd: 'combat', load: 'tube'},
  autosg:   {ammo: 'a12', mag: 20, dmg: 19, pellets: 8, head: 1.5, rate: .17, reload: 3, spread: .075, kick: .034, range: 36, noise: 66, push: 4, auto: 1, snd: 'combat'},
  lever:    {ammo: 'a556', mag: 8, dmg: 98, head: 2.8, rate: .62, reload: 2.8, spread: .008, kick: .046, eff: 150, range: 300, noise: 64, pierce: 2, snd: 'lever', load: 'tube', bolt: 1},
  rifle:    {ammo: 'a556', mag: 5, dmg: 130, head: 3, rate: 1.05, reload: 2.4, spread: .003, kick: .055, eff: 350, range: 700, noise: 70, pierce: 3, zoom: 1.5, scope: [4, 10], snd: 'rifle', load: 'tube', bolt: 1},
  dmr:      {ammo: 'a556', mag: 12, dmg: 86, head: 2.9, rate: .25, reload: 2.5, spread: .005, kick: .032, eff: 320, range: 600, noise: 68, pierce: 2, zoom: 1.5, scope: [3, 8], snd: 'dmr'},
  arctic:   {ammo: 'a556', mag: 5, dmg: 175, head: 3, rate: 1.2, reload: 2.8, spread: .0022, kick: .06, eff: 450, range: 850, noise: 74, pierce: 3, zoom: 1.5, scope: [5, 14], bip: 1, snd: 'arctic', bolt: 1},
  recon:    {ammo: 'a556', mag: 5, dmg: 152, head: 3, rate: 1.1, reload: 2.6, spread: .0024, kick: .044, eff: 400, range: 700, noise: 20, pierce: 2, zoom: 1.5, scope: [4, 12], hush: 1, snd: 'hushr', bolt: 1},
  fifty:    {ammo: 'a50', mag: 10, dmg: 330, head: 3, rate: .75, reload: 3.6, spread: .0022, kick: .095, eff: 600, range: 1000, noise: 100, pierce: 6, zoom: 1.5, scope: [6, 16], bip: 1, push: 6, snd: 'fifty'},
  ak:       {ammo: 'a556', mag: 30, dmg: 50, head: 2.5, rate: .104, reload: 2.3, spread: .02, kick: .019, eff: 140, range: 350, noise: 64, auto: 1, pierce: 2, snd: 'ak'},
  cqb:      {ammo: 'a556', mag: 30, dmg: 40, head: 2.5, rate: .078, reload: 1.9, spread: .021, kick: .014, eff: 100, range: 250, noise: 62, auto: 1, pierce: 2, snd: 'cqb'},
  carbine:  {ammo: 'a556', mag: 30, dmg: 44, head: 2.6, rate: .1, reload: 2.1, spread: .016, kick: .014, eff: 170, range: 420, noise: 60, auto: 1, pierce: 2, snd: 'carbine'},
  arc:      {ammo: 'a556', mag: 30, dmg: 45, head: 2.6, rate: .094, reload: 2.1, spread: .013, kick: .013, eff: 190, range: 450, noise: 60, auto: 1, pierce: 2, snd: 'carbine'},
  bull:     {ammo: 'a556', mag: 25, dmg: 43, head: 2.6, rate: .063, reload: 2.4, spread: .017, kick: .015, eff: 165, range: 420, noise: 62, auto: 1, pierce: 2, snd: 'cqb'},
  aug:      {ammo: 'a556', mag: 30, dmg: 46, head: 2.7, rate: .09, reload: 2.4, spread: .01, kick: .011, eff: 200, range: 450, noise: 60, auto: 1, pierce: 2, zoom: 1.5, scope: [1.5, 3], snd: 'carbine'},
  battle:   {ammo: 'a556', mag: 20, dmg: 74, head: 2.7, rate: .112, reload: 2.5, spread: .011, kick: .026, eff: 260, range: 550, noise: 68, auto: 1, pierce: 3, snd: 'battle'},
  proto:    {ammo: 'a556', mag: 40, dmg: 58, head: 2.8, rate: .084, reload: 1.9, spread: .008, kick: .009, eff: 220, range: 480, noise: 50, auto: 1, pierce: 3, snd: 'proto'}
};
// a bullet has all its force up to eff meters, and half of it where it is spent
export const force = (g, t) => !g.eff || t <= g.eff ? 1 : Math.max(.5, 1 - .5 * (t - g.eff) / (g.range - g.eff));
// how far away people are still drawn, and still do something, when you look through a glass. z: what the glass does, times .7
export const reach = z => z > 1 ? Math.min(720, Math.max(300, 230 + z * 58)) : 0;
// ---------- attachments ----------
// slot: where it goes, one in each. fits: which guns take it. fx: what it multiplies. hip: spread when fired without aiming. ads: how fast the gun comes up
const AR = ['ak', 'cqb', 'carbine', 'arc', 'bull', 'battle', 'proto'], P9 = ['pistol', 'p45', 'ptac', 'pauto'], SUB = ['mac', 'smg', 'vector'], SHOT = ['shotgun', 'trench', 'combat', 'autosg'];
export const SLOTN = {opt: 'Sight', muz: 'Muzzle', mag: 'Magazine', und: 'Under the barrel', stk: 'Stock and grip'};
export const ATTS = {
  dot:     {slot: 'opt', fits: ['pistol', 'p45', 'revolver', 'pauto', ...SUB, 'tommy', 'shotgun', 'trench', 'combat'], fx: {spread: .78, ads: 1.15}, dot: 1, d: 'A red dot on a small window. Faster and tighter aim.'},
  holo:    {slot: 'opt', fits: [...AR, ...SUB, 'tommy', ...SHOT], fx: {spread: .72, ads: 1.1}, dot: 1, d: 'A ring and a dot that float in the glass. A clear step up from a bare sight.'},
  prism:   {slot: 'opt', fits: [...AR, 'dmr', 'recon', 'lever', 'rifle', 'arctic'], fx: {spread: .72}, scope: [2, 2], d: 'Fixed 2 power glass. Sees further without losing what is beside you.'},
  scope8:  {slot: 'opt', fits: ['ak', 'carbine', 'arc', 'bull', 'battle', 'proto', 'dmr', 'recon', 'lever', 'rifle', 'arctic', 'fifty'], fx: {spread: .7, ads: .85}, scope: [3, 8], d: '3 to 8 power. Turns a rifle into a problem for somebody far away.'},
  thermal: {slot: 'opt', fits: ['ak', 'carbine', 'arc', 'bull', 'battle', 'proto', 'dmr', 'recon', 'rifle', 'arctic', 'fifty'], fx: {spread: .72, ads: .85}, scope: [2.5, 6], heat: 1, d: '2.5 to 6 power, and bodies glow white. Night and fog stop mattering.'},
  sup:     {slot: 'muz', fits: ['pistol', 'p45', 'ptac', 'pauto', 'mac', 'smg', 'vector', 'pdw'], fx: {noise: .32, kick: .95}, hush: 1, d: 'Nobody in there hears your shots. They only notice if they see somebody fall.'},
  supr:    {slot: 'muz', fits: [...AR, 'aug', 'rifle', 'dmr', 'arctic'], fx: {noise: .34, kick: .93}, hush: 2, d: 'A wrapped can for rifles. Nobody in there hears your shots. They only notice if they see somebody fall.'},
  supb:    {slot: 'muz', fits: [...P9, ...SUB, 'tommy', 'pdw', ...AR, 'aug', 'rifle', 'dmr', 'arctic', 'lever'], fx: {noise: .34, spread: 1.15}, hush: 3, once: 1, d: 'A water bottle and a lot of tape. Good for one magazine, then it is shot through.'},
  choke:   {slot: 'muz', fits: SHOT, fx: {spread: .64, range: 1.3}, d: 'Keeps the pellets together for longer. The teeth are for doors.'},
  comp:    {slot: 'muz', fits: [...AR, 'aug', ...P9, 'mac', 'smg', 'vector', 'pdw'], fx: {kick: .72, noise: 1.08}, d: 'Vents push the muzzle down. About a quarter less kick.'},
  brake50: {slot: 'muz', fits: ['battle', 'rifle', 'dmr', 'arctic', 'fifty'], fx: {kick: .5, noise: 1.2}, d: 'Halves the kick of anything big. Everybody will know where you are.'},
  xmag:    {slot: 'mag', fits: ['pistol', 'p45', 'ptac', 'mac', 'smg', 'vector'], fx: {mag: 1.5, reload: 1.05}, d: 'Half again as many rounds.'},
  magar:   {slot: 'mag', fits: [...AR, 'aug'], fx: {reload: .72}, d: 'A loop on the bottom to grab. Reloads over a quarter faster.'},
  saddle:  {slot: 'mag', fits: ['shotgun', 'combat'], fx: {reload: .7}, d: 'Six shells on the side of the gun, right where your hand is.'},
  drum:    {slot: 'mag', fits: ['ak', 'cqb', 'carbine', 'arc', 'proto', 'smg', 'vector', 'autosg'], fx: {mag: 2, reload: 1.35, ads: .85}, d: 'Twice the rounds. Slow to change and heavy to swing.'},
  magsn:   {slot: 'mag', fits: ['rifle', 'dmr', 'arctic', 'recon'], fx: {mag: 2, reload: .9}, d: 'Twice the rounds in a box that seats the same way every time.'},
  grip:    {slot: 'und', fits: [...AR, ...SUB, ...SHOT], fx: {kick: .68}, d: 'A third less kick.'},
  agrip:   {slot: 'und', fits: [...AR, 'smg', 'vector', 'dmr'], fx: {kick: .82, spread: .9, ads: 1.2}, d: 'Less kick, and the gun comes up faster.'},
  laser:   {slot: 'und', fits: [...AR, ...SUB, 'pistol', 'ptac', 'pauto'], fx: {hip: .5}, laser: 1, d: 'A red beam to where the shot will land, instead of a crosshair. Firing from the hip gets twice as tight.'},
  light:   {slot: 'und', fits: [...AR, 'smg', 'vector', 'pistol', 'ptac', 'pauto', ...SHOT], fx: {}, lamp: 1, d: 'Your flashlight (L) reaches much further with this gun in your hands.'},
  bipod:   {slot: 'und', fits: ['ak', 'carbine', 'arc', 'battle', 'proto', 'rifle', 'dmr', 'recon'], fx: {ads: .95}, bip: 1, d: 'Lie down or crouch still and the gun hardly moves.'},
  swire:   {slot: 'stk', fits: [...SUB, 'tommy', ...SHOT], fx: {ads: 1.25, kick: .95}, d: 'Almost weighs nothing. The gun comes up a quarter faster.'},
  stac:    {slot: 'stk', fits: ['ak', 'cqb', 'carbine', 'arc', 'battle', 'proto', ...SHOT], fx: {kick: .82, spread: .94}, d: 'Fits your shoulder. Steadier, with less kick.'},
  brace:   {slot: 'stk', fits: [...P9, ...SUB], fx: {kick: .72, spread: .88}, d: 'Straps to your arm. Makes a pistol behave like something bigger.'},
  ssnip:   {slot: 'stk', fits: ['dmr', 'recon', 'battle'], fx: {kick: .76, spread: .85}, still: .55, d: 'Every part of it adjusts. The scope sways about half as much.'},
  gripkit: {slot: 'stk', fits: null, fx: {kick: .9, reload: .93}, d: 'A rubber grip and butt pad. A little less kick on any gun.'}
};
ATTS.gripkit.fits = Object.keys(GUNS); for (const id in ATTS) ITEMS[id].d = ATTS[id].d;
// kinds of guns, for a word about what an attachment fits
export const KINDS = {'assault rifles': [...AR, 'aug'], 'rifles': ['lever', 'rifle', 'dmr', 'arctic', 'recon', 'fifty'], 'shotguns': ['sawn', ...SHOT], 'submachine guns': ['mac', 'smg', 'tommy', 'pdw', 'vector'], 'pistols': ['revolver', ...P9]};
export const fitText = m => { const f = ATTS[m].fits; if (f.length === Object.keys(GUNS).length) return 'every gun'; const o = []; for (const k in KINDS) { const n = KINDS[k].filter(g => f.includes(g)); if (!n.length) continue; if (n.length >= KINDS[k].length - 1 && n.length > 2) o.push(n.length === KINDS[k].length ? k : 'most ' + k); else if (n.length > 3) o.push('most ' + k); else o.push(...n.map(g => 'the ' + ITEMS[g].n.charAt(0).toLowerCase() + ITEMS[g].n.slice(1))); } return o.join(', '); };
// what fits where. Special rounds load before the plain ones they stand in for
export const MODFIT = Object.fromEntries(Object.keys(ATTS).map(k => [k, ATTS[k].fits]));
export const SPECIAL = {a9: 'hp9', a12: 'slug12', a556: 'ap556'};
export const MELEE = {
  fists:   {dmg: 18, rate: .5, reach: 1.9, push: 3},
  crowbar: {dmg: 55, rate: .62, reach: 2.3, push: 5},
  bat:     {dmg: 62, rate: .5, reach: 2.4, push: 6},
  fireaxe: {dmg: 125, rate: .95, reach: 2.5, push: 7},
  prybar:  {dmg: 48, rate: .56, reach: 2.2, push: 4},
  machete: {dmg: 70, rate: .46, reach: 2.2, push: 3},
  wrench:  {dmg: 60, rate: .6, reach: 2.1, push: 5}
};

// ---------- loot ----------
// Each row: [item, weight, min, max]. A container rolls this table several times.
const T = {
  parts:    [['scrap', 20, 2, 5], ['bolts', 16, 4, 10], ['tape', 9, 1, 2], ['oil', 9, 1, 1], ['hose', 9, 1, 2], ['spring', 9, 1, 2], ['pipe', 8, 1, 2], ['engpart', 5, 1, 1], ['battery', 5, 1, 1], ['motor', 4, 1, 1], ['wire', 6, 1, 3]],
  tools:    [['bolts', 16, 3, 8], ['tape', 14, 1, 2], ['wire', 12, 2, 4], ['spring', 9, 1, 2], ['crowbar', 5, 1, 1], ['lockpick', 7, 1, 2], ['repair', 5, 1, 1], ['welder', 3, 1, 1], ['hardhat', 4, 1, 1], ['wrench', 4, 1, 1], ['workgloves', 5, 1, 1], ['weldmask', 2, 1, 1], ['respirator', 3, 1, 1], ['motor', 5, 1, 1], ['scrap', 10, 2, 4], ['hotwire', .9, 1, 1]],
  bulk:     [['plate', 16, 1, 1], ['engpart', 9, 1, 1], ['battery', 9, 1, 1], ['pipe', 13, 1, 2], ['repair', 6, 1, 1], ['welder', 4, 1, 1], ['jerry', 5, 1, 1], ['scrap', 14, 4, 8], ['propane', 4, 1, 1]],
  ammo:     [['a9', 24, 15, 40], ['a45', 11, 10, 28], ['a12', 16, 6, 14], ['a556', 15, 10, 26], ['powder', 13, 1, 4], ['pipebomb', 3, 1, 1]],
  guns:     [['sawn', 11, 1, 1], ['shotgun', 13, 1, 1], ['trench', 2.6, 1, 1], ['lever', 12, 1, 1], ['rifle', 12, 1, 1], ['pistol', 12, 1, 1], ['p45', 8, 1, 1], ['revolver', 5.5, 1, 1], ['mac', 5, 1, 1], ['tommy', 1.6, 1, 1], ['dot', 1.4, 1, 1], ['grip', 1.1, 1, 1], ['gripkit', 1.8, 1, 1], ['choke', 1.6, 1, 1], ['saddle', 1.2, 1, 1], ['light', 1.5, 1, 1], ['xmag', 1, 1, 1], ['swire', 1, 1, 1], ['holo', .5, 1, 1], ['a12', 10, 6, 12], ['a556', 8, 8, 16], ['a9', 8, 10, 25], ['a45', 6, 8, 20]],
  hunting:  [['optic', 5, 1, 1], ['machete', 8, 1, 1], ['chestrig', 4, 1, 1], ['boonie', 6, 1, 1], ['cargo', 4, 1, 1], ['flannel', 4, 1, 1], ['workgloves', 4, 1, 1], ['bag1', 3, 1, 1], ['roll', 2, 1, 1], ['rifle', 1.3, 1, 1], ['lever', 1.3, 1, 1], ['shotgun', 1.2, 1, 1], ['scope8', .35, 1, 1], ['prism', .5, 1, 1], ['choke', 1.2, 1, 1], ['light', 1.4, 1, 1], ['gripkit', 1.2, 1, 1], ['powder', 12, 1, 3], ['a12', 9, 5, 12], ['a556', 6, 6, 14], ['a9', 8, 10, 25], ['lockpick', 6, 1, 1]],
  grocery:  [['beans', 22, 1, 3], ['chips', 18, 1, 1], ['water', 20, 1, 3], ['coffee', 6, 1, 1], ['chem', 9, 1, 2], ['tape', 4, 1, 1], ['energy', 9, 1, 2], ['cloth', 5, 1, 3]],
  fridge:   [['water', 24, 1, 3], ['energy', 16, 1, 3], ['beans', 6, 1, 1], ['whiskey', 3, 1, 1]],
  pharmacy: [['bandage', 24, 1, 3], ['pills', 14, 1, 2], ['medkit', 8, 1, 1], ['chem', 10, 1, 2]],
  snacks:   [['chips', 16, 1, 1], ['energy', 14, 1, 2], ['water', 14, 1, 2], ['oil', 8, 1, 1], ['tape', 6, 1, 1], ['phone', 3, 1, 1], ['bandage', 6, 1, 1]],
  fuel:     [['jerry', 30, 1, 1], ['hose', 10, 1, 1], ['oil', 14, 1, 1], ['propane', 12, 1, 1], ['chem', 6, 1, 1]],
  register: [['cash', 60, 25, 140], ['jewel', 3, 1, 1], ['phone', 6, 1, 1], ['lockpick', 4, 1, 1], ['a9', 5, 6, 15]],
  gadgets:  [['wire', 16, 2, 5], ['circuit', 14, 1, 2], ['phone', 11, 1, 1], ['camera', 8, 1, 1], ['motor', 7, 1, 1], ['battery', 5, 1, 1], ['optic', 6, 1, 1], ['console', 6, 1, 1], ['laptop', 5, 1, 1], ['gpu', 1.6, 1, 1], ['hotwire', 1.6, 1, 1]],
  premium:  [['laptop', 12, 1, 1], ['gpu', 6, 1, 1], ['camera', 11, 1, 1], ['console', 10, 1, 1], ['circuit', 14, 2, 3], ['s_sentry', 4, 1, 1], ['s_arc', 4, 1, 1], ['optic', 9, 1, 2]],
  safe:     [['cash', 26, 150, 480], ['watch', 13, 1, 1], ['jewel', 15, 1, 2], ['goldbar', 2.2, 1, 1], ['revolver', 5, 1, 1], ['s_saw', 3, 1, 1], ['s_comp', 3, 1, 1], ['s_sentry', 2, 1, 1], ['a556', 5, 8, 18]],
  kitchen:  [['beans', 18, 1, 2], ['chips', 10, 1, 1], ['chem', 12, 1, 2], ['silver', 6, 1, 1], ['coffee', 6, 1, 1], ['whiskey', 4, 1, 1], ['water', 12, 1, 2], ['bottle', 5, 1, 2], ['cloth', 8, 1, 2]],
  bedroom:  [['cloth', 22, 2, 4], ['jewel', 4, 1, 1], ['watch', 2.5, 1, 1], ['cash', 11, 10, 60], ['tee', 4, 1, 1], ['jeans', 4, 1, 1], ['hoodie', 3, 1, 1], ['shades', 2, 1, 1], ['phone', 6, 1, 1], ['a9', 8, 6, 20], ['a45', 3, 6, 14], ['pistol', 1.5, 1, 1], ['p45', .7, 1, 1], ['camera', 2, 1, 1]],
  // where people put what they want close to them
  nightstand: [['watch', 12, 1, 1], ['jewel', 15, 1, 2], ['cash', 24, 30, 160], ['phone', 9, 1, 1], ['pills', 9, 1, 1], ['shades', 3, 1, 1], ['camera', 4, 1, 1], ['whiskey', 4, 1, 1], ['pistol', 3, 1, 1], ['revolver', 1.6, 1, 1], ['a9', 9, 8, 20], ['goldbar', .5, 1, 1], ['lockpick', 3, 1, 1]],
  blast:    [['powder', 20, 3, 8], ['pipebomb', 10, 1, 2], ['wire', 8, 2, 5], ['tape', 6, 1, 2], ['hardhat', 4, 1, 1], ['hivis', 3, 1, 1], ['propane', 4, 1, 1]],
  vestry:   [['silver', 16, 1, 2], ['cash', 14, 20, 120], ['whiskey', 10, 1, 2], ['cloth', 10, 2, 5], ['jewel', 5, 1, 1], ['goldbar', .8, 1, 1]],
  tackle:   [['hose', 9, 1, 2], ['oil', 8, 1, 1], ['jerry', 9, 1, 1], ['tape', 7, 1, 2], ['machete', 3, 1, 1], ['whiskey', 5, 1, 1], ['water', 7, 1, 2], ['raincoat', 3, 1, 1], ['spring', 5, 1, 2], ['motor', 4, 1, 1], ['a12', 5, 4, 10], ['lever', .8, 1, 1]],
  bath:     [['bandage', 22, 1, 2], ['pills', 13, 1, 1], ['chem', 10, 1, 1], ['cloth', 9, 1, 2], ['medkit', 3.5, 1, 1]],
  trunk:    [['tape', 10, 1, 1], ['jerry', 8, 1, 1], ['bandage', 7, 1, 1], ['scrap', 12, 1, 4], ['crowbar', 5, 1, 1], ['battery', 5, 1, 1], ['a9', 8, 6, 18], ['bat', 3, 1, 1], ['beans', 5, 1, 1], ['hose', 5, 1, 1], ['duffel', 2, 1, 1], ['hivis', 3, 1, 1], ['moto', 1.5, 1, 1], ['a12', 4, 3, 8]],
  scav:     [['cash', 20, 3, 35], ['bandage', 9, 1, 2], ['beans', 7, 1, 1], ['chips', 5, 1, 1], ['energy', 5, 1, 1], ['water', 5, 1, 1], ['phone', 3, 1, 1], ['lockpick', 3, 1, 1], ['pills', 4, 1, 1], ['molotov', 2, 1, 1], ['tape', 5, 1, 1], ['cloth', 5, 1, 2], ['scrap', 5, 1, 3], ['bolts', 4, 2, 6], ['whiskey', 2, 1, 1], ['watch', .7, 1, 1], ['jewel', .7, 1, 1]],
  // what people lug around: whatever they came across. Now and then it was worth it
  junk:     [['tape', 9, 1, 2], ['bottle', 6, 1, 2], ['cloth', 9, 1, 3], ['scrap', 9, 1, 4], ['bolts', 7, 2, 8], ['wire', 6, 1, 3], ['chem', 6, 1, 1], ['beans', 8, 1, 2], ['chips', 6, 1, 1], ['water', 8, 1, 2], ['energy', 5, 1, 1], ['coffee', 4, 1, 1], ['bandage', 7, 1, 2], ['a9', 6, 5, 18], ['a12', 4, 2, 7], ['a556', 3, 4, 12], ['a45', 3, 4, 12], ['gripkit', .5, 1, 1], ['light', .5, 1, 1], ['dot', .25, 1, 1], ['comp', .15, 1, 1], ['powder', 4, 1, 2], ['hose', 3, 1, 1], ['spring', 3, 1, 1], ['pills', 3, 1, 1], ['phone', 4, 1, 1], ['whiskey', 3, 1, 1], ['silver', 1.6, 1, 1], ['circuit', 2, 1, 1], ['camera', 1.2, 1, 1], ['watch', 1, 1, 1], ['jewel', 1, 1, 1], ['medkit', 1.2, 1, 1], ['optic', .6, 1, 1], ['laptop', .5, 1, 1], ['stim', .5, 1, 1], ['goldbar', .15, 1, 1], ['gpu', .2, 1, 1]],
  m_dog:    [['a50', 8, 4, 12], ['a556', 8, 15, 30], ['motor', 8, 1, 2], ['battery', 7, 1, 1], ['circuit', 8, 1, 2], ['wire', 8, 1, 3], ['bolts', 7, 2, 5], ['scrap', 7, 2, 4], ['optic', 3, 1, 1], ['laser', 4, 1, 1], ['gpu', .5, 1, 1], ['s_sentry', .5, 1, 1]],
  m_drone:  [['motor', 9, 1, 2], ['battery', 9, 1, 1], ['circuit', 8, 1, 2], ['camera', 8, 1, 1], ['wire', 7, 1, 3], ['optic', 4, 1, 1], ['laser', 2, 1, 1], ['gpu', .6, 1, 1]],
  m_suit:   [['a50', 8, 8, 20], ['a556', 8, 20, 40], ['engpart', 8, 1, 2], ['motor', 8, 1, 2], ['hose', 8, 1, 2], ['propane', 6, 1, 1], ['plate', 8, 1, 3], ['spring', 7, 1, 3], ['pipe', 7, 1, 3], ['oil', 6, 1, 1], ['circuit', 5, 1, 2], ['battery', 5, 1, 1], ['s_saw', .7, 1, 1], ['s_arc', .7, 1, 1], ['goldbar', .4, 1, 1]],
  boss:     [['medkit', 8, 1, 1], ['pipebomb', 10, 1, 2], ['cash', 20, 90, 260], ['s_comp', 3, 1, 1], ['s_saw', 2, 1, 1], ['goldbar', .8, 1, 1]],
  closet:   [['tee', 7, 1, 1], ['tee2', 6, 1, 1], ['polo', 5, 1, 1], ['longsleeve', 5, 1, 1], ['flannel', 6, 1, 1], ['flannel2', 5, 1, 1], ['hoodie', 5, 1, 1], ['hoodie2', 4, 1, 1], ['denimjacket', 4, 1, 1], ['jacket', 2.5, 1, 1], ['campshirt', 3, 1, 1], ['jeans', 7, 1, 1], ['jeans2', 5, 1, 1], ['shorts', 4, 1, 1], ['track', 4, 1, 1], ['cargo', 4, 1, 1], ['overalls', 3, 1, 1], ['leathers', 1.5, 1, 1], ['cap', 4, 1, 1], ['beanie', 4, 1, 1], ['cowboy', 1.5, 1, 1], ['bandana', 3, 1, 1], ['shades', 2.5, 1, 1], ['bag1', 3, 1, 1], ['raincoat', 2, 1, 1], ['football', 1, 1, 1], ['hockey', .8, 1, 1], ['pads', .8, 1, 1]],
  apparel:  [['puffer', 6, 1, 1], ['coat', 5, 1, 1], ['jacket', 5, 1, 1], ['denimjacket', 6, 1, 1], ['campshirt', 5, 1, 1], ['hoodie2', 5, 1, 1], ['flannel', 5, 1, 1], ['jeans2', 6, 1, 1], ['leathers', 4, 1, 1], ['snowpants', 4, 1, 1], ['track', 5, 1, 1], ['cowboy', 4, 1, 1], ['ushanka', 3, 1, 1], ['beanie2', 5, 1, 1], ['goggles', 4, 1, 1], ['shades', 5, 1, 1], ['balaclava', 4, 1, 1], ['fingerless', 5, 1, 1], ['workgloves', 5, 1, 1], ['padvest', 5, 1, 1], ['cloth', 8, 3, 7]],
  packs:    [['sling', 10, 1, 1], ['bag1', 10, 1, 1], ['duffel', 8, 1, 1], ['roll', 6, 1, 1], ['medic', 3, 1, 1], ['bag2', 3, 1, 1], ['sack', 5, 1, 1], ['chestrig', 2, 1, 1]]
};
Object.assign(T, {
  army:     [['a556', 24, 20, 45], ['a9', 12, 20, 45], ['a45', 8, 15, 35], ['a12', 9, 8, 18], ['a50', 1.6, 5, 10], ['powder', 10, 2, 5], ['pipebomb', 7, 1, 2], ['bandage', 9, 1, 3], ['medkit', 4, 1, 1], ['battery', 4, 1, 1], ['optic', 5, 1, 1], ['repair', 4, 1, 1]],
  armory:   [['carbine', 8, 1, 1], ['ak', 9, 1, 1], ['cqb', 7, 1, 1], ['arc', 4, 1, 1], ['bull', 4, 1, 1], ['aug', 1.1, 1, 1], ['battle', 1, 1, 1], ['proto', .14, 1, 1], ['dmr', 5, 1, 1], ['arctic', 2.6, 1, 1], ['recon', .9, 1, 1], ['fifty', .2, 1, 1], ['smg', 6, 1, 1], ['pdw', 1.1, 1, 1], ['vector', .28, 1, 1], ['combat', 1.4, 1, 1], ['autosg', .2, 1, 1], ['ptac', 3.5, 1, 1], ['pauto', 1, 1, 1],
    ['a556', 15, 25, 50], ['ap556', 6, 10, 25], ['a50', 1.5, 5, 10], ['optic', 5, 1, 1], ['holo', 3, 1, 1], ['prism', 2.4, 1, 1], ['scope8', .9, 1, 1], ['thermal', .18, 1, 1], ['sup', 1.8, 1, 1], ['supr', 1.4, 1, 1], ['comp', 2.4, 1, 1], ['brake50', .6, 1, 1], ['xmag', 1.6, 1, 1], ['magar', 3, 1, 1], ['drum', .7, 1, 1], ['magsn', 1.3, 1, 1], ['grip', 2.4, 1, 1], ['agrip', 2, 1, 1], ['laser', 1.6, 1, 1], ['bipod', 1.5, 1, 1], ['stac', 2, 1, 1], ['brace', 1.2, 1, 1], ['ssnip', .6, 1, 1], ['nvg', 1.1, 1, 1], ['s_sentry', 2, 1, 1], ['s_comp', 2, 1, 1]],
  kitrack:  [['chestrig', 12, 1, 1], ['combathelm', 11, 1, 1], ['plates', 2.8, 1, 1], ['harness', 2.6, 1, 1], ['fatigues', 10, 1, 1], ['combatshirt', 8, 1, 1], ['combatshirt2', 7, 1, 1], ['tacpants', 7, 1, 1], ['greaves', 2, 1, 1], ['tacgloves', 8, 1, 1], ['boonie', 7, 1, 1], ['assaultpack', 6, 1, 1], ['alice', 4.5, 1, 1], ['bag3', .9, 1, 1], ['gasmask', 5, 1, 1], ['balaclava', 5, 1, 1], ['nvg', .5, 1, 1]],
  bunks:    [['a9', 9, 10, 25], ['a45', 3, 8, 20], ['a556', 8, 10, 20], ['magar', .8, 1, 1], ['comp', .5, 1, 1], ['agrip', .6, 1, 1], ['cash', 10, 10, 60], ['watch', 3, 1, 1], ['beans', 8, 1, 2], ['energy', 7, 1, 2], ['whiskey', 4, 1, 1], ['bandage', 8, 1, 2], ['tacgloves', 3, 1, 1], ['combatshirt', 4, 1, 1], ['fatigues', 4, 1, 1], ['machete', 3, 1, 1], ['camera', 2, 1, 1], ['pistol', 2.5, 1, 1]],
  office:   [['circuit', 9, 1, 2], ['laptop', 7, 1, 1], ['phone', 10, 1, 1], ['cash', 12, 15, 80], ['wire', 9, 1, 3], ['battery', 6, 1, 1], ['coffee', 8, 1, 1], ['camera', 4, 1, 1], ['lockpick', 5, 1, 1], ['tape', 8, 1, 2], ['s_arc', 1, 1, 1]],
  clinic:   [['bandage', 22, 2, 4], ['medkit', 13, 1, 1], ['pills', 16, 1, 2], ['stim', 3, 1, 1], ['surgery', 1.2, 1, 1], ['chem', 9, 1, 2], ['surgical', 5, 1, 1], ['medic', 1.6, 1, 1]],
  luggage:  [['campshirt', 7, 1, 1], ['shorts', 6, 1, 1], ['polo', 6, 1, 1], ['shades', 6, 1, 1], ['camera', 7, 1, 1], ['jewel', 6, 1, 1], ['watch', 6, 1, 1], ['cash', 14, 20, 120], ['laptop', 4, 1, 1], ['console', 3, 1, 1], ['coat', 3, 1, 1], ['whiskey', 4, 1, 1], ['pills', 5, 1, 1]],
  minibar:  [['whiskey', 14, 1, 2], ['energy', 12, 1, 2], ['water', 14, 1, 2], ['chips', 10, 1, 1], ['silver', 3, 1, 1]],
  frontdesk:[['cash', 30, 60, 260], ['jewel', 6, 1, 1], ['watch', 6, 1, 1], ['goldbar', 1.2, 1, 1], ['lockpick', 6, 1, 1], ['phone', 6, 1, 1]],
  freight:  [['scrap', 16, 5, 10], ['bolts', 14, 8, 18], ['plate', 11, 1, 2], ['engpart', 9, 1, 2], ['motor', 7, 1, 2], ['battery', 7, 1, 1], ['circuit', 7, 1, 3], ['wire', 8, 2, 5], ['pipe', 8, 1, 3], ['spring', 7, 1, 3], ['repair', 5, 1, 1], ['gpu', 1.3, 1, 1], ['s_saw', 1, 1, 1]],
  crate:    [['a9', 8, 15, 30], ['a45', 4, 10, 24], ['a12', 8, 6, 14], ['whiskey', 5, 1, 2], ['coffee', 7, 1, 2], ['cloth', 8, 3, 7], ['console', 5, 1, 1], ['camera', 4, 1, 1], ['puffer', 4, 1, 1], ['leathers', 3, 1, 1], ['propane', 6, 1, 1], ['jerry', 8, 1, 1], ['chem', 8, 1, 3], ['silver', 4, 1, 1], ['riot', 1.4, 1, 1], ['riothelm', 1.4, 1, 1]],
  barn:     [['jerry', 10, 1, 1], ['propane', 7, 1, 1], ['pipe', 9, 1, 2], ['spring', 6, 1, 2], ['fireaxe', 3, 1, 1], ['machete', 4, 1, 1], ['a12', 8, 5, 12], ['shotgun', 1.3, 1, 1], ['lever', 1, 1, 1], ['overalls', 4, 1, 1], ['workgloves', 5, 1, 1], ['scrap', 12, 3, 6], ['chem', 6, 1, 2], ['engpart', 4, 1, 1]]
});
export const TABLES = T;
// Things get better toward the base in the middle. h: 0 out at the county line, 1 at the base. What a common, a good, a rare, a purple and a golden thing weigh at both ends
const FAR = [1.15, 1, .5, .2, .1], MID = [.75, 1.05, 1.4, 1.2, 1], OWN = new Set(['army', 'armory', 'kitrack']); // what the army left is good enough as it is
export const weigh = (r, h) => FAR[r] + (MID[r] - FAR[r]) * h, plain = t => OWN.has(t);
// the one thing in a raid nobody would believe. It can lie in any box a grown man would hide something in
export const GEMS = [['plates', 4, 1, 1], ['bag3', 4, 1, 1], ['nvg', 3, 1, 1], ['surgery', 4, 1, 1], ['gpu', 4, 1, 1], ['pauto', 3, 1, 1], ['scope8', 3, 1, 1], ['drum', 2.5, 1, 1], ['pdw', 2, 1, 1], ['combat', 2, 1, 1], ['ssnip', 2, 1, 1], ['brake50', 2, 1, 1], ['aug', 1.6, 1, 1], ['battle', 1.5, 1, 1], ['recon', 1.2, 1, 1], ['goldbar', 1.6, 1, 1], ['ap556', 2, 8, 20], ['assault', .5, 1, 1], ['nomad', .5, 1, 1], ['thermal', .4, 1, 1], ['vector', .3, 1, 1], ['autosg', .3, 1, 1], ['proto', .15, 1, 1], ['fifty', .15, 1, 1]];
export const HIDES = new Set(['toolbox', 'guncase', 'gunshelf', 'dresser', 'wardrobe', 'trunk', 'luggage', 'safe', 'nightstand', 'locker', 'footlocker', 'desk', 'packshelf', 'barncrate', 'freight', 'rackload', 'milcrate', 'stockbox', 'ammobox', 'techcage', 'armory', 'kitrack', 'partshelf', 'pack', 'rack']);
// n label, g grid, rolls min..max, t table (or list of tables, one picked per roll), lock needs a crowbar or lockpick, see search seconds per item
export const BOXES = {
  toolbox:  {n: 'Toolbox', g: [5, 3], rolls: [2, 4], t: ['tools']},
  partshelf:{n: 'Parts shelf', g: [6, 4], rolls: [2, 5], t: ['parts']},
  bulkrack: {n: 'Heavy parts rack', g: [6, 5], rolls: [2, 3], t: ['bulk']},
  guncase:  {n: 'Gun case', g: [6, 4], rolls: [1, 2], t: ['guns'], lock: 1},
  ammobox:  {n: 'Ammo crate', g: [5, 3], rolls: [2, 4], t: ['ammo']},
  gunshelf: {n: 'Hunting supplies', g: [6, 4], rolls: [2, 3], t: ['hunting', 'hunting', 'ammo']},
  foodshelf:{n: 'Grocery shelf', g: [6, 4], rolls: [2, 4], t: ['grocery']},
  fridge:   {n: 'Fridge', g: [4, 5], rolls: [1, 4], t: ['fridge']},
  medshelf: {n: 'Pharmacy shelf', g: [5, 3], rolls: [2, 3], t: ['pharmacy']},
  register: {n: 'Cash register', g: [4, 2], rolls: [1, 2], t: ['register']},
  snackrack:{n: 'Snack rack', g: [5, 4], rolls: [2, 3], t: ['snacks']},
  fuelrack: {n: 'Fuel supplies', g: [6, 4], rolls: [1, 3], t: ['fuel']},
  display:  {n: 'Display counter', g: [6, 3], rolls: [2, 4], t: ['gadgets']},
  stockbox: {n: 'Stock room box', g: [5, 4], rolls: [2, 3], t: ['gadgets', 'parts']},
  techcage: {n: 'Locked tech cage', g: [6, 4], rolls: [2, 3], t: ['premium'], lock: 1},
  safe:     {n: 'Safe', g: [4, 3], rolls: [2, 4], t: ['safe'], lock: 1},
  cabinet:  {n: 'Kitchen cabinet', g: [5, 3], rolls: [1, 3], t: ['kitchen']},
  dresser:  {n: 'Dresser', g: [5, 3], rolls: [1, 3], t: ['bedroom']},
  nightstand:{n: 'Nightstand', g: [4, 2], rolls: [1, 2], t: ['nightstand']},
  capbox:   {n: 'Explosives crate', g: [5, 3], rolls: [2, 3], t: ['blast'], lock: 1},
  vestry:   {n: 'Vestry cabinet', g: [5, 3], rolls: [1, 2], t: ['vestry'], lock: 1},
  tackle:   {n: 'Boat locker', g: [6, 3], rolls: [2, 3], t: ['tackle']},
  bath:     {n: 'Medicine cabinet', g: [3, 3], rolls: [1, 2], t: ['bath']},
  trunk:    {n: 'Car trunk', g: [6, 3], rolls: [1, 3], t: ['trunk']},
  wardrobe: {n: 'Wardrobe', g: [6, 4], rolls: [2, 4], t: ['closet']},
  rack:     {n: 'Clothes rack', g: [7, 4], rolls: [2, 4], t: ['apparel', 'closet']},
  packshelf:{n: 'Bags and packs', g: [7, 5], rolls: [1, 2], t: ['packs']},
  milcrate: {n: 'Army crate', g: [6, 4], rolls: [2, 4], t: ['army']},
  armory:   {n: 'Armory rack', g: [7, 4], rolls: [2, 3], t: ['armory'], lock: 1},
  kitrack:  {n: 'Issue rack', g: [7, 5], rolls: [2, 3], t: ['kitrack']},
  locker:   {n: 'Lockers', g: [6, 4], rolls: [1, 3], t: ['bunks', 'bunks', 'kitrack']},
  footlocker:{n: 'Footlocker', g: [5, 3], rolls: [1, 3], t: ['bunks']},
  desk:     {n: 'Desk', g: [5, 3], rolls: [1, 3], t: ['office']},
  files:    {n: 'File cabinet', g: [4, 4], rolls: [1, 2], t: ['office']},
  medcase:  {n: 'Medical cabinet', g: [5, 3], rolls: [2, 3], t: ['clinic']},
  luggage:  {n: 'Luggage', g: [5, 4], rolls: [1, 3], t: ['luggage']},
  minibar:  {n: 'Minibar', g: [4, 4], rolls: [1, 3], t: ['minibar']},
  frontdesk:{n: 'Front desk', g: [5, 3], rolls: [2, 3], t: ['frontdesk']},
  rackload: {n: 'Pallet rack', g: [8, 5], rolls: [2, 4], t: ['freight', 'freight', 'bulk']},
  freight:  {n: 'Shipping container', g: [8, 6], rolls: [3, 5], t: ['freight', 'crate', 'crate']},
  barncrate:{n: 'Farm supplies', g: [6, 4], rolls: [2, 3], t: ['barn']},
  corpse:   {n: 'Body', g: [8, 7], rolls: [1, 2], t: ['scav']},
  pack:     {n: 'Backpack', g: [8, 7], rolls: [2, 5], t: ['junk']},
  boss:     {n: 'Heavy', g: [8, 8], rolls: [2, 3], t: ['boss']},
  m_dog:    {n: 'Robot dog', g: [5, 3], rolls: [3, 4], t: ['m_dog']},
  m_drone:  {n: 'Scanner drone', g: [4, 2], rolls: [2, 3], t: ['m_drone']},
  m_suit:   {n: 'Powered suit', g: [6, 4], rolls: [4, 6], t: ['m_suit']}
};

// ---------- crafting ----------
// out item, n how many, need materials. Everything comes from your stash, RV storage and pockets together.
// s: station and the level it takes
export const RECIPES = [
  {out: 'a9', n: 50, need: {powder: 1, scrap: 1}, s: ['bench', 1]},
  {out: 'bandage', n: 2, need: {cloth: 2}, s: ['bench', 1]},
  {out: 'powder', n: 8, need: {l_fert: 1, chem: 1}, s: ['press', 1]},
  {out: 'pipebomb', n: 4, need: {l_caps: 1, pipe: 4, powder: 2}, s: ['press', 2]},
  {out: 'scope8', n: 1, need: {l_lens: 1, optic: 2, circuit: 1, pipe: 1}, s: ['gun', 3]},
  {out: 'tacgloves', n: 1, need: {l_hide: 1, cloth: 1}, s: ['sew', 1]},
  {out: 'welder', n: 1, need: {propane: 1, pipe: 2, hose: 1, wire: 3}, s: ['bench', 2]},
  {out: 'repair', n: 1, need: {scrap: 4, bolts: 6, tape: 1}, s: ['bench', 1]},
  {out: 'hotwire', n: 1, need: {circuit: 3, wire: 6, phone: 1, battery: 1, laptop: 1, engpart: 1}, s: ['bench', 2]},
  {out: 'crowbar', n: 1, need: {pipe: 1, scrap: 2}, s: ['bench', 1]},
  {out: 'bat', n: 1, need: {pipe: 1, bolts: 6, tape: 1}, s: ['bench', 1]},
  {out: 'plate', n: 1, need: {scrap: 6}, s: ['bench', 1]},
  {out: 'molotov', n: 1, need: {chem: 2, cloth: 1}, s: ['bench', 1]},
  {out: 'sack', n: 1, need: {cloth: 3}, s: ['bench', 1]},
  {out: 'books', n: 1, need: {cloth: 3, tape: 2}, s: ['bench', 1]},
  {out: 'lockpick', n: 2, need: {spring: 1, wire: 1}, s: ['bench', 2]},
  {out: 'motor', n: 1, need: {wire: 4, scrap: 2, bolts: 2}, s: ['bench', 2]},
  {out: 'machete', n: 1, need: {plate: 1, tape: 1}, s: ['bench', 2]},
  {out: 'pipebomb', n: 1, need: {pipe: 1, powder: 2, tape: 1}, s: ['bench', 2]},
  {out: 'prybar', n: 1, need: {crowbar: 1, hose: 2, tape: 2, plate: 1}, s: ['bench', 2]},
  {out: 'harness', n: 1, need: {plate: 3, bolts: 12, cloth: 4}, s: ['bench', 3]},
  {out: 'engpart', n: 1, need: {plate: 2, bolts: 8, spring: 1}, s: ['bench', 3]},
  {out: 'sawn', n: 1, need: {pipe: 2, spring: 1, scrap: 3, tape: 1}, s: ['gun', 1]},
  {out: 'mac', n: 1, need: {pistol: 1, pipe: 1, spring: 3, scrap: 5}, s: ['gun', 1]},
  {out: 'gripkit', n: 1, need: {hose: 2, tape: 2}, s: ['gun', 1]},
  {out: 'swire', n: 1, need: {pipe: 1, scrap: 2, bolts: 3}, s: ['gun', 1]},
  {out: 'light', n: 1, need: {circuit: 1, battery: 1}, s: ['gun', 1]},
  {out: 'saddle', n: 1, need: {cloth: 3, bolts: 2}, s: ['gun', 1]},
  {out: 'grip', n: 1, need: {hose: 1, scrap: 2, bolts: 4}, s: ['gun', 1]},
  {out: 'dot', n: 1, need: {optic: 1, tape: 1}, s: ['gun', 2]},
  {out: 'xmag', n: 1, need: {spring: 2, scrap: 2, tape: 1}, s: ['gun', 2]},
  {out: 'magar', n: 1, need: {plate: 1, spring: 2, wire: 2}, s: ['gun', 2]},
  {out: 'choke', n: 1, need: {pipe: 1, scrap: 2}, s: ['gun', 2]},
  {out: 'comp', n: 1, need: {pipe: 1, plate: 1}, s: ['gun', 2]},
  {out: 'smg', n: 1, need: {mac: 1, pipe: 2, spring: 3, plate: 1, bolts: 6}, s: ['gun', 2]},
  {out: 'shotgun', n: 1, need: {pipe: 2, spring: 2, plate: 1, bolts: 8}, s: ['gun', 2]},
  {out: 'carbine', n: 1, need: {rifle: 1, spring: 4, optic: 1, plate: 1, bolts: 10}, s: ['gun', 3]},
  {out: 'sup', n: 1, need: {pipe: 1, plate: 1, oil: 1, cloth: 2}, s: ['gun', 3]},
  {out: 'supr', n: 1, need: {pipe: 2, plate: 1, oil: 2, cloth: 4}, s: ['gun', 3]},
  {out: 'bipod', n: 1, need: {pipe: 3, spring: 4, plate: 1, bolts: 8}, s: ['gun', 3]},
  {out: 'drum', n: 1, need: {plate: 4, spring: 7, bolts: 12}, s: ['gun', 3]},
  {out: 'a12', n: 16, need: {powder: 2, scrap: 1}, s: ['press', 1]},
  {out: 'a45', n: 36, need: {powder: 2, scrap: 2}, s: ['press', 1]},
  {out: 'a556', n: 30, need: {powder: 2, scrap: 2}, s: ['press', 1]},
  {out: 'hp9', n: 30, need: {powder: 2, scrap: 2}, s: ['press', 2]},
  {out: 'slug12', n: 10, need: {powder: 2, scrap: 3}, s: ['press', 2]},
  {out: 'a50', n: 5, need: {powder: 4, scrap: 4}, s: ['press', 3]},
  {out: 'ap556', n: 20, need: {powder: 3, plate: 1}, s: ['press', 3]},
  {out: 'medkit', n: 1, need: {bandage: 2, pills: 1, chem: 1, cloth: 2}, s: ['med', 1]},
  {out: 'water', n: 4, need: {chem: 1, cloth: 1}, s: ['med', 1]},
  {out: 'stim', n: 1, need: {pills: 2, energy: 1, chem: 2}, s: ['med', 2]},
  {out: 'pills', n: 2, need: {chem: 3}, s: ['med', 2]},
  {out: 'surgery', n: 1, need: {medkit: 1, stim: 1, cloth: 6, whiskey: 1}, s: ['med', 3]},
  {out: 'duffel', n: 1, need: {cloth: 10, tape: 1}, s: ['sew', 1]},
  {out: 'tirevest', n: 1, need: {hose: 4, tape: 2, bolts: 6}, s: ['sew', 1]},
  {out: 'bag2', n: 1, need: {bag1: 1, cloth: 10, tape: 2}, s: ['sew', 2]},
  {out: 'crate', n: 1, need: {pipe: 3, scrap: 4, bolts: 8, cloth: 4}, s: ['sew', 2]},
  {out: 'scraparmor', n: 1, need: {scrap: 8, bolts: 4, hose: 1}, s: ['sew', 2]},
  {out: 'greaves', n: 1, need: {jeans: 1, scrap: 6, bolts: 6, tape: 1}, s: ['sew', 2]},
  {out: 'riot', n: 1, need: {pads: 1, plate: 1, tape: 2}, s: ['sew', 2]},
  {out: 'bag3', n: 1, need: {bag2: 1, cloth: 16, tape: 4, spring: 2}, s: ['sew', 3]},
  {out: 'nomad', n: 1, need: {bag3: 1, pipe: 4, cloth: 20, tape: 4, bolts: 10}, s: ['sew', 3]},
  {out: 'plates', n: 1, need: {police: 1, plate: 2, cloth: 6, tape: 2}, s: ['sew', 3]},
  {out: 'assault', n: 1, need: {plates: 1, plate: 3, cloth: 12, tape: 4, circuit: 2}, s: ['sew', 3]},
  {out: 'racket', n: 2, need: {phone: 1, wire: 1, tape: 1}, s: ['elec', 1]},
  {out: 'circuit', n: 1, need: {wire: 5, scrap: 1}, s: ['elec', 1]},
  {out: 'scanner', n: 1, need: {circuit: 3, battery: 1, wire: 4}, s: ['elec', 2]},
  {out: 's_sentry', n: 1, need: {circuit: 6, laptop: 1, optic: 2}, s: ['elec', 2]},
  {out: 'nvg', n: 1, need: {combathelm: 1, optic: 2, circuit: 2, battery: 1}, s: ['elec', 3]},
  {out: 's_arc', n: 1, need: {circuit: 6, battery: 2, wire: 10}, s: ['elec', 3]}
];
// Break things down at the workbench
export const SALVAGE = {
  laptop: {circuit: 2, wire: 2, battery: 1}, console: {circuit: 2, wire: 2}, phone: {circuit: 1}, camera: {optic: 1, circuit: 1}, gpu: {circuit: 4, wire: 2},
  pistol: {scrap: 2, spring: 1}, revolver: {scrap: 3, spring: 1}, shotgun: {pipe: 1, scrap: 2, spring: 1}, rifle: {pipe: 1, scrap: 2, spring: 1}, smg: {scrap: 3, spring: 2}, carbine: {scrap: 4, spring: 2, optic: 1},
   prybar: {scrap: 3, hose: 1}, scanner: {circuit: 2, wire: 2},
  crowbar: {scrap: 2}, bat: {bolts: 3}, fireaxe: {scrap: 3}, machete: {scrap: 2}, wrench: {scrap: 3}, engpart: {scrap: 4, bolts: 6, spring: 1}, battery: {scrap: 1, chem: 2}, motor: {wire: 3, scrap: 1}
};
// guns and what hangs on them: by weight, and glass gives lenses
for (const id in ITEMS) { const d = ITEMS[id]; if (SALVAGE[id]) continue; if (d.gun) SALVAGE[id] = {scrap: Math.min(8, 1 + Math.round(d.kg)), spring: 1 + (GUNS[d.gun].auto ? 1 : 0), ...(GUNS[d.gun].scope ? {optic: 1} : {}), ...(d.kg > 3.5 ? {pipe: 1} : {})}; else if (d.mod) { const a = ATTS[d.mod]; SALVAGE[id] = a.slot === 'opt' ? {optic: a.heat ? 2 : 1, ...(a.heat ? {circuit: 2} : {})} : a.slot === 'mag' ? {spring: 1, scrap: 1} : d.mod === 'laser' || d.mod === 'light' ? {circuit: 1, wire: 1} : d.mod === 'gripkit' ? {hose: 1} : {scrap: Math.max(1, Math.round(d.kg * 4))}; } }
// clothes tear into cloth, hard armor into metal
for (const id in ITEMS) { const d = ITEMS[id]; if (!d.m || SALVAGE[id]) continue; const n = Math.max(1, Math.round(d.w * d.h * .7)); SALVAGE[id] = ['tirevest', 'football', 'moto', 'pads'].includes(id) ? {hose: 2, cloth: 1} : ['scraparmor', 'harness', 'greaves', 'pot', 'weldmask'].includes(id) ? {scrap: Math.min(6, n + 1), bolts: 3} : ['plates', 'assault', 'riot', 'combathelm', 'riothelm', 'nvg'].includes(id) ? {plate: d.slot === 'vest' ? 1 : 0, cloth: n} : {cloth: n}; for (const k in SALVAGE[id]) if (!SALVAGE[id][k]) delete SALVAGE[id][k]; }

// ---------- RV ----------
export const RV_BASE = {hull: 300, armor: 0, top: 19, acc: 5.2, tank: 40, use: .0075, rows: 8, ram: 1, self: 1, offroad: .55, hordeSlow: 1, hold: 9};
export const SLOTS = {
  ram: 'Front ram', doors: 'Doors', armor: 'Armor plating', sides: 'Side defenses', roof1: 'Roof mount, front', roof2: 'Roof mount, rear', sec1: 'Rear section 1', sec2: 'Rear section 2',
  engine: 'Engine', tires: 'Tires', tank: 'Fuel tank', util: 'Utility'
};
export const slotKind = s => s.replace(/\d/, '');
// s slot kind, cash, need materials, sch schematic item, fx stat changes (see RV_BASE), gun roof weapon
export const MODS = {
  bullbar:  {n: 'Bull bar', s: 'ram', cash: 0, need: {pipe: 2, bolts: 6}, d: 'Ram damage up 60%. Halves the damage you take from hitting things.', fx: {ram: 1.6, self: .5}},
  plow:     {n: 'Wedge plow', s: 'ram', cash: 250, need: {plate: 2, pipe: 2, bolts: 12}, d: 'Throws bodies aside, shoves wrecks and snaps trees. Barely slows down.', fx: {ram: 2.2, self: .22, hordeSlow: .35}, smash: 1},
  spikes:   {n: 'Spike ram', s: 'ram', cash: 300, need: {plate: 1, pipe: 4, scrap: 8, bolts: 12}, d: 'Triple ram damage. Kills at a crawl.', fx: {ram: 3.4, self: .35, hordeSlow: .8}},
  sawram:   {n: 'Saw ram', s: 'ram', cash: 700, sch: 's_saw', need: {plate: 2, motor: 2, battery: 1, engpart: 1, bolts: 16, l_saw: 2}, d: 'Spinning blades. Shreds anything touching the front, even when parked.', fx: {ram: 4, self: .2, hordeSlow: .4}, smash: 1, saw: 1},
  bars:     {n: 'Door bars', s: 'doors', cash: 400, st: ['bench', 3], need: {pipe: 4, plate: 2, bolts: 16}, d: 'Breaking into your RV takes twice as long, and it is loud whatever they use.', fx: {hold: 9}},
  sheet:    {n: 'Scrap sheeting', s: 'armor', cash: 0, need: {scrap: 14, bolts: 10}, d: 'Hull 400. Blocks 15%.', fx: {hull: 100, armor: .15}},
  steel:    {n: 'Steel plating', s: 'armor', cash: 400, need: {plate: 4, bolts: 20, scrap: 6}, d: 'Hull 550. Blocks 30%. A little slower.', fx: {hull: 250, armor: .3, top: -1}},
  comp:     {n: 'Composite armor', s: 'armor', cash: 1100, sch: 's_comp', need: {plate: 8, bolts: 40, tape: 6, chem: 6}, d: 'Hull 800. Blocks 48%.', fx: {hull: 500, armor: .48, top: -1.5}},
  barbs:    {n: 'Barbed sides', s: 'sides', cash: 80, need: {wire: 6, pipe: 2, scrap: 4}, d: 'Keeps everybody but your crew off the roof. Hurts anything clawing at the walls.', fx: {}, thorns: 14},
  scythes:  {n: 'Wheel scythes', s: 'sides', cash: 260, need: {plate: 1, scrap: 8, bolts: 8, spring: 2, l_saw: 1}, d: 'Cuts down whatever you drive past, 1.5 m each side.', fx: {}, scythe: 60, thorns: 8},
  zapper:   {n: 'Electric skin', s: 'sides', cash: 500, need: {battery: 2, wire: 10, circuit: 2, l_coil: 1}, d: 'Shocks and stuns everything touching the RV. Nobody but your crew gets on the roof.', fx: {}, thorns: 34, stun: 1},
  mg:       {n: 'Machine gun turret', s: 'roof', cash: 350, need: {pipe: 2, spring: 2, motor: 1, plate: 1, bolts: 8}, d: 'Fires rifle rounds from RV storage.', gun: {ammo: 'a556', dmg: 40, rate: .11, spread: .018, range: 90, noise: 60, snd: 'mg'}},
  scatter:  {n: 'Scattergun turret', s: 'roof', cash: 200, need: {pipe: 2, spring: 2, motor: 1, scrap: 6}, d: 'Fires 12 gauge shells from RV storage. Brutal up close.', gun: {ammo: 'a12', dmg: 26, pellets: 9, rate: .55, spread: .08, range: 32, noise: 60, push: 6, snd: 'scatter'}},
  flamer:   {n: 'Flamethrower', s: 'roof', cash: 300, need: {propane: 1, hose: 3, pipe: 1, motor: 1, l_pump: 1}, d: 'Burns fuel from the RV tank. Sets crowds alight.', gun: {fuel: .05, dmg: 9, rate: .06, spread: .09, range: 17, noise: 20, flame: 1, snd: 'flame'}},
  mortar:   {n: 'Pipe bomb mortar', s: 'roof', cash: 450, need: {pipe: 3, spring: 4, plate: 1, hose: 1, l_caps: 1}, d: 'Lobs pipe bombs from RV storage.', gun: {ammo: 'pipebomb', rate: 1.2, range: 70, noise: 30, lob: 1, snd: 'thump'}},
  arc:      {n: 'Arc coil', s: 'roof', cash: 800, sch: 's_arc', need: {battery: 2, wire: 12, circuit: 4, motor: 1, l_coil: 1}, d: 'Lightning that jumps between four targets. Never needs ammo.', gun: {dmg: 75, rate: .9, range: 26, noise: 25, arc: 4, snd: 'zap'}},
  cargo:    {n: 'Cargo section', s: 'sec', cash: 150, need: {plate: 2, scrap: 12, bolts: 14}, d: 'A whole extra room. Adds 8 x 6 storage.', fx: {rows: 6, hull: 40, acc: -.4}},
  medbay:   {n: 'Med bay section', s: 'sec', cash: 350, need: {plate: 1, scrap: 8, medkit: 1, cloth: 8, bolts: 10, l_cold: 1}, d: 'Heals you while you sit in the RV.', fx: {hull: 40, acc: -.4}, heal: 3},
  workshop: {n: 'Workshop section', s: 'sec', cash: 400, need: {plate: 1, scrap: 10, motor: 1, wire: 4, bolts: 14}, d: 'Craft in the field and slowly self-repair the hull.', fx: {hull: 40, acc: -.4}, bench: 1, mend: 1.2},
  tuned:    {n: 'Tuned engine', s: 'engine', cash: 200, need: {engpart: 1, oil: 2, bolts: 6}, d: 'Top speed 51 mph and stronger pull.', fx: {top: 3.8, acc: 1.8}},
  turbo:    {n: 'Turbo diesel', s: 'engine', cash: 750, need: {engpart: 3, oil: 3, hose: 3, plate: 1, l_gear: 1}, d: 'Top speed 63 mph, and shrugs off extra weight.', fx: {top: 9, acc: 4, use: .001}},
  mud:      {n: 'All-terrain tires', s: 'tires', cash: 150, need: {hose: 4, spring: 2, scrap: 6}, d: 'Keeps most of your speed off the road.', fx: {offroad: .85}},
  monster:  {n: 'Studded monster tires', s: 'tires', cash: 480, need: {hose: 6, spring: 4, bolts: 24, plate: 1}, d: 'Full speed anywhere, and better grip.', fx: {offroad: 1, ram: .3}},
  tank2:    {n: 'Long-range tank', s: 'tank', cash: 120, need: {plate: 1, hose: 2, tape: 1, l_pump: 1}, d: 'Holds 80 litres.', fx: {tank: 40}},
  sentry:   {n: 'Sentry brain', s: 'util', cash: 600, sch: 's_sentry', need: {circuit: 5, optic: 2, wire: 6, motor: 1, l_marine: 1}, d: 'Roof weapons fire on their own while you are out looting.', sentry: 1},
  siren:    {n: 'Decoy siren', s: 'util', cash: 120, need: {battery: 1, wire: 4, circuit: 1}, d: 'Press Q inside the RV: it wails for 15 seconds and draws every scav in earshot.', siren: 1},
  floods:   {n: 'Floodlights', s: 'util', cash: 90, need: {l_marine: 1, wire: 4, optic: 1}, d: 'Lights up everything around the RV at night.', floods: 1},
  nitro:    {n: 'Nitro bottles', s: 'util', cash: 380, need: {propane: 2, hose: 2, engpart: 1, l_pump: 1}, d: 'Hold Shift while driving for a big shove. Refills over time.', nitro: 1}
};

// Things the parts dealer may have. [item, weight, min, max]
export const STOCK_ALWAYS = [['a9', 90], ['bandage', 5], ['water', 6], ['beans', 6], ['jerry', 2], ['scrap', 10], ['bolts', 20]];
export const STOCK_POOL = [['a12', 9, 12, 24], ['a556', 9, 20, 60], ['a45', 7, 20, 50], ['shotgun', 4, 1, 1], ['sawn', 3, 1, 1], ['trench', 1.4, 1, 1], ['rifle', 4, 1, 1], ['lever', 4, 1, 1], ['pistol', 3, 1, 1], ['p45', 3, 1, 1], ['revolver', 2.5, 1, 1], ['mac', 3, 1, 1], ['smg', 1.6, 1, 1], ['ak', 1, 1, 1], ['carbine', .9, 1, 1], ['gripkit', 2, 1, 1], ['light', 2, 1, 1], ['dot', 1.6, 1, 1], ['medkit', 6, 1, 2], ['repair', 7, 1, 2], ['lockpick', 6, 1, 3],
  ['plate', 8, 1, 3], ['pipe', 8, 2, 4], ['spring', 7, 2, 4], ['motor', 6, 1, 2], ['battery', 6, 1, 2], ['engpart', 5, 1, 1], ['wire', 7, 4, 10], ['circuit', 6, 1, 3], ['hose', 6, 2, 4], ['oil', 6, 1, 2], ['propane', 4, 1, 1], ['optic', 4, 1, 1], ['powder', 7, 2, 6], ['tape', 7, 2, 4],
  ['bag2', 3, 1, 1], ['duffel', 3, 1, 1], ['alice', 1.5, 1, 1], ['jacket', 3, 1, 1], ['chestrig', 3, 1, 1], ['police', 2.5, 1, 1], ['riot', 2, 1, 1], ['plates', 1, 1, 1], ['assault', .4, 1, 1], ['eod', .15, 1, 1], ['moto', 2, 1, 1], ['combathelm', 2, 1, 1], ['nvg', .6, 1, 1], ['tacpants', 2, 1, 1], ['tacgloves', 2, 1, 1], ['gasmask', 2, 1, 1], ['pipebomb', 4, 1, 3], ['s_saw', 1.4, 1, 1], ['s_arc', 1.4, 1, 1], ['s_sentry', 1.4, 1, 1], ['s_comp', 1.4, 1, 1]];
export const MARKUP = 1.35;

// ---------- inventory pictures: photographs of the 3D models, made by tools/icons.mjs ----------
// the free kit at the dealer: a pistol, two stacks of rounds, five bandages, whatever was in the lost property box, and a small pack
export const FREEKIT = {gear: [['a9', 60], ['a9', 60], ['bandage', 5]], top: ['tee', 'tee2', 'polo', 'longsleeve', 'campshirt', 'flannel', 'flannel2', 'hoodie', 'hoodie2', 'denimjacket', 'raincoat'], pants: ['jeans', 'jeans2', 'shorts', 'track', 'cargo', 'overalls', 'snowpants'], head: [null, null, 'beanie', 'beanie2', 'cap', 'dorag'], bag: ['sling', 'bag1']};
// with attachments on it a gun gets its own picture, see gunpic.js
export const PICS = {};
export const icon = (id, r, it) => { const d = ITEMS[id], f = it && it.f && d.fold, [iw, ih] = f || [d.w, d.h], k = it && it.att && d.gun ? id + '|' + Object.keys(it.att).sort().join() : '', a = `alt="" draggable="false" ${k ? `data-gp="${k}" ` : ''}src="${k && PICS[k] || `img/${id}${f ? '_f' : ''}.webp`}"`; return r ? `<img ${a} class="r" style="width:${iw / ih * 100}%;height:${ih / iw * 100}%">` : `<img ${a}>`; };

// ---------- prices ----------
// The v in the lists above is what a thing is worth next to the others, and v0 keeps it: chance, habits and the kits of the other crews go by that.
// What it costs is that times a factor for how rare it is, so that the best things are worth a fortune. Guns and the tools of a thief have a price of their own
export const RARER = [30, 50, 110, 250, 450], CASH = 65, MEND9 = 32, PART9 = 36, GAS9 = 120, /* dollars for a point of hull, a point of a part, a litre */ PRICES = {dot: 15000, light: 12000, tacgloves: 11000, tirevest: 5500, books: 2400, sack: 900, pistol: 6700, p45: 10000, revolver: 22000, ptac: 33000, pauto: 70000, mac: 15000, smg: 33000, tommy: 52000, pdw: 110000, vector: 670000, sawn: 8900, shotgun: 19000, trench: 27000, combat: 67000, autosg: 740000, lever: 16000, rifle: 22000, dmr: 70000, arctic: 140000, recon: 210000, fifty: 1900000, ak: 22000, cqb: 56000, carbine: 74000, arc: 89000, bull: 100000, aug: 150000, battle: 190000, proto: 1500000, bat: 3700, fireaxe: 11000, machete: 5200, wrench: 3000, a50: 5000, lockpick: 20000, crowbar: 30000, hotwire: 850000, prybar: 450000, scanner: 180000, racket: 12000};
// two digits that count, the rest zeros
export const round2 = v => { if (v < 10) return Math.max(1, Math.round(v)); const p = 10 ** (Math.floor(Math.log10(v)) - 1); return Math.round(v / p) * p; };
for (const k in ITEMS) { const d = ITEMS[k]; d.v0 = d.v; if (k !== 'cash') d.v = PRICES[k] || round2(d.v * RARER[d.r]); }
for (const k in MODS) { MODS[k].cash0 = MODS[k].cash; MODS[k].cash = MODS[k].cash && round2(MODS[k].cash * CASH); }
for (const t of Object.values(TABLES)) for (const e of t) if (e[0] === 'cash') { e[2] = round2(e[2] * CASH); e[3] = round2(e[3] * CASH); }
// what the parts of a thing are worth, if you can make it: that is all the traders give for home-made ones
const MADE = {}; for (const r of RECIPES) { const v = Object.entries(r.need).reduce((a, [k, n]) => a + ITEMS[k].v * n, 0) / r.n; MADE[r.out] = Math.min(MADE[r.out] ?? 1e12, v); }
export const partsOf9 = id => MADE[id];
