// Everything anybody says, in the order it stands in the voice script. Each block is one sound file, named after its key, with the lines one after the other.
// The words are shown on screen in the tutorial. For scavs they are only there so that the files can be cut and checked.
export const SCRIPT = {
  // ---------- the tutorial in the garage ----------
  dot: {v: 'dot', g: {
    garage: ["So you're the new driver. I'm Dot. That's your RV, and I'll show you around before you wreck it.",
      "This is you. What you wear, what's in your hands, and what's in your pockets. If you die out there, all of it is gone.",
      "Over here is your stash. It never leaves the garage, so nobody can take it from you.",
      "And this is the RV's storage. Ammo, bandages, food. It rides along, and it only comes home if the RV does.",
      "Drag things to move them. Shift and click sends them across, and a right click shows you everything else you can do.",
      "Now the RV. A ram on the front, armor, guns on the roof, a longer body. Pick a spot, then build what fits there.",
      "If it doesn't come back, it's gone, with everything bolted onto it. But I always have an old one you can take for free.",
      "This is the workshop. Build a station, and it makes things for you. Ammo, medicine, attachments, armor. The better ones need machine parts that you have to go out and find.",
      "Running out of room? Build more of it here. Gun racks, parts bins, even a fridge.",
      "Five of us trade with you. I do parts. Boone does guns. Winnie keeps you alive. Static has electronics, and Pell buys anything.",
      "We have jobs, too. They pay cash and trust, and the more we trust you, the better the stuff we bring out from the back.",
      "See the Track button? Press it, and whatever that job still needs gets a yellow mark out there. Track an upgrade, and you'll see a green wrench.",
      "Broke? Boone has a free kit for you before every trip. A pistol, some bandages, and clothes that almost match.",
      "That's all of it. Press Go when you're ready. Take it alone, or start a lobby and bring friends. And try to bring my RV back."],
    home: ["You made it back! Sell what you don't need, hand in your jobs, and patch up that RV before you go again."],
    dead: ["You look terrible. What you had on you is gone, but you're standing. Get Boone's free kit, and go again."],
    job: ["That's the stuff. Here's your money. Don't spend it all on hats."],
    // new lines only ever go at the end: the recordings are counted
    world: ["One more thing. The county doesn't stop when you leave it. Day, night, rain, it all keeps going, and so does everybody in there. Get out, sort your loot, and drive back into the same place whenever you like."],
    county: ["It's still going on without you, by the way. Go back in and you'll get another road, far from everybody else. Your old marks are gone, and whatever you emptied fills up again once it's been quiet for a while."]
  }},
  boone: {v: 'boone', g: {hello: ["Sergeant Boone. Guns, ammo, armor. Point the loud end away from me, and we'll get along."], job: ["Job's done. Good work. Don't let it go to your head."]}},
  winnie: {v: 'winnie', g: {hello: ["I'm Winnie. I was a nurse before all this. I still am, but now I charge."], job: ["Thank you. Somebody gets to keep their leg tonight."]}},
  pell: {v: 'pell', g: {hello: ["Lucky Pell, at your service. You find it, I buy it, and neither of us remembers where it came from."], job: ["Beautiful. A pleasure doing business, as always."]}},
  static: {v: 'static', g: {hello: ["Hey. I'm Static. I listen to everything out there, so you don't have to guess. Mostly."], job: ["Got it. That's perfect. I'd shake your hand, but, you know. Hands."]}},
  // ---------- and on the radio, the first time out ----------
  'static-radio': {v: 'static', radio: 1, g: {
    start: ["Radio check. It's Static. I'm in your ear for this one. Press M for your map. The green marks are your ways out."],
    drive: ["The closer you get to the fort in the middle, the better the loot. And the worse the people."],
    place: ["There's a place coming up. You can drive in through the main gate, if you get past the guards. Or park, and look for a hole in the fence."],
    foot: ["You're on foot. Press F to search things, and Tab to see what you're carrying."],
    scav: ["Scavs, close by. Press C to crouch. They'll have a much harder time seeing you."],
    loud: ["That was loud. One shot wakes up the whole place, so don't stand still."],
    hurt: ["You're hit. Press H to patch yourself up."],
    loot: ["Good find. Whatever you want to keep, put it in the RV. Stand next to it and press Tab."],
    mark: ["See that mark? That's one of the things you're looking for."],
    crew: ["Heads up, there's another RV near you. They're after the same things you are. And they shoot."],
    rv: ["Your RV is taking a beating. Stand next to it with a welder and hold F, or just get it out of there."],
    dark: ["It's getting dark. You'll see less, but so will they. L is your flashlight."],
    enough: ["That's plenty for a first trip. Nobody's going to blame you if you leave now."],
    exit: ["That's one of your ways out. Drive in, stop, and hold it there for five seconds. Then you're home."],
    back: ["Welcome back. Same county, and it kept going while you were home. I wiped your map, and your ways out have changed. Press M and have a look."],
    rain: ["That rain is good for you. They don't hear as well, and they don't see as far. Neither do you."],
    fog: ["Fog's rolling in. Nobody sees far in this. Get close, or get out."],
    dawn: ["Sun's coming up. Whatever you were hiding in, it's about to go away."],
    siren: ["That siren carries a long way. More of them are coming from outside, and every crew that hears it will want a look."],
    again: ["Careful. You cleaned that place out, but it's been quiet for a while. They move back in."]
  }},
  // ---------- scavs ----------
  'rusty-quiet': {v: 'rusty', g: {
    muse: ["Forty years I paid rent. Look at me now. Whole county to myself.", "My knees say rain. My knees are usually right.", "Used to be a good diner on this road. Best pie you ever had.", "Somebody took my chair. I liked that chair.", "Beans again. Beans yesterday, beans tomorrow.", "Quiet night. I don't trust a quiet night."],
    ask: ["You ever think about just walking out of here?", "What'd you do, before all this?", "You hear them engines last night?"], reply: ["Son, I stopped asking that a long time ago.", "Reckon so.", "Don't know. Don't much care, either."],
    hear: ["Hold up. You hear that?", "Somebody's out there. I can feel it.", "That weren't no raccoon."], calm: ["Ah, it's nothing. Getting old, is all.", "False alarm. Back to my beans."],
    lost: ["Where'd he run off to?", "He's around here somewhere. They always are.", "Eyes open. He didn't just vanish."], kill: ["Told you to go home.", "Rest easy. Somebody check his pockets."], ambush: ["Evening, neighbor."]
  }},
  'rusty-loud': {v: 'rusty', g: {
    spot: ["There! Over there! I ain't blind yet!", "Well, look who came to supper!", "Hey! This here's private property!", "We got company, boys!"], rv: ["Big old RV, coming right at us!", "That's a nice rig! Be a shame to put holes in it!"],
    fight: ["Come on out! I ain't got all day!", "I been shooting since before you was born!", "Stand still, would you?", "You picked the wrong porch, friend!", "Go on home! Ain't nothing here for you!", "Keep hiding! I can wait!"],
    reload: ["Hold on, hold on! Reloading!", "Where'd I put them shells?"], hurt: ["Argh! Not the knee!", "Oh, that smarts!", "I'm hit! Son of a gun, I'm hit!"], friend: ["Aw, no! Not him! He owed me money!", "They got one of ours!"], alarm: ["Hit the horn! Wake everybody up!"], fire: ["I'm burning! I'm burning up!"]
  }},
  'twitch-quiet': {v: 'twitch', g: {
    muse: ["Okay. Okay. Nobody's out there. Nobody's ever out there.", "I counted the bullets twice. Then I lost count. So that's great.", "If I don't sleep, nobody can sneak up on me. That's just science.", "Was that tree always there? That tree was not always there.", "Six coffees. Six is fine. Six is normal.", "Left, right, behind. Left, right, behind."],
    ask: ["Hey. Hey. Do you think they can smell us?", "How many did you see? Because I saw, like, forty.", "If we ran, like, right now, how far would we get?"], reply: ["What? No. Why? What did you hear?", "Please don't say that out loud.", "Yeah. Sure. Totally. I don't know."],
    hear: ["What was that? What was that?", "No, no, no. That was a footstep.", "Did you hear it? Tell me you heard it."], calm: ["False alarm. Everybody breathe out. I'm breathing."],
    lost: ["Where is he? Where did he go?", "He's behind us. He's definitely behind us.", "That's so much worse."], kill: ["I did it? I did it.", "Is he dead? Somebody poke him."], ambush: ["Don't move!"]
  }},
  'twitch-loud': {v: 'twitch', g: {
    spot: ["There! There, there, there!", "I knew it! I told you! I told everybody!", "He's right there! He's right there!", "Contact! Is that what we say? Contact!"], rv: ["That's an RV! That is a whole RV!", "Why is it so big? Why is it so loud?"],
    fight: ["Go away! Just go away!", "I'm shooting! I'm shooting!", "Stop moving! Why do you keep moving?", "I didn't even want to be here!", "Did I get him? I think I got him! I didn't get him!", "Cover me! Somebody! Anybody!"],
    reload: ["Reloading! Don't shoot me! Reloading!", "Come on, come on, go in!"], hurt: ["Ow! Ow! That's blood! That's my blood!", "I'm hit! I knew this would happen!", "Not again!"], friend: ["They're dead! Oh man, they're dead!", "We're down one! We're down one!"], alarm: ["Alarm! Alarm! Push the thing!"], fire: ["Fire! I'm on fire! Fire!"]
  }},
  'deb-quiet': {v: 'deb', g: {
    muse: ["Nobody does the dishes. End of the world, and nobody does the dishes.", "I had a dentist appointment the day it all went down. Silver lining.", "One more person asks me what's for dinner, and I'm shooting somebody.", "Twelve cans, nine people. Do the math.", "I should have gone to my sister's.", "This fence has a hole in it. I said it had a hole in it."],
    ask: ["Who left the gate open? Was it you?", "You planning on doing any work today?", "When's the last time you slept?"], reply: ["Ask me again, and see what happens.", "Not now.", "Do I look like the front desk?"],
    hear: ["Quiet. Everybody, quiet.", "Somebody's here. And it isn't one of mine.", "I heard something. Go and look."], calm: ["Nothing. Get back to work.", "Raccoons. Again."],
    lost: ["Where is he? Somebody use their eyes.", "He's hiding. Check behind everything.", "Nobody relaxes until I see a body."], kill: ["And stay down.", "Take his boots. He won't need them."], ambush: ["Looking for something?"]
  }},
  'deb-loud': {v: 'deb', g: {
    spot: ["You! Yes, you! Drop it!", "We've got a thief!", "There's one! Right there!", "Wrong camp, sweetheart!"], rv: ["RV, coming in! Get up, all of you!", "Nobody parks here! Nobody!"],
    fight: ["Spread out! Don't bunch up!", "I will bury you in the garden!", "Somebody get around him! Do I have to do everything?", "Don't waste ammo! Aim!", "You come into my home? My home?", "Keep him there! Keep him pinned!"],
    reload: ["Reloading! Somebody look useful!", "I'm out! Cover me!"], hurt: ["Oh, now I'm angry!", "I'm hit! Keep shooting!", "You'll pay for that jacket!"], friend: ["They killed one of my people!", "Man down! Close the gap!"], alarm: ["Sound the horn! Everybody up!"], fire: ["Put it out! Put me out!"]
  }},
  'junior-quiet': {v: 'junior', g: {
    muse: ["I found a hat today. It's a good hat.", "One potato, two potato, three potato. I'm hungry.", "I named the dog Steve. There's no dog. But if there was.", "They said guard the door. So I'm guarding the door.", "I saw a deer. It looked at me. I think we're friends.", "La la la. La la. I don't know the rest."],
    ask: ["Can I have your beans?", "Do you think I'd make a good sheriff?", "What's two times a hundred?"], reply: ["Okay!", "I don't get it.", "My mom used to say that."],
    hear: ["Huh? Who said that?", "Is somebody playing hide and seek?", "Hello? I have a gun. Just so you know."], calm: ["Nope. Nobody. Bye, nobody.", "I think it was my tummy."],
    lost: ["Where'd you go? Come back!", "He turned invisible.", "Olly olly oxen free!"], kill: ["I won!", "Sorry. You started it."], ambush: ["Surprise!"]
  }},
  'junior-loud': {v: 'junior', g: {
    spot: ["I found one! I found one!", "Hey! You're not supposed to be here!", "That's him! That's the guy!", "Oh boy! Oh boy! Fighting time!"], rv: ["Wow! Big car! Big car!", "Can we keep it? I want to keep it!"],
    fight: ["This is so loud!", "I'm helping!", "Come here! I just want to hit you!", "You're really good at this!", "Stop hiding! That's cheating!", "Bang! Bang! Bang!"],
    reload: ["Wait, wait! I have to put more in!", "It stopped working! Oh. It's empty."], hurt: ["Ow! Hey! That hurt!", "That wasn't nice!", "I'm leaking!"], friend: ["He fell down! Hey! Get up!", "You broke my friend!"], alarm: ["Push the loud button! I want to push it!"], fire: ["Hot! Hot! Hot! Hot!"]
  }},
  'sarge-quiet': {v: 'sarge', g: {
    muse: ["Post four. All clear. Same as the last nine hundred nights.", "The army left. I didn't get the memo.", "Somebody polish that rifle. Inspection's never coming, but still.", "Fort Harlan. Population, us.", "I still make my bunk every morning. Don't ask me why.", "Check your corners. Then check them again."],
    ask: ["When did you last clean that weapon?", "Who's got the gate tonight?", "You hear anything on the radio?"], reply: ["Negative.", "That's above my pay grade.", "Cut the chatter. Eyes out."],
    hear: ["Movement. Hold your fire.", "I heard something. Stay sharp.", "Who goes there?"], calm: ["All clear. Stand easy.", "No contact. Back to your posts."],
    lost: ["Lost sight of him. Sweep the area.", "He's gone to ground. Check the buildings.", "Hold here. Let him come to us."], kill: ["Target down.", "Threat's gone. Strip the body."], ambush: ["Wrong door."]
  }},
  'sarge-loud': {v: 'sarge', g: {
    spot: ["Contact! Contact!", "Intruder inside the wire!", "Eyes on one hostile!", "Target in sight! Engaging!"], rv: ["Vehicle coming at the gate!", "Heavy vehicle! Aim for the tires!"],
    fight: ["Suppressing!", "Push up! Push up!", "Hold the line!", "You're outgunned, civilian!", "Pin him down! Get around him!", "Short bursts! Make them count!"],
    reload: ["Changing mags!", "Reloading! Cover!"], hurt: ["I'm hit! Still in it!", "Taking fire!", "Just a scratch! Keep moving!"], friend: ["Man down! Man down!", "We lost one! Make it cost them!"], alarm: ["Sound the alarm! All hands!"], fire: ["I'm on fire! Get it off me!"]
  }},
  brick: {v: 'brick', g: {
    muse: ["Metal. I need more metal.", "Too many people.", "I am hungry."], hear: ["Who is there?", "I hear small feet."], spot: ["Mine.", "Little thief.", "You should not be here."], rv: ["Big toy."],
    fight: ["I do not run.", "Hit me again.", "Is that all?", "You will get tired. I will not.", "Stop hiding.", "That tickles."], reload: ["Wait."], hurt: ["Hmm.", "Now I am awake."], lost: ["Come out, small one."], kill: ["Quiet now.", "Next."]
  }},
  // ---------- the other RV crews ----------
  'mason-quiet': {v: 'mason', g: {loot: ["Check every drawer. Quick and quiet.", "Nothing but junk in here.", "That'll sell. Bag it."], hear: ["Hold. Somebody's close."], lost: ["Lost him. Watch the windows."], revive: ["I've got you. On your feet."], home: ["Bags are full. Back to the RV."], kill: ["One down. Check for more."]}},
  'mason-loud': {v: 'mason', g: {spot: ["Contact! That's another crew!", "Company! Weapons up!"], fight: ["Keep their heads down!", "Moving! Cover me!", "These ones can shoot!", "Push them off our loot!"], reload: ["Reloading!"], hurt: ["I'm hit! I'm all right!", "Taking hits over here!"], down: ["I'm down! Come and get me!"], friend: ["We lost one! Fall back to the RV!"], leave: ["Start it up! We're done here!"]}},
  'reyes-quiet': {v: 'reyes', g: {loot: ["Please let there be coffee. Please let there be coffee.", "Who keeps forty forks? Who needs forty forks?", "Ooh. Hello, beautiful."], hear: ["Shh. Footsteps."], lost: ["Where'd they go? I hate it when they go quiet."], revive: ["Not today. Up you get."], home: ["I can't carry any more. Let's go."], kill: ["That one's done."]}},
  'reyes-loud': {v: 'reyes', g: {spot: ["Heads up! We're not alone!", "Other crew! Light them up!"], fight: ["Hands off! We were here first!", "Keep shooting! I'm going around!", "You brought friends? Cute!", "Stay away from my RV!"], reload: ["I'm dry! Reloading!"], hurt: ["Ow! Rude!", "I'm bleeding! I'm fine! I'm bleeding!"], down: ["I'm down! Little help?"], friend: ["They dropped one of ours!"], leave: ["Everybody in! We're leaving!"]}}
};
// every line of a block in order, with the situation it belongs to
export const linesOf = f => Object.entries(SCRIPT[f].g).flatMap(([k, l]) => l.map((t, i) => ({k, i, t})));
// who says what when: {rusty: {spot: [[file, number], ...]}}
export const BOOK = (() => { const o = {}; for (const f in SCRIPT) { const b = o[SCRIPT[f].v] = o[SCRIPT[f].v] || {}; linesOf(f).forEach((l, n) => { const k = SCRIPT[f].radio ? 'radio:' + l.k : l.k; (b[k] = b[k] || []).push([f, n, l.t]); }); } return o; })();
