/* =====================================================================
   Co-optex Unity Mall — scene, hotspot and route settings
   ---------------------------------------------------------------------
   Hotspot positions are percentages of the 16:9 video frame
   (x: 0 = left edge, 100 = right edge; y: 0 = top, 100 = bottom).
   To adjust them visually, open index.html?edit and drag the rings.
   side: where the name label sits — "right", "left", "above" or "below".
   Timestamps in comments refer to the original co-optext.mp4.
   ===================================================================== */

window.MALL = {

  /* Still views — the frame the visitor rests on at each destination */
  scenes: {
    aerial: {
      still: "aerial",                      // 0:00.0
      title: "Co-optex Unity Mall",
      location: "Co-optex Campus · Pantheon Road · Chennai",
      isStart: true,
      hotspots: [
        { id: "enter", x: 41.5, y: 69, label: "Enter Mall", route: "aerial>atrium" }
      ]
    },

    atrium: {
      still: "atrium",                      // 0:18.6 (identical to 0:30.5)
      floor: "ground",
      title: "Main Atrium",
      location: "Ground Floor · Central Court",
      hotspots: [
        { id: "cooptex",   x: 17,  y: 55, label: "Co-optex Showroom",   route: "atrium>cooptex", side: "right" },
        { id: "state",     x: 91,  y: 60, label: "State Pavillion Shop", route: "atrium>state", side: "left" },
        { id: "escalator", x: 77,  y: 66, label: "Escalator · First Floor", route: "atrium>firstfloor", side: "below" },
        { id: "entrance",  x: 50,  y: 82, label: "Main Entrance", route: "atrium>entrance", behind: true, side: "above" }
      ]
    },

    entrance: {
      still: "entrance",                    // 0:09.0
      floor: "ground",
      title: "Main Entrance",
      location: "Ground Floor · Entrance Portico",
      back: "entrance>atrium",
      hotspots: [
        { id: "doors", x: 50, y: 56, label: "Enter Atrium", route: "entrance>atrium" }
      ]
    },

    cooptex: {
      still: "cooptex",                     // 0:27.5 — end of the shopfront hold
      floor: "ground",
      title: "Co-optex Showroom",
      location: "Ground Floor · Left Wing",
      back: "cooptex>atrium",
      hotspots: []
    },

    state: {
      still: "state",                       // 0:41.0 — end of the shopfront hold
      floor: "ground",
      title: "State Pavillion Shop",
      location: "Ground Floor · Right Wing",
      back: "state>atrium",
      hotspots: []
    },

    firstfloor: {
      still: "firstfloor-main",             // "1st floor.png" — your first-floor image
      floor: "first",
      title: "First Floor",
      location: "Level 1 · Central Atrium",
      back: "firstfloor>atrium",
      hotspots: [
        // TRENDS shopfront (left side), on the glass below its sign
        { id: "trends", x: 10, y: 56, label: "TRENDS", route: "firstfloor>trends", side: "right" },
        // Kanchipuram shopfront (right side), on the glass below its sign
        { id: "kanchipuram", x: 92, y: 62, label: "Kanchipuram", route: "firstfloor>kanchipuram", side: "left" }
      ]
    },

    secondfloor: {
      still: "secondfloor-main",            // "2nd floor.png"
      floor: "second",
      title: "Second Floor",
      location: "Level 2 · Central Atrium",
      back: "secondfloor>atrium",
      hotspots: [
        // Tirunelveli shopfront (right side), on the glass below its sign
        { id: "tirunelveli", x: 94, y: 62, label: "Tirunelveli Shop", route: "secondfloor>tirunelveli", side: "left" }
      ]
    },

    tirunelveli: {
      still: "tirunelveli",                 // last frame of "2nd flor video.mp4"
      floor: "second",
      title: "Tirunelveli Shop",
      location: "Second Floor · Right Wing",
      back: "tirunelveli>secondfloor",
      backLabel: "Back to Second Floor",
      hotspots: []
    },

    thirdfloor: {
      still: "thirdfloor-main",             // "3rd floor .png"
      floor: "third",
      title: "Third Floor",
      location: "Level 3 · Central Atrium",
      back: "thirdfloor>atrium",
      hotspots: []                          // shop videos not provided yet
    },

    trends: {
      still: "trends",                      // last frame of "floor 1 and the lef side shop.mp4"
      floor: "first",
      title: "TRENDS",
      location: "First Floor · Left Wing",
      back: "trends>firstfloor",
      backLabel: "Back to First Floor",
      hotspots: []
    },

    kanchipuram: {
      still: "kanchipuram",                 // last frame of "floor shope 1st shope showing.mp4"
      floor: "first",
      title: "Kanchipuram",
      location: "First Floor · Right Wing",
      back: "kanchipuram>firstfloor",
      backLabel: "Back to First Floor",
      hotspots: []
    }
  },

  /* Full-quality files used on large screens when they are not the usual .jpg */
  stillFiles: {
    "firstfloor-main":  { "1080": "assets/img/firstfloor-main.png" },   // copy of "1st floor.png"
    "secondfloor-main": { "1080": "assets/img/secondfloor-main.png" },  // copy of "2nd floor.png"
    "thirdfloor-main":  { "1080": "assets/img/thirdfloor-main.png" }    // copy of "3rd floor .png"
  },

  /* Floor selector — each floor opens its main view.
     A floor with soon: true shows "Coming soon" and never navigates.   */
  floors: [
    { id: "ground", label: "Ground Floor", scene: "atrium" },
    { id: "first",  label: "First Floor",  scene: "firstfloor" },
    { id: "second", label: "Second Floor", scene: "secondfloor" },
    { id: "third",  label: "Third Floor",  scene: "thirdfloor" }
  ],

  /* Routes — how the camera travels between still views
     type "clip":     lean toward the hotspot, then play the clip
     type "dissolve": dissolve into the clip's first frame, then play
     type "zoomout":  cinematic dissolve + zoom-out, no footage
     labelAt:         seconds into the clip when the destination name
                      fades in (the moment the shopfront is reached)   */
  routes: {
    "aerial>atrium":     { type: "clip", clip: "enter",        start: 0,   to: "atrium" },              // 0:00 → 0:18.6
    "atrium>cooptex":    { type: "clip", clip: "to-cooptex",   to: "cooptex", labelAt: 2.4 },          // 0:18.6 → 0:27.5 (shopfront from 0:21)
    "cooptex>atrium":    { type: "clip", clip: "cooptex-back", to: "atrium" },                          // 0:27.5 → 0:30.5 (original dissolve)
    "atrium>state":      { type: "clip", clip: "to-state",     to: "state", labelAt: 4.5 },            // 0:30.5 → 0:41.0 (shopfront from 0:35)
    "state>atrium":      { type: "clip", clip: "state-back",   to: "atrium", rate: 1.25 },             // reverse of 0:41.0 → 0:30.5
    "atrium>firstfloor": { type: "dissolve", clip: "escalator", to: "firstfloor", endDissolve: 1.6 },  // dissolve → 0:41.0 → 0:54.83, then into the first-floor image
    "firstfloor>atrium": { type: "zoomout", to: "atrium" },
    "secondfloor>atrium": { type: "zoomout", to: "atrium" },
    "thirdfloor>atrium":  { type: "zoomout", to: "atrium" },                                            // no reversed escalator footage
    "firstfloor>kanchipuram": { type: "clip", clip: "kanchipuram", to: "kanchipuram", labelAt: 2.0 },  // "floor shope 1st shope showing.mp4" (4 s)
    "firstfloor>trends":      { type: "clip", clip: "trends", to: "trends", labelAt: 2.0 },            // "floor 1 and the lef side shop.mp4" (4 s)
    "trends>firstfloor":      { type: "clip", clip: "trends-back", to: "firstfloor", endDissolve: 0.9 },      // same video in reverse
    "kanchipuram>firstfloor": { type: "clip", clip: "kanchipuram-back", to: "firstfloor", endDissolve: 0.9 }, // same video in reverse
    "secondfloor>tirunelveli": { type: "clip", clip: "tirunelveli", to: "tirunelveli", labelAt: 2.0 },    // "2nd flor video.mp4" (4 s)
    "tirunelveli>secondfloor": { type: "clip", clip: "tirunelveli-back", to: "secondfloor", endDissolve: 0.9 }, // same video in reverse
    "atrium>entrance":   { type: "clip", clip: "to-entrance",  to: "entrance" },                       // reverse of 0:09.0 → 0:18.6
    "entrance>atrium":   { type: "clip", clip: "enter",        start: 9.0, to: "atrium" }              // 0:09.0 → 0:18.6
  }
};
