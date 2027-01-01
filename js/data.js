// All game data: items, weapons, loot tables, recipes and RV modules. No logic, no drawing.
// Tune the game from here.

// ---------- items ----------
// n name, c category, w/h grid size, kg weight, v base value, st stack limit, r rarity 0..4, d description
export const RARITY = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RCOL = ['#8d99a0', '#4fb477', '#3f9be0', '#b06be0', '#f2a33a'];
const I = (n, c, w, h, kg, v, st, r, d, x) => ({n, c, w, h, kg, v, st, r, d, ...x});
export const ITEMS = {
  // weapons
  pistol:   I('9mm pistol', 'weapon', 2, 1, .9, 180, 1, 0, 'Reliable and quiet enough. One head shot drops an unarmored scav.', {slot: 'sidearm', gun: 'pistol'}),
  revolver: I('Magnum revolver', 'weapon', 2, 1, 1.3, 420, 1, 2, 'Six rounds, big holes. Shares ammo with the rifles.', {slot: 'sidearm', gun: 'revolver'}),
  smg:      I('Compact SMG', 'weapon', 3, 2, 2.6, 650, 1, 2, 'Eats 9mm. Great indoors.', {slot: 'primary', gun: 'smg'}),
  shotgun:  I('Pump shotgun', 'weapon', 4, 1, 3.2, 520, 1, 1, 'Clears a doorway. Wakes the street.', {slot: 'primary', gun: 'shotgun'}),
  rifle:    I('Hunting rifle', 'weapon', 4, 1, 3.6, 600, 1, 1, 'Bolt action with a 4 to 10 power scope. Goes through two of them.', {slot: 'primary', gun: 'rifle'}),
  carbine:  I('Carbine', 'weapon', 4, 2, 3.4, 1300, 1, 3, 'Full auto rifle. The good stuff. Takes a scope: right click it with optics in your pack.', {slot: 'primary', gun: 'carbine'}),
  crowbar:  I('Crowbar', 'weapon', 1, 3, 2, 45, 1, 0, 'Melee. Also pries open locked cases and safes, loudly.', {slot: 'melee', melee: 'crowbar'}),
  bat:      I('Nail bat', 'weapon', 1, 3, 1.4, 60, 1, 1, 'Faster than the crowbar, with more nails.', {slot: 'melee', melee: 'bat'}),
  fireaxe:  I('Fire axe', 'weapon', 1, 3, 3, 160, 1, 2, 'Slow. Ends the conversation.', {slot: 'melee', melee: 'fireaxe'}),
  machete:  I('Machete', 'weapon', 1, 3, .9, 90, 1, 1, 'Light and quick.', {slot: 'melee', melee: 'machete'}),
  wrench:   I('Pipe wrench', 'weapon', 1, 3, 2.4, 55, 1, 0, 'Every mechanic has one. Every mechanic has used one.', {slot: 'melee', melee: 'wrench'}),
  // ammo
  a9:       I('9mm rounds', 'ammo', 1, 1, .012, 1.2, 60, 0, 'For the pistol and the SMG.'),
  hp9:      I('9mm hollow points', 'ammo', 1, 1, .012, 3, 60, 2, 'Hits bare skin a third harder. Armor stops more of it. Loads before plain 9mm.', {of: 'a9'}),
  a12:      I('12 gauge shells', 'ammo', 1, 1, .04, 4, 24, 1, 'For shotguns and the scattergun turret.'),
  slug12:   I('12 gauge slugs', 'ammo', 1, 1, .05, 8, 24, 2, 'One heavy slug instead of nine pellets. Reaches twice as far. Loads before plain shells.', {of: 'a12'}),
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
  repair:   I('RV repair kit', 'tool', 2, 2, 4, 170, 1, 1, 'Use beside the RV to restore 150 hull and make the worst damaged part as good as new.'),
  welder:   I('Portable welder', 'tool', 2, 2, 3.4, 260, 1, 1, 'Hold F beside your RV to weld tires, turrets, armor and the hull back together. Runs on a small gas bottle. A propane tank refills it, and so does going home.', {gas: 100}),
  jerry:    I('Jerry can', 'tool', 2, 2, 9, 80, 1, 0, 'Use beside the RV to add 20 litres.'),
  scanner:  I('Crew scanner', 'tool', 1, 2, .6, 380, 1, 2, 'Use it to see everybody within 200 meters on your compass and map for 30 seconds. Scavs, crews and their RVs. Good for five uses.', {uses: 5}),
  prybar:   I('Quiet pry bar', 'weapon', 1, 3, 1.8, 260, 1, 2, 'Opens locks without a sound, and another crew\'s RV in six seconds without setting off the alarm.', {slot: 'melee', melee: 'prybar'}),
  // attachments: right click a gun with one of these in your pack
  dot:      I('Red dot sight', 'mod', 1, 1, .1, 240, 1, 2, 'Faster and tighter aim. Fits the pistol, SMG and shotgun.', {mod: 'dot'}),
  xmag:     I('Extended magazine', 'mod', 1, 1, .2, 220, 1, 2, 'Half again as many rounds. Fits the pistol, SMG and carbine.', {mod: 'xmag'}),
  grip:     I('Foregrip', 'mod', 1, 1, .15, 160, 1, 1, 'A third less kick. Fits the SMG, shotgun and carbine.', {mod: 'grip'}),
  sup:      I('Suppressor', 'mod', 2, 1, .4, 520, 1, 3, 'Shots carry about a third as far. Fits the pistol, SMG, hunting rifle and carbine.', {mod: 'sup'}),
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
  // materials
  scrap:    I('Scrap metal', 'mat', 1, 1, .8, 8, 10, 0, 'The base of nearly everything.'),
  bolts:    I('Nuts and bolts', 'mat', 1, 1, .3, 7, 20, 0, 'Holds the RV together. Literally.'),
  tape:     I('Duct tape', 'mat', 1, 1, .2, 16, 6, 0, 'Holds everything else together.'),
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
  cash:     I('Cash', 'cash', 1, 1, 0, 1, 999, 0, 'Banked as soon as you get home.'),
  phone:    I('Smartphone', 'val', 1, 1, .2, 110, 1, 1, 'No signal. Sells anyway.'),
  watch:    I('Gold watch', 'val', 1, 1, .1, 320, 1, 2, 'Still ticking.'),
  jewel:    I('Jewelry', 'val', 1, 1, .1, 240, 3, 2, 'Rings and a chain.'),
  silver:   I('Silverware', 'val', 1, 2, .9, 95, 1, 1, 'The good set, for guests.'),
  camera:   I('Camera', 'val', 2, 1, .8, 210, 1, 1, 'Can be broken down for optics.'),
  laptop:   I('Laptop', 'val', 2, 2, 2, 330, 1, 2, 'Sell it, or strip it for boards.'),
  console:  I('Game console', 'val', 3, 1, 2.6, 270, 1, 1, 'Someone was one save from the end.'),
  gpu:      I('Graphics card', 'val', 2, 1, 1.1, 620, 1, 3, 'Holds its value even now.'),
  whiskey:  I('Old whiskey', 'val', 1, 2, 1.2, 150, 1, 1, 'Older than whoever stashed it.'),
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
G('nvg', 'Night vision helmet', 'head', 2, 2, 1.9, 1100, 3, 'You see further after dark.', ['nvg'], {D: ['#6a6250']}, {arm: .45, hair: 1, nv: 1});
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
export const WEARSLOTS = {head: 'Hat', face: 'Mask', top: 'Top', vest: 'Armor', pants: 'Pants', hands: 'Gloves', bag: 'Pack'};
export const CATS = {weapon: 'Weapon', ammo: 'Ammo', thrown: 'Thrown', med: 'Medical', food: 'Food', cloth: 'Clothing', armor: 'Body armor', pack: 'Pack', mod: 'Attachment', part: 'Machine part', tool: 'Tool', mat: 'Material', cash: 'Money', val: 'Valuable', sch: 'Schematic'};
// What the parts dealer pays, as a share of value
export const SELL = {val: 1, cash: 1, sch: .6, weapon: .5, cloth: .5, armor: .5, pack: .5, ammo: .5, thrown: .5, med: .5, food: .6, tool: .5, mat: .5};

// dmg per pellet, head multiplier, rate seconds between shots, spread radians, noise metres
export const GUNS = {
  pistol:   {ammo: 'a9', mag: 15, dmg: 36, head: 3, rate: .16, reload: 1.3, spread: .012, kick: .018, range: 70, noise: 38, snd: 'pistol'},
  revolver: {ammo: 'a556', mag: 6, dmg: 95, head: 2.5, rate: .42, reload: 2.4, spread: .009, kick: .05, range: 90, noise: 55, pierce: 2, snd: 'magnum'},
  smg:      {ammo: 'a9', mag: 30, dmg: 27, head: 2.5, rate: .075, reload: 1.8, spread: .03, kick: .011, range: 60, noise: 42, auto: 1, snd: 'smg'},
  shotgun:  {ammo: 'a12', mag: 6, dmg: 24, pellets: 9, head: 1.6, rate: .75, reload: 2.6, spread: .07, kick: .06, range: 32, noise: 60, push: 5, snd: 'shotgun'},
  rifle:    {ammo: 'a556', mag: 5, dmg: 130, head: 3, rate: 1.05, reload: 2.4, spread: .003, kick: .055, range: 260, noise: 70, pierce: 3, zoom: 1.5, scope: [4, 10], snd: 'rifle'},
  carbine:  {ammo: 'a556', mag: 30, dmg: 44, head: 2.6, rate: .1, reload: 2.1, spread: .016, kick: .014, range: 120, noise: 60, auto: 1, pierce: 2, snd: 'carbine'}
};
// what fits where, and what it does. Special rounds load before the plain ones they stand in for
export const MODFIT = {dot: ['pistol', 'smg', 'shotgun'], xmag: ['pistol', 'smg', 'carbine'], grip: ['smg', 'shotgun', 'carbine'], sup: ['pistol', 'smg', 'rifle', 'carbine']};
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
  tools:    [['bolts', 16, 3, 8], ['tape', 14, 1, 2], ['wire', 12, 2, 4], ['spring', 9, 1, 2], ['crowbar', 5, 1, 1], ['lockpick', 7, 1, 2], ['repair', 5, 1, 1], ['welder', 3, 1, 1], ['hardhat', 4, 1, 1], ['wrench', 4, 1, 1], ['workgloves', 5, 1, 1], ['weldmask', 2, 1, 1], ['respirator', 3, 1, 1], ['motor', 5, 1, 1], ['scrap', 10, 2, 4]],
  bulk:     [['plate', 16, 1, 1], ['engpart', 9, 1, 1], ['battery', 9, 1, 1], ['pipe', 13, 1, 2], ['repair', 6, 1, 1], ['welder', 4, 1, 1], ['jerry', 5, 1, 1], ['scrap', 14, 4, 8], ['propane', 4, 1, 1]],
  ammo:     [['a9', 24, 15, 40], ['a12', 16, 6, 14], ['a556', 15, 10, 26], ['powder', 13, 1, 4], ['pipebomb', 3, 1, 1]],
  guns:     [['shotgun', 17, 1, 1], ['rifle', 15, 1, 1], ['pistol', 16, 1, 1], ['revolver', 8, 1, 1], ['smg', 3, 1, 1], ['dot', 1.2, 1, 1], ['grip', 1, 1, 1], ['a12', 10, 6, 12], ['a556', 8, 8, 16], ['a9', 8, 10, 25]],
  hunting:  [['optic', 5, 1, 1], ['machete', 8, 1, 1], ['chestrig', 4, 1, 1], ['boonie', 6, 1, 1], ['cargo', 4, 1, 1], ['flannel', 4, 1, 1], ['workgloves', 4, 1, 1], ['bag1', 3, 1, 1], ['roll', 2, 1, 1], ['rifle', 1.5, 1, 1], ['shotgun', 1.5, 1, 1], ['powder', 12, 1, 3], ['a12', 9, 5, 12], ['a556', 6, 6, 14], ['a9', 8, 10, 25], ['lockpick', 6, 1, 1]],
  grocery:  [['beans', 22, 1, 3], ['chips', 18, 1, 1], ['water', 20, 1, 3], ['coffee', 6, 1, 1], ['chem', 9, 1, 2], ['tape', 4, 1, 1], ['energy', 9, 1, 2], ['cloth', 5, 1, 3]],
  fridge:   [['water', 24, 1, 3], ['energy', 16, 1, 3], ['beans', 6, 1, 1], ['whiskey', 3, 1, 1]],
  pharmacy: [['bandage', 24, 1, 3], ['pills', 14, 1, 2], ['medkit', 8, 1, 1], ['chem', 10, 1, 2]],
  snacks:   [['chips', 16, 1, 1], ['energy', 14, 1, 2], ['water', 14, 1, 2], ['oil', 8, 1, 1], ['tape', 6, 1, 1], ['phone', 3, 1, 1], ['bandage', 6, 1, 1]],
  fuel:     [['jerry', 30, 1, 1], ['hose', 10, 1, 1], ['oil', 14, 1, 1], ['propane', 12, 1, 1], ['chem', 6, 1, 1]],
  register: [['cash', 60, 25, 140], ['jewel', 3, 1, 1], ['phone', 6, 1, 1], ['lockpick', 4, 1, 1], ['a9', 5, 6, 15]],
  gadgets:  [['wire', 16, 2, 5], ['circuit', 14, 1, 2], ['phone', 11, 1, 1], ['camera', 8, 1, 1], ['motor', 7, 1, 1], ['battery', 5, 1, 1], ['optic', 6, 1, 1], ['console', 6, 1, 1], ['laptop', 5, 1, 1], ['gpu', 1.6, 1, 1]],
  premium:  [['laptop', 12, 1, 1], ['gpu', 6, 1, 1], ['camera', 11, 1, 1], ['console', 10, 1, 1], ['circuit', 14, 2, 3], ['s_sentry', 4, 1, 1], ['s_arc', 4, 1, 1], ['optic', 9, 1, 2]],
  safe:     [['cash', 26, 150, 480], ['watch', 13, 1, 1], ['jewel', 15, 1, 2], ['goldbar', 2.2, 1, 1], ['revolver', 5, 1, 1], ['s_saw', 3, 1, 1], ['s_comp', 3, 1, 1], ['s_sentry', 2, 1, 1], ['a556', 5, 8, 18]],
  kitchen:  [['beans', 18, 1, 2], ['chips', 10, 1, 1], ['chem', 12, 1, 2], ['silver', 6, 1, 1], ['coffee', 6, 1, 1], ['whiskey', 4, 1, 1], ['water', 12, 1, 2], ['cloth', 8, 1, 2]],
  bedroom:  [['cloth', 22, 2, 4], ['jewel', 4, 1, 1], ['watch', 2.5, 1, 1], ['cash', 11, 10, 60], ['tee', 4, 1, 1], ['jeans', 4, 1, 1], ['hoodie', 3, 1, 1], ['shades', 2, 1, 1], ['phone', 6, 1, 1], ['a9', 9, 6, 20], ['pistol', 2, 1, 1], ['camera', 2, 1, 1]],
  bath:     [['bandage', 22, 1, 2], ['pills', 13, 1, 1], ['chem', 10, 1, 1], ['cloth', 9, 1, 2], ['medkit', 3.5, 1, 1]],
  trunk:    [['tape', 10, 1, 1], ['jerry', 8, 1, 1], ['bandage', 7, 1, 1], ['scrap', 12, 1, 4], ['crowbar', 5, 1, 1], ['battery', 5, 1, 1], ['a9', 8, 6, 18], ['bat', 3, 1, 1], ['beans', 5, 1, 1], ['hose', 5, 1, 1], ['duffel', 2, 1, 1], ['hivis', 3, 1, 1], ['moto', 1.5, 1, 1], ['a12', 4, 3, 8]],
  scav:     [['cash', 20, 3, 35], ['bandage', 9, 1, 2], ['beans', 7, 1, 1], ['chips', 5, 1, 1], ['energy', 5, 1, 1], ['water', 5, 1, 1], ['phone', 3, 1, 1], ['lockpick', 3, 1, 1], ['pills', 4, 1, 1], ['molotov', 2, 1, 1], ['tape', 5, 1, 1], ['cloth', 5, 1, 2], ['scrap', 5, 1, 3], ['bolts', 4, 2, 6], ['whiskey', 2, 1, 1], ['watch', .7, 1, 1], ['jewel', .7, 1, 1]],
  // what people lug around: whatever they came across. Now and then it was worth it
  junk:     [['tape', 9, 1, 2], ['cloth', 9, 1, 3], ['scrap', 9, 1, 4], ['bolts', 7, 2, 8], ['wire', 6, 1, 3], ['chem', 6, 1, 1], ['beans', 8, 1, 2], ['chips', 6, 1, 1], ['water', 8, 1, 2], ['energy', 5, 1, 1], ['coffee', 4, 1, 1], ['bandage', 7, 1, 2], ['a9', 6, 5, 18], ['a12', 4, 2, 7], ['a556', 3, 4, 12], ['powder', 4, 1, 2], ['hose', 3, 1, 1], ['spring', 3, 1, 1], ['pills', 3, 1, 1], ['phone', 4, 1, 1], ['whiskey', 3, 1, 1], ['silver', 1.6, 1, 1], ['circuit', 2, 1, 1], ['camera', 1.2, 1, 1], ['watch', 1, 1, 1], ['jewel', 1, 1, 1], ['medkit', 1.2, 1, 1], ['optic', .6, 1, 1], ['laptop', .5, 1, 1], ['stim', .5, 1, 1], ['goldbar', .15, 1, 1], ['gpu', .2, 1, 1]],
  boss:     [['medkit', 8, 1, 1], ['pipebomb', 10, 1, 2], ['cash', 20, 90, 260], ['s_comp', 3, 1, 1], ['s_saw', 2, 1, 1], ['goldbar', .8, 1, 1]],
  closet:   [['tee', 7, 1, 1], ['tee2', 6, 1, 1], ['polo', 5, 1, 1], ['longsleeve', 5, 1, 1], ['flannel', 6, 1, 1], ['flannel2', 5, 1, 1], ['hoodie', 5, 1, 1], ['hoodie2', 4, 1, 1], ['denimjacket', 4, 1, 1], ['jacket', 2.5, 1, 1], ['campshirt', 3, 1, 1], ['jeans', 7, 1, 1], ['jeans2', 5, 1, 1], ['shorts', 4, 1, 1], ['track', 4, 1, 1], ['cargo', 4, 1, 1], ['overalls', 3, 1, 1], ['leathers', 1.5, 1, 1], ['cap', 4, 1, 1], ['beanie', 4, 1, 1], ['cowboy', 1.5, 1, 1], ['bandana', 3, 1, 1], ['shades', 2.5, 1, 1], ['bag1', 3, 1, 1], ['raincoat', 2, 1, 1], ['football', 1, 1, 1], ['hockey', .8, 1, 1], ['pads', .8, 1, 1]],
  apparel:  [['puffer', 6, 1, 1], ['coat', 5, 1, 1], ['jacket', 5, 1, 1], ['denimjacket', 6, 1, 1], ['campshirt', 5, 1, 1], ['hoodie2', 5, 1, 1], ['flannel', 5, 1, 1], ['jeans2', 6, 1, 1], ['leathers', 4, 1, 1], ['snowpants', 4, 1, 1], ['track', 5, 1, 1], ['cowboy', 4, 1, 1], ['ushanka', 3, 1, 1], ['beanie2', 5, 1, 1], ['goggles', 4, 1, 1], ['shades', 5, 1, 1], ['balaclava', 4, 1, 1], ['fingerless', 5, 1, 1], ['workgloves', 5, 1, 1], ['padvest', 5, 1, 1], ['cloth', 8, 3, 7]],
  packs:    [['sling', 10, 1, 1], ['bag1', 10, 1, 1], ['duffel', 8, 1, 1], ['roll', 6, 1, 1], ['medic', 3, 1, 1], ['bag2', 3, 1, 1], ['sack', 5, 1, 1], ['chestrig', 2, 1, 1]]
};
Object.assign(T, {
  army:     [['a556', 24, 20, 45], ['a9', 14, 20, 45], ['a12', 10, 8, 18], ['powder', 10, 2, 5], ['pipebomb', 7, 1, 2], ['bandage', 9, 1, 3], ['medkit', 4, 1, 1], ['battery', 4, 1, 1], ['optic', 5, 1, 1], ['repair', 4, 1, 1]],
  armory:   [['carbine', 11, 1, 1], ['rifle', 10, 1, 1], ['smg', 8, 1, 1], ['shotgun', 7, 1, 1], ['pistol', 7, 1, 1], ['a556', 16, 25, 50], ['optic', 8, 1, 1], ['ap556', 6, 10, 25], ['dot', 5, 1, 1], ['xmag', 4, 1, 1], ['grip', 4, 1, 1], ['sup', 2.6, 1, 1], ['nvg', 2.4, 1, 1], ['s_sentry', 2, 1, 1], ['s_comp', 2, 1, 1]],
  kitrack:  [['chestrig', 12, 1, 1], ['combathelm', 11, 1, 1], ['plates', 5, 1, 1], ['harness', 2.6, 1, 1], ['fatigues', 10, 1, 1], ['combatshirt', 8, 1, 1], ['combatshirt2', 7, 1, 1], ['tacpants', 7, 1, 1], ['greaves', 2, 1, 1], ['tacgloves', 8, 1, 1], ['boonie', 7, 1, 1], ['assaultpack', 6, 1, 1], ['alice', 4.5, 1, 1], ['bag3', 1.6, 1, 1], ['gasmask', 5, 1, 1], ['balaclava', 5, 1, 1], ['nvg', 1.2, 1, 1]],
  bunks:    [['a9', 10, 10, 25], ['a556', 8, 10, 20], ['cash', 10, 10, 60], ['watch', 3, 1, 1], ['beans', 8, 1, 2], ['energy', 7, 1, 2], ['whiskey', 4, 1, 1], ['bandage', 8, 1, 2], ['tacgloves', 3, 1, 1], ['combatshirt', 4, 1, 1], ['fatigues', 4, 1, 1], ['machete', 3, 1, 1], ['camera', 2, 1, 1], ['pistol', 2.5, 1, 1]],
  office:   [['circuit', 9, 1, 2], ['laptop', 7, 1, 1], ['phone', 10, 1, 1], ['cash', 12, 15, 80], ['wire', 9, 1, 3], ['battery', 6, 1, 1], ['coffee', 8, 1, 1], ['camera', 4, 1, 1], ['lockpick', 5, 1, 1], ['tape', 8, 1, 2], ['s_arc', 1, 1, 1]],
  clinic:   [['bandage', 22, 2, 4], ['medkit', 13, 1, 1], ['pills', 16, 1, 2], ['stim', 3, 1, 1], ['surgery', 1.2, 1, 1], ['chem', 9, 1, 2], ['surgical', 5, 1, 1], ['medic', 1.6, 1, 1]],
  luggage:  [['campshirt', 7, 1, 1], ['shorts', 6, 1, 1], ['polo', 6, 1, 1], ['shades', 6, 1, 1], ['camera', 7, 1, 1], ['jewel', 6, 1, 1], ['watch', 6, 1, 1], ['cash', 14, 20, 120], ['laptop', 4, 1, 1], ['console', 3, 1, 1], ['coat', 3, 1, 1], ['whiskey', 4, 1, 1], ['pills', 5, 1, 1]],
  minibar:  [['whiskey', 14, 1, 2], ['energy', 12, 1, 2], ['water', 14, 1, 2], ['chips', 10, 1, 1], ['silver', 3, 1, 1]],
  frontdesk:[['cash', 30, 60, 260], ['jewel', 6, 1, 1], ['watch', 6, 1, 1], ['goldbar', 1.2, 1, 1], ['lockpick', 6, 1, 1], ['phone', 6, 1, 1]],
  freight:  [['scrap', 16, 5, 10], ['bolts', 14, 8, 18], ['plate', 11, 1, 2], ['engpart', 9, 1, 2], ['motor', 7, 1, 2], ['battery', 7, 1, 1], ['circuit', 7, 1, 3], ['wire', 8, 2, 5], ['pipe', 8, 1, 3], ['spring', 7, 1, 3], ['repair', 5, 1, 1], ['gpu', 1.3, 1, 1], ['s_saw', 1, 1, 1]],
  crate:    [['a9', 9, 15, 30], ['a12', 8, 6, 14], ['whiskey', 5, 1, 2], ['coffee', 7, 1, 2], ['cloth', 8, 3, 7], ['console', 5, 1, 1], ['camera', 4, 1, 1], ['puffer', 4, 1, 1], ['leathers', 3, 1, 1], ['propane', 6, 1, 1], ['jerry', 8, 1, 1], ['chem', 8, 1, 3], ['silver', 4, 1, 1], ['riot', 1.4, 1, 1], ['riothelm', 1.4, 1, 1]],
  barn:     [['jerry', 10, 1, 1], ['propane', 7, 1, 1], ['pipe', 9, 1, 2], ['spring', 6, 1, 2], ['fireaxe', 3, 1, 1], ['machete', 4, 1, 1], ['a12', 8, 5, 12], ['shotgun', 2, 1, 1], ['overalls', 4, 1, 1], ['workgloves', 5, 1, 1], ['scrap', 12, 3, 6], ['chem', 6, 1, 2], ['engpart', 4, 1, 1]]
});
export const TABLES = T;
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
  boss:     {n: 'Heavy', g: [8, 8], rolls: [2, 3], t: ['boss']}
};

// ---------- crafting ----------
// out item, n how many, need materials. Everything comes from your stash, RV storage and pockets together.
// s: station and the level it takes
export const RECIPES = [
  {out: 'a9', n: 30, need: {powder: 1, scrap: 1}, s: ['bench', 1]},
  {out: 'bandage', n: 2, need: {cloth: 2}, s: ['bench', 1]},
  {out: 'welder', n: 1, need: {propane: 1, pipe: 2, hose: 1, wire: 3}, s: ['bench', 2]},
  {out: 'repair', n: 1, need: {scrap: 4, bolts: 6, tape: 1}, s: ['bench', 1]},
  {out: 'crowbar', n: 1, need: {pipe: 1, scrap: 2}, s: ['bench', 1]},
  {out: 'bat', n: 1, need: {pipe: 1, bolts: 6, tape: 1}, s: ['bench', 1]},
  {out: 'plate', n: 1, need: {scrap: 6}, s: ['bench', 1]},
  {out: 'molotov', n: 1, need: {chem: 2, cloth: 1}, s: ['bench', 1]},
  {out: 'sack', n: 1, need: {cloth: 4}, s: ['bench', 1]},
  {out: 'books', n: 1, need: {cloth: 3, tape: 3}, s: ['bench', 1]},
  {out: 'lockpick', n: 2, need: {spring: 1, wire: 1}, s: ['bench', 2]},
  {out: 'motor', n: 1, need: {wire: 4, scrap: 2, bolts: 2}, s: ['bench', 2]},
  {out: 'machete', n: 1, need: {plate: 1, tape: 1}, s: ['bench', 2]},
  {out: 'pipebomb', n: 1, need: {pipe: 1, powder: 2, tape: 1}, s: ['bench', 2]},
  {out: 'prybar', n: 1, need: {crowbar: 1, hose: 2, tape: 2, plate: 1}, s: ['bench', 2]},
  {out: 'harness', n: 1, need: {plate: 3, bolts: 12, cloth: 4}, s: ['bench', 3]},
  {out: 'engpart', n: 1, need: {plate: 2, bolts: 8, spring: 1}, s: ['bench', 3]},
  {out: 'smg', n: 1, need: {pistol: 1, pipe: 2, spring: 3, scrap: 4}, s: ['gun', 1]},
  {out: 'grip', n: 1, need: {hose: 1, scrap: 2, bolts: 4}, s: ['gun', 1]},
  {out: 'dot', n: 1, need: {optic: 1, circuit: 1, battery: 1}, s: ['gun', 2]},
  {out: 'xmag', n: 1, need: {plate: 1, spring: 2, tape: 1}, s: ['gun', 2]},
  {out: 'shotgun', n: 1, need: {pipe: 2, spring: 2, plate: 1, bolts: 8}, s: ['gun', 2]},
  {out: 'carbine', n: 1, need: {rifle: 1, spring: 4, optic: 1, plate: 1, bolts: 10}, s: ['gun', 3]},
  {out: 'sup', n: 1, need: {pipe: 2, plate: 1, oil: 1, cloth: 4}, s: ['gun', 3]},
  {out: 'a12', n: 10, need: {powder: 2, scrap: 1}, s: ['press', 1]},
  {out: 'a556', n: 20, need: {powder: 2, scrap: 2}, s: ['press', 1]},
  {out: 'hp9', n: 30, need: {powder: 2, scrap: 2}, s: ['press', 2]},
  {out: 'slug12', n: 10, need: {powder: 2, scrap: 3}, s: ['press', 2]},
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
  {out: 'scraparmor', n: 1, need: {scrap: 8, bolts: 8, hose: 1, tape: 1}, s: ['sew', 2]},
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
  dot: {optic: 1}, xmag: {spring: 1, scrap: 1}, grip: {scrap: 1}, sup: {pipe: 1, scrap: 2}, prybar: {scrap: 3, hose: 1}, scanner: {circuit: 2, wire: 2},
  crowbar: {scrap: 2}, bat: {bolts: 3}, fireaxe: {scrap: 3}, machete: {scrap: 2}, wrench: {scrap: 3}, engpart: {scrap: 4, bolts: 6, spring: 1}, battery: {scrap: 1, chem: 2}, motor: {wire: 3, scrap: 1}
};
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
  sawram:   {n: 'Saw ram', s: 'ram', cash: 700, sch: 's_saw', need: {plate: 2, motor: 2, battery: 1, engpart: 1, bolts: 16}, d: 'Spinning blades. Shreds anything touching the front, even when parked.', fx: {ram: 4, self: .2, hordeSlow: .4}, smash: 1, saw: 1},
  bars:     {n: 'Door bars', s: 'doors', cash: 400, st: ['bench', 3], need: {pipe: 4, plate: 2, bolts: 16}, d: 'Breaking into your RV takes twice as long, and it is loud whatever they use.', fx: {hold: 9}},
  sheet:    {n: 'Scrap sheeting', s: 'armor', cash: 0, need: {scrap: 14, bolts: 10}, d: 'Hull 400. Blocks 15%.', fx: {hull: 100, armor: .15}},
  steel:    {n: 'Steel plating', s: 'armor', cash: 400, need: {plate: 4, bolts: 20, scrap: 6}, d: 'Hull 550. Blocks 30%. A little slower.', fx: {hull: 250, armor: .3, top: -1}},
  comp:     {n: 'Composite armor', s: 'armor', cash: 1100, sch: 's_comp', need: {plate: 8, bolts: 40, tape: 6, chem: 6}, d: 'Hull 800. Blocks 48%.', fx: {hull: 500, armor: .48, top: -1.5}},
  barbs:    {n: 'Barbed sides', s: 'sides', cash: 80, need: {wire: 6, pipe: 2, scrap: 4}, d: 'Hurts anything clawing at the walls.', fx: {}, thorns: 14},
  scythes:  {n: 'Wheel scythes', s: 'sides', cash: 260, need: {plate: 1, scrap: 8, bolts: 8, spring: 2}, d: 'Cuts down whatever you drive past, 1.5 m each side.', fx: {}, scythe: 60, thorns: 8},
  zapper:   {n: 'Electric skin', s: 'sides', cash: 500, need: {battery: 2, wire: 10, circuit: 2}, d: 'Shocks and stuns everything touching the RV.', fx: {}, thorns: 34, stun: 1},
  mg:       {n: 'Machine gun turret', s: 'roof', cash: 350, need: {pipe: 2, spring: 2, motor: 1, plate: 1, bolts: 8}, d: 'Fires rifle rounds from RV storage.', gun: {ammo: 'a556', dmg: 40, rate: .11, spread: .018, range: 90, noise: 60, snd: 'mg'}},
  scatter:  {n: 'Scattergun turret', s: 'roof', cash: 200, need: {pipe: 2, spring: 2, motor: 1, scrap: 6}, d: 'Fires 12 gauge shells from RV storage. Brutal up close.', gun: {ammo: 'a12', dmg: 26, pellets: 9, rate: .55, spread: .08, range: 32, noise: 60, push: 6, snd: 'scatter'}},
  flamer:   {n: 'Flamethrower', s: 'roof', cash: 300, need: {propane: 1, hose: 3, pipe: 1, motor: 1}, d: 'Burns fuel from the RV tank. Sets crowds alight.', gun: {fuel: .05, dmg: 9, rate: .06, spread: .09, range: 17, noise: 20, flame: 1, snd: 'flame'}},
  mortar:   {n: 'Pipe bomb mortar', s: 'roof', cash: 450, need: {pipe: 3, spring: 4, plate: 1, hose: 1}, d: 'Lobs pipe bombs from RV storage.', gun: {ammo: 'pipebomb', rate: 1.2, range: 70, noise: 30, lob: 1, snd: 'thump'}},
  arc:      {n: 'Arc coil', s: 'roof', cash: 800, sch: 's_arc', need: {battery: 2, wire: 12, circuit: 4, motor: 1}, d: 'Lightning that jumps between four targets. Never needs ammo.', gun: {dmg: 75, rate: .9, range: 26, noise: 25, arc: 4, snd: 'zap'}},
  cargo:    {n: 'Cargo section', s: 'sec', cash: 150, need: {plate: 2, scrap: 12, bolts: 14}, d: 'A whole extra room. Adds 8 x 6 storage.', fx: {rows: 6, hull: 40, acc: -.4}},
  medbay:   {n: 'Med bay section', s: 'sec', cash: 350, need: {plate: 1, scrap: 8, medkit: 1, cloth: 8, bolts: 10}, d: 'Heals you while you sit in the RV.', fx: {hull: 40, acc: -.4}, heal: 3},
  workshop: {n: 'Workshop section', s: 'sec', cash: 400, need: {plate: 1, scrap: 10, motor: 1, wire: 4, bolts: 14}, d: 'Craft in the field and slowly self-repair the hull.', fx: {hull: 40, acc: -.4}, bench: 1, mend: 1.2},
  tuned:    {n: 'Tuned engine', s: 'engine', cash: 200, need: {engpart: 1, oil: 2, bolts: 6}, d: 'Top speed 51 mph and stronger pull.', fx: {top: 3.8, acc: 1.8}},
  turbo:    {n: 'Turbo diesel', s: 'engine', cash: 750, need: {engpart: 3, oil: 3, hose: 3, plate: 1}, d: 'Top speed 63 mph, and shrugs off extra weight.', fx: {top: 9, acc: 4, use: .001}},
  mud:      {n: 'All-terrain tires', s: 'tires', cash: 150, need: {hose: 4, spring: 2, scrap: 6}, d: 'Keeps most of your speed off the road.', fx: {offroad: .85}},
  monster:  {n: 'Studded monster tires', s: 'tires', cash: 480, need: {hose: 6, spring: 4, bolts: 24, plate: 1}, d: 'Full speed anywhere, and better grip.', fx: {offroad: 1, ram: .3}},
  tank2:    {n: 'Long-range tank', s: 'tank', cash: 120, need: {plate: 1, hose: 2, tape: 1}, d: 'Holds 80 litres.', fx: {tank: 40}},
  sentry:   {n: 'Sentry brain', s: 'util', cash: 600, sch: 's_sentry', need: {circuit: 5, optic: 2, wire: 6, motor: 1}, d: 'Roof weapons fire on their own while you are out looting.', sentry: 1},
  siren:    {n: 'Decoy siren', s: 'util', cash: 120, need: {battery: 1, wire: 4, circuit: 1}, d: 'Press Q beside or inside the RV: it wails for 15 seconds and draws every scav in earshot.', siren: 1},
  floods:   {n: 'Floodlights', s: 'util', cash: 90, need: {battery: 1, wire: 4, optic: 1}, d: 'Lights up everything around the RV at night.', floods: 1},
  nitro:    {n: 'Nitro bottles', s: 'util', cash: 380, need: {propane: 2, hose: 2, engpart: 1}, d: 'Hold Shift while driving for a big shove. Refills over time.', nitro: 1}
};

// Things the parts dealer may have. [item, weight, min, max]
export const STOCK_ALWAYS = [['a9', 90], ['bandage', 5], ['water', 6], ['beans', 6], ['jerry', 2], ['scrap', 10], ['bolts', 20]];
export const STOCK_POOL = [['a12', 9, 12, 24], ['a556', 9, 20, 60], ['shotgun', 5, 1, 1], ['rifle', 5, 1, 1], ['pistol', 4, 1, 1], ['revolver', 3, 1, 1], ['smg', 3, 1, 1], ['carbine', 1, 1, 1], ['medkit', 6, 1, 2], ['repair', 7, 1, 2], ['lockpick', 6, 1, 3],
  ['plate', 8, 1, 3], ['pipe', 8, 2, 4], ['spring', 7, 2, 4], ['motor', 6, 1, 2], ['battery', 6, 1, 2], ['engpart', 5, 1, 1], ['wire', 7, 4, 10], ['circuit', 6, 1, 3], ['hose', 6, 2, 4], ['oil', 6, 1, 2], ['propane', 4, 1, 1], ['optic', 4, 1, 1], ['powder', 7, 2, 6], ['tape', 7, 2, 4],
  ['bag2', 3, 1, 1], ['duffel', 3, 1, 1], ['alice', 1.5, 1, 1], ['jacket', 3, 1, 1], ['chestrig', 3, 1, 1], ['police', 2.5, 1, 1], ['riot', 2, 1, 1], ['plates', 1, 1, 1], ['assault', .4, 1, 1], ['eod', .15, 1, 1], ['moto', 2, 1, 1], ['combathelm', 2, 1, 1], ['nvg', .6, 1, 1], ['tacpants', 2, 1, 1], ['tacgloves', 2, 1, 1], ['gasmask', 2, 1, 1], ['pipebomb', 4, 1, 3], ['s_saw', 1.4, 1, 1], ['s_arc', 1.4, 1, 1], ['s_sentry', 1.4, 1, 1], ['s_comp', 1.4, 1, 1]];
export const MARKUP = 1.35;

// ---------- inventory pictures: photographs of the 3D models, made by tools/icons.mjs ----------
// the free kit at the dealer: a pistol, two stacks of rounds, five bandages, whatever was in the lost property box, and a small pack
export const FREEKIT = {gear: [['a9', 60], ['a9', 60], ['bandage', 5]], top: ['tee', 'tee2', 'polo', 'longsleeve', 'campshirt', 'flannel', 'flannel2', 'hoodie', 'hoodie2', 'denimjacket', 'raincoat'], pants: ['jeans', 'jeans2', 'shorts', 'track', 'cargo', 'overalls', 'snowpants'], head: [null, null, 'beanie', 'beanie2', 'cap', 'dorag'], bag: ['sling', 'bag1']};
export const icon = (id, r) => { const d = ITEMS[id]; return r ? `<img alt="" draggable="false" class="r" src="img/${id}.webp" style="width:${d.w / d.h * 100}%;height:${d.h / d.w * 100}%">` : `<img alt="" draggable="false" src="img/${id}.webp">`; };
