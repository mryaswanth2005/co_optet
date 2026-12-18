CO-OPTEX UNITY MALL — INTERACTIVE WALKTHROUGH
=============================================

HOW TO OPEN
  Double-click index.html. It opens in your browser (Chrome, Edge, Safari or
  Firefox). It works offline. No installation or server is needed.
  Keep the folder structure exactly as it is.

HOW IT WORKS
  Aerial view  -> "Enter Mall"           plays 0:00 - 0:18.6 into the atrium
  Main Atrium  -> Co-optex Showroom      plays 0:18.6 - 0:27.5 (shopfront 0:21 - 0:27.5)
               -> State Pavillion Shop   plays 0:30.5 - 0:41.0 (shopfront 0:35 - 0:41)
               -> Escalator . First Floor dissolve, then the ride 0:41.0 - 0:54.8
               -> Main Entrance          your footage 0:09 - 0:18.6 played in reverse
  First Floor  -> your "1st floor.png" image (slow cinematic push-in)
               -> TRENDS (left side) plays "floor 1 and the lef side shop.mp4"
                  then holds its last frame. "Back to First Floor" plays it in
                  reverse and settles back on the image.
               -> Kanchipuram (right side) plays "floor shope 1st shope showing.mp4"
                  then holds its last frame. "Back to First Floor" plays the same
                  video in reverse and settles back on the image.
  Back to Atrium (button, or the Esc key):
    Co-optex      -> plays your original dissolve 0:27.5 - 0:30.5
    State Pav.    -> plays 0:30.5 - 0:41.0 in reverse (smooth backward arc)
    First Floor   -> cinematic dissolve + zoom-out (no reversed escalator)
    Main Entrance -> plays 0:09 - 0:18.6 forward

  Clips are cut from co-optext.mp4 without changing the picture.
  The original video file is not used or modified by the website.

FLOOR SELECTOR
  A floating Ground / First / Second / Third selector sits at the bottom
  centre whenever you are inside the mall. It hides during camera moves.
  Any floor can be opened directly from any other floor.
    Ground Floor -> the Main Atrium (from a ground-floor shop it returns to
                    the atrium)
    First Floor  -> "1st floor.png", with the TRENDS and Kanchipuram shops
    Second Floor -> "2nd floor.png", with the Tirunelveli Shop (right side):
                    plays "2nd flor video.mp4", holds its last frame;
                    "Back to Second Floor" plays it in reverse
    Third Floor  -> "3rd floor .png" (no shop rings yet: no shop videos given)
  Going up, the view dissolves upward; going down, it dissolves downward.
  The escalator ride from the atrium ends with a dissolve into the
  first-floor image. The floors and which view each opens are set in
  js/scenes.js ("floors"). To add shops on the second or third floor later,
  add hotspots and routes there in the same way as the first floor.

FULL-SCREEN LAYOUT
  The video always fills the whole screen, edge to edge, in its true
  proportions (never stretched). On screens that are not 16:9, the overflow
  is trimmed evenly from the edges. Any ring whose spot falls outside the
  visible area is nudged just inside the edge, so it stays clickable.

AMBIENT MOTION
  Every view (videos, still frames and the floor images) sits on one shared
  motion layer, so the gold rings always move with their shops.
    Mouse   - the view shifts very slightly against the pointer, with a
              whisper of depth tilt, and eases back when the mouse leaves.
    Wheel   - scrolling gives a gentle zoom, a slight vertical drift and a
              small sideways drift by direction, then settles back. Scrolling
              is never blocked and never changes video playback.
    Touch   - dragging shifts the view gently and it settles on release.
    Still views also have a very slow push-in.
  All movement stays inside a 2% safety margin, so no picture edge shows.
  Strength is set by LIM and BASE in js/app.js (search "ambient motion").
  Visitors with "reduce motion" turned on in their device settings get no
  ambient motion.

QUALITY
  Large screens get 1080p, phones and tablets get 720p automatically.
  Force one by adding ?q=1080 or ?q=720 to the address.

MOVING THE GOLD RINGS (hotspot editor)
  1. Open index.html?edit   (to start on another view: index.html?edit&scene=atrium)
  2. Drag a ring to its new position. Double-click a ring to travel through it.
  3. Click "Copy scene JSON" and paste the values into js/scenes.js.
  Positions are percentages of the video frame, so they stay accurate on
  every screen size.

CHANGING NAMES OR LOCATIONS
  Edit the title / location / label text in js/scenes.js.

FOLDERS
  index.html            the page
  css/style.css         look and layout
  js/scenes.js          destinations, hotspot positions, routes and timestamps
  js/app.js             navigation and transition engine
  js/gsap.min.js        animation library (GSAP, bundled for offline use)
  assets/video/         the clips, at 1080p and 720p
  assets/img/           full-quality still frames for each destination
                        (firstfloor-main.png, secondfloor-main.png and
                        thirdfloor-main.png are unchanged copies of
                        "1st floor.png", "2nd floor.png" and "3rd floor .png")
  assets/video/kanchipuram-1080.mp4 is an unchanged copy of
                        "floor shope 1st shope showing.mp4", and trends-1080.mp4
                        of "floor 1 and the lef side shop.mp4"
  assets/fonts/         Montserrat and Inter (bundled)

PUBLISHING ONLINE
  Upload the whole folder to any web host (for example Netlify, Vercel,
  GitHub Pages or your own server). No build step is needed.

NOTES
  - Your video's audio track is silent, so the site has no sound.
  - Portrait phones show a "Rotate your phone" prompt. It hides itself when
    the phone is turned to landscape.
  - The three cormorant-garamond font files left in assets/fonts are no
    longer used and can be deleted.
  - The last frame of co-optext.mp4 is black, so the first-floor view uses the
    last real frame (0:54.83).
