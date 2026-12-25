// The fun numbers, colors and words of Rain Department, in one place.
// Change values, never delete keys. REMIX.md explains what each one does.
// Distances are metres, times are seconds, colors are 0xRRGGBB.
// A pair such as [2, 3] means: at least 2, plus a random amount of up to 3.
export const REMIX = {
  player: {
    walkSpeed: 1.58, // metres a second. 1 to 4
    runSpeed: 2.88, // metres a second with Shift or a far pull of the thumb. 2 to 6
    eyeHeight: 1.22, // metres above the floor; the desks are 0.76 high, the walls 2. 0.9 to 1.6
    torchColor: 0xffefdb, // the lamp on the camera
    torchStrength: 2.03, // until the power fails. 0 to 8
    torchStrengthNight: 1.48, // with night vision on, after the power failed. 0.3 to 5
    gloveColor: 0x3d3832, // the hand that takes the phone
    sleeveColor: 0x253240,
  },

  // What crosses the aisles.
  crawler: {
    bodyColor: 0x535557,
    faceColor: 0x92958b, // head and palms
    jointColor: 0x171819, // neck and elbows
    lightColor: 0xb8daff, // the faint light that travels with it
    lightStrength: 0.94, // 0 to 4. Higher is easier to see and less scary
    firstSpeed: 3.8, // metres a second, the first time the player looks left. 2 to 6
    crossingSpeed: 4.1, // metres a second, across the aisle after the call. 3 to 6
    crossingSeconds: 2.23, // keep crossingSpeed x crossingSeconds near 9.1. 1.5 to 3
    glimpseSpeed: 3.5, // metres a second at the edge of the view. 1.5 to 6
    firstGlimpse: [2, 3], // metres the player walks before the first glimpse. 0 to 20
    nextGlimpse: [9, 15], // metres walked between later glimpses. 1 to 40
  },

  // Who sits in the chair at D6 or D8 when the player comes up from behind.
  sitter: {
    waitSeconds: 30, // after the power cut, before it can appear. 5 to 60
    suitColor: 0x262b33,
    clothColor: 0x454b51, // collar and cuffs
    skinColor: 0xb9b5a6, // face and hands
    darkColor: 0x151618, // back of the head and shoes
  },

  phone: {
    ringEvery: 3.7, // seconds from one ring to the next. 2 to 10
    ringSeconds: 1.21, // how long one ring lasts; less than ringEvery. 0.3 to 3
    ringTones: [442, 481], // the two pitches of the bell, in hertz. 200 to 1200
    lightColor: 0xff6a27, // the blink on the desk while it rings
  },

  storm: {
    drops: 2950, // raindrops over D7. 300 to 6000 (more is slower on phones)
    streams: 32, // trickles over the edge of the desk. 0 to 60
    firstLightning: [2.1, 2], // seconds from loading. 1 to 20
    nextLightning: [7, 13], // seconds between strikes. 2 to 40
    hitsMonitor: 0.36, // share of strikes that reach the monitor. 0 to 1
    boltColor: [5, 8, 15], // red, green, blue of the bolt; above 1 glows. 0 to 20 each
    cloudLight: 0xc9e2f5, // the light that falls from the cloud on desk D7
  },

  power: {
    firstFlicker: [8, 12], // seconds until a ceiling lamp drops out. 2 to 40
    nextFlicker: [16, 24], // seconds between dropouts. 4 to 60
    flickerSeconds: [3, 6], // how long the lamp stays dark. 0.5 to 15
    endAfterReading: 5, // seconds to read the last line before the hunt. 3 to 15
  },

  office: {
    fogColor: 0x050810, // the dark at the end of the aisles
    fogDensity: 0.129, // 0.03 sees across the room, 0.3 hardly past a desk
    lampColor: 0xc6e6ff, // the ceiling lamps
    wallColor: 0x6b7878, // the two walls at the ends of the aisles
    sideWallColor: 0x687275,
    partitionColors: [0x414a50, 0x454843, 0x39434e], // the cloth between the desks
    chairColors: [0x653733, 0x314d70, 0x263333, 0x656153], // D7 has the second one
    deskColor: 0x737e7b,
    folderColor: 0xcf9036, // file 0614
  },

  sound: {
    rainLow: 0.086, // loudness of the rumble. 0 to 0.3
    rainHigh: 0.017, // loudness of the hiss. 0 to 0.1
    ring: 0.017, // loudness of the bell. 0 to 0.1
    dread: 0.009, // loudness of the tone while the crawler is in sight. 0 to 0.05
    dreadTones: [1413, 1425, 2117], // its pitches, in hertz. 60 to 4000
  },

  // The title and the first page are in index.html.
  texts: {
    goPhone: "Answer the phone at D7",
    answer: "ANSWER PHONE",
    voice: "“I can hear you.”", // the caller
    warning: "“Behind you. By the floor.”",
    goFile: "Find file 0614 in Archives",
    takeFile: "TAKE FILE 0614",
    goDesk: "Take file 0614 to desk D8",
    openFile: "OPEN FILE 0614",
    lost: "UNIT 0614   /   SIGNAL LOST",
    lookAway: "LOOK AWAY",
    aisle: "Look down the aisle",
    returnPhone: "Cut the line at D7",
    disconnect: "CUT THE LINE",
    lastLine: "UNIT 0614   /   REPORTED MISSING   /   01:27",
    ending:
      "Unit 0614 was reported missing at 01:27. You were wearing the camera.",
  },
};
