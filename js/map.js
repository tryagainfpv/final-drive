// Harlan County. One map, drawn by hand, the same for everybody: x runs east, z runs south, the army base sits in the exact middle.
// Everything here is only where things are. land.js turns it into ground and roads, pois.js into places.
export const NAME = 'Harlan County', SEED = 41977;
// the big places. gates: direction seen from the middle of the place, in degrees (0 east, 90 south). main gates let an RV through
export const PLACES = [
  {k: 'town', n: 'Millbrook', x: -815, z: -650, w: 134, s: 11, gates: [[24, 1], [176, 1], [-82, 0]]},
  {k: 'base', n: 'Fort Harlan', x: 0, z: 0, w: 160, s: 5, gates: [[-97, 1], [-8, 1], [84, 1], [171, 1]]},
  {k: 'flats', n: 'Lakeview Flats', x: 800, z: -735, w: 126, s: 23, gates: [[138, 1], [-66, 1], [30, 0]]},
  {k: 'resort', n: 'Silver Pines Resort', x: 868, z: 708, w: 132, s: 31, gates: [[-142, 1], [62, 1], [165, 0]]},
  {k: 'depot', n: 'Tolliver Freight', x: -752, z: 796, w: 128, s: 47, gates: [[-44, 1], [186, 1], [-120, 0]]}
];
// roads. a and b: where it starts and ends: another road by name (with the spot where they meet), a gate, or a point. via: what it winds through on the way
export const ROADS = [
  {id: 'ring', closed: 1, mark: 1, via: [[20, -566], [290, -596], [525, -478], [646, -240], [612, 40], [700, 292], [606, 508], [350, 566], [70, 644], [-236, 566], [-486, 606], [-646, 392], [-566, 96], [-654, -168], [-566, -418], [-292, -506]]},
  // four ways into the base
  {id: 'north gate road', a: ['base', 0], b: ['ring', 48, -580], via: [[52, -290], [-22, -420]], mark: 1},
  {id: 'east gate road', a: ['base', 1], b: ['ring', 632, -70], via: [[300, -96], [440, -2], [540, -66]], mark: 1},
  {id: 'south gate road', a: ['base', 2], b: ['ring', 10, 640], via: [[78, 292], [-26, 420], [44, 530]], mark: 1},
  {id: 'west gate road', a: ['base', 3], b: ['ring', -570, 60], via: [[-286, 92], [-402, 2], [-494, 76]], mark: 1},
  // from the ring to the big places
  {id: 'Millbrook road', a: ['ring', -606, -330], b: ['town', 0], via: [[-640, -430], [-622, -530]], mark: 1},
  {id: 'Lakeview road', a: ['ring', 500, -506], b: ['flats', 0], via: [[610, -560]], mark: 1},
  {id: 'Silver Pines road', a: ['ring', 668, 420], b: ['resort', 0], via: [[700, 520]], mark: 1},
  {id: 'freight road', a: ['ring', -560, 560], b: ['depot', 0], via: [[-590, 640]], mark: 1},
  // the outer roads
  {id: 'west road', a: ['town', 1], b: ['depot', 1], via: [[-1080, -590], [-1196, -396], [-1172, -140], [-1226, 110], [-1160, 380], [-1096, 610]], mark: 1, hw: 4},
  {id: 'north road', a: ['ring', 176, -590], b: ['flats', 1], via: [[236, -742], [150, -900], [236, -1046], [470, -1090], [700, -1060]], mark: 1, hw: 4},
  {id: 'east road', a: ['ring', 648, -262], b: ['resort', 1], via: [[800, -300], [960, -352], [1160, -330], [1270, -150], [1262, 110], [1150, 320], [1112, 540], [1124, 730], [1050, 858]], mark: 1, hw: 4},
  {id: 'south road', a: ['east road', 1092, 812], b: ['ring', -470, 604], via: [[1090, 930], [960, 1010], [700, 950], [470, 880], [230, 856], [0, 800], [-200, 866], [-400, 800], [-470, 706]], mark: 1, hw: 4},
  {id: 'ring link', a: ['ring', 90, 642], b: ['south road', 110, 830], via: [[128, 740]], mark: 1, hw: 4},
  {id: 'old mill road', a: ['west road', -1090, -586], b: ['north road', 200, -1010], via: [[-1060, -800], [-850, -916], [-620, -890], [-400, -1030], [-160, -960], [40, -1020]], dirt: 1, hw: 3},
  {id: 'ridge road', a: ['ring', -612, -60], b: ['west road', -1176, -170], via: [[-760, -110], [-900, -40], [-1040, -96]], dirt: 1, hw: 3},
  // out to the county line
  {id: 'Dunmore road', a: ['west road', -1184, -430], b: [-1536, -520], via: [[-1330, -400], [-1440, -500]], mark: 1, way: 1},
  {id: 'Orrville road', a: ['west road', -1150, 420], b: [-1536, 360], via: [[-1310, 470], [-1430, 400]], mark: 1, way: 1},
  {id: 'Cedar road', a: ['old mill road', -860, -912], b: [-900, -1536], via: [[-950, -1090], [-880, -1290], [-940, -1420]], way: 1, dirt: 1, hw: 3},
  {id: 'Nettle Springs road', a: ['north road', 440, -1088], b: [360, -1536], via: [[510, -1230], [390, -1380]], mark: 1, way: 1},
  {id: 'Pike road', a: ['north road', 700, -1060], b: [1130, -1536], via: [[890, -1120], [1040, -1250], [1080, -1410]], mark: 1, way: 1},
  {id: 'lake road', a: ['east road', 1274, -120], b: [1536, -220], via: [[1390, -110], [1460, -200]], mark: 1, way: 1},
  {id: 'Bixby road', a: ['east road', 1114, 520], b: [1536, 470], via: [[1280, 590], [1420, 490]], mark: 1, way: 1},
  {id: 'mine road', a: ['south road', 900, 1000], b: [980, 1536], via: [[960, 1110], [900, 1290], [990, 1420]], way: 1, dirt: 1, hw: 3},
  {id: 'Wickett road', a: ['south road', 60, 812], b: [-90, 1536], via: [[-40, 960], [40, 1120], [-110, 1300], [-60, 1430]], mark: 1, way: 1},
  {id: 'Ganton road', a: ['west road', -1040, 726], b: [-1060, 1536], via: [[-1130, 900], [-1020, 1100], [-1120, 1310]], mark: 1, way: 1},
  // tracks that end somewhere quiet: ways out for those who know them
  {id: 'logging track', a: ['west road', -1210, 60], b: [-1536, -120], via: [[-1330, 70], [-1420, -50]], dirt: 1, out: 'Logging track'},
  {id: 'river trail', a: ['old mill road', -420, -1016], b: [-350, -1536], via: [[-330, -1160], [-390, -1290], [-310, -1410]], dirt: 1, out: 'River trail'},
  {id: 'ranger track', a: ['Pike road', 880, -1118], b: [1536, -850], via: [[1010, -1040], [1170, -1060], [1270, -930], [1410, -900]], dirt: 1, out: 'Ranger track'},
  {id: 'hunters trail', a: ['east road', 1120, 620], b: [1536, 790], via: [[1230, 690], [1310, 820], [1430, 830]], dirt: 1, out: 'Hunters trail'},
  {id: 'quarry haul road', a: ['south road', 480, 882], b: [470, 1536], via: [[560, 990], [450, 1150], [540, 1290], [520, 1420]], dirt: 1, out: 'Old haul road'},
  {id: 'power line track', a: ['Ganton road', -1112, 860], b: [-1536, 900], via: [[-1260, 850], [-1420, 930]], dirt: 1, out: 'Power line track'}
];
// the railway: across the south, past the depot
export const RAIL = [[-1560, 1060], [-1300, 1000], [-1040, 1010], [-760, 968], [-480, 1010], [-180, 1060], [180, 1030], [560, 1090], [860, 1150], [1160, 1130], [1560, 1210]];
// the river comes down from the north, bends round the base and ends in the lake
export const RIVER = [[-520, -1560], [-560, -1330], [-470, -1150], [-520, -930], [-430, -740], [-470, -580], [-350, -400], [-372, -220], [-300, -60], [-345, 150], [-300, 330], [-130, 420], [60, 384], [250, 440], [420, 330], [520, 190], [700, 150], [840, 60], [960, 30]];
export const LAKES = [{x: 1068, z: -20, r: 122, f: 2.1, g: .6, main: 1, h: 3.2}, {x: -1010, z: 250, r: 30, f: 1, g: 4}, {x: 420, z: -760, r: 26, f: 3, g: 2}, {x: -310, z: 1110, r: 34, f: 5, g: 1}, {x: 1240, z: 1030, r: 30, f: .4, g: 3}, {x: 250, z: 250, r: 20, f: 2.6, g: 5}];
// hills and hollows put there on purpose: x, z, radius, height
export const HILLS = [[-880, -1180, 260, 34], [1290, -1010, 240, 36], [-1000, 1240, 280, 26], [700, 1330, 260, 30], [0, 0, 330, -6], [1060, 0, 360, -14], [330, -1290, 260, 26], [-430, 250, 190, 12], [360, -290, 200, 14], [1380, 300, 220, 30], [-1400, -150, 200, 30]];
// small places. on: beside this road, nearest to x z. side: which side of it. from: the road its own track leaves from
export const SPOTS = [
  {k: 'gas', on: 'ring', x: 330, z: -590, side: -1}, {k: 'gas', on: 'ring', x: -622, z: 260, side: -1}, {k: 'gas', on: 'south road', x: 640, z: 926, side: 1}, {k: 'gas', on: 'west road', x: -1190, z: -300, side: -1}, {k: 'gas', on: 'east road', x: 1250, z: 180, side: -1},
  {k: 'quarry', n: 'Harlan Quarry', x: 40, z: -1190, r: 92, from: 'old mill road', at: [40, -1016], yaw: 8}, {k: 'sawmill', n: 'Pritchard Sawmill', x: -1085, z: 128, r: 54, from: 'west road', at: [-1224, 130]},
  {k: 'trailers', n: 'Sunny Acres', x: 300, z: 742, r: 54, from: 'south road', at: [330, 866]}, {k: 'pier', n: 'Lake Harlan', x: 968, z: 158, r: 34, from: 'east road', at: [1180, 270], yaw: 82}, {k: 'motel', n: 'Starlite Motel', x: 500, z: 672, r: 40, from: 'ring', at: [560, 530]},
  {k: 'junk', n: 'Pete\'s Salvage', x: -290, z: -716, r: 42, from: 'ring', at: [-215, -536]}, {k: 'chapel', n: 'St. Mary Chapel', x: 470, z: -930, r: 32, from: 'north road', at: [480, -1090]}, {k: 'power', n: 'County Substation', x: -872, z: 372, r: 34, from: 'ring', at: [-644, 400]}, {k: 'train', n: 'Derailed train', x: 250, z: 1042, r: 46, rail: 1},
  {k: 'farm', n: 'Mullen Farm', x: -250, z: 738, r: 40, from: 'south road', at: [-220, 866]}, {k: 'farm', n: 'Reyes Farm', x: -60, z: -790, r: 40, from: 'north road', at: [196, -820]}, {k: 'farm', n: 'Hobbs Farm', x: 880, z: 384, r: 40, from: 'east road', at: [1130, 380]}, {k: 'farm', n: 'Dalton Ranch', x: -930, z: -250, r: 40, from: 'ridge road', at: [-870, -60]},
  {k: 'lookout', n: 'Ranger lookout', x: 1262, z: -1016, r: 15, from: 'ranger track', at: [1341, -910], via: [[1348, -952], [1341, -988], [1318, -1010]], yaw: 84}, {k: 'lookout', n: 'Fire lookout', x: -760, z: -1160, r: 15, from: 'Cedar road', at: [-920, -1170]},
  {k: 'cabin', x: -1330, z: -820, r: 18, from: 'old mill road', at: [-1060, -790]}, {k: 'cabin', x: 1330, z: -560, r: 18, from: 'east road', at: [1180, -320]}, {k: 'cabin', x: 1330, z: 980, r: 18, from: 'hunters trail', at: [1310, 800]}, {k: 'cabin', x: -1340, z: 250, r: 18, from: 'west road', at: [-1210, 200]}, {k: 'cabin', x: 350, z: -410, r: 18, from: 'ring', at: [440, -546]}, {k: 'cabin', x: -470, z: 1240, r: 18, from: 'Wickett road', at: [-60, 1220]},
  {k: 'camp', x: 250, z: 330, r: 15}, {k: 'camp', x: -470, z: -250, r: 15}, {k: 'camp', x: 1090, z: -560, r: 15}, {k: 'camp', x: -820, z: 1180, r: 15}, {k: 'camp', x: 720, z: 1250, r: 15}, {k: 'camp', x: -680, z: -1010, r: 15}
];
// these move about: every raid picks some of them
export const CRASHES = [[430, -250], [-440, 380], [430, 120], [-900, 560], [640, -1230], [1330, 330], [-640, -1260], [330, 1240], [-1290, -620], [1080, 1010]], CONVOYS = [['north gate road', 20, -400], ['south gate road', 10, 480], ['ring', 640, 0], ['ring', -600, 330], ['east road', 1266, -20], ['west road', -1190, -80], ['south road', -100, 830], ['north road', 190, -960]];
// empty meadows with something growing in rows: x, z, half width, half depth, turn in degrees, what
export const FIELDS = [[-330, 660, 46, 34, 12, 'corn'], [-150, 720, 34, 40, 12, 'wheat'], [-140, -700, 52, 30, -14, 'wheat'], [30, -700, 32, 36, 24, 'corn'], [-20, -880, 40, 26, 8, 'hay'], [800, 320, 44, 34, 30, 'corn'], [950, 460, 40, 30, 14, 'hay'], [-1010, -330, 46, 40, -8, 'hay'], [-820, -330, 40, 30, 22, 'wheat'], [380, 320, 30, 22, 40, 'hay'], [-560, -700, 34, 44, 5, 'corn'], [700, -420, 40, 28, -30, 'wheat']];
