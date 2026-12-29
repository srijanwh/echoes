# Echoes

A murder mystery played in AR, in the browser. Static site: three.js, WebXR, no build step.

- `/`: join the race and see where to go next. The race server's address is in `js/race.js`
- `/organiser.html`: start the race, watch the teams and write the stickers
- `/lobby.html`: the discovery, 9:40 pm (AR in Chrome on Android and Safari on iPhone, 3D everywhere else)
- `/storefront.html`: the last sighting, 9:10 pm (AR in Chrome on Android and Safari on iPhone, 3D everywhere else)
- `/office.html`: the quarrel, 7:45 pm (AR in Chrome on Android and Safari on iPhone, 3D everywhere else)
- `/dinner.html`: the dinner, 9:15 pm (AR in Chrome on Android and Safari on iPhone, 3D everywhere else)
- `/washroom.html`: the mirror, 9:30 pm (AR in Chrome on Android and Safari on iPhone, 3D everywhere else)

Run it locally with `python -m http.server 8123` in this folder.

Character models are made with [MakeHuman](http://www.makehumancommunity.org/) assets (CC0).

AR on iPhone (iOS 16.4 or newer) uses the 8th Wall engine by Niantic Spatial, Inc., version 1.0.0, unmodified, in `vendor/8thwall`. © 2026 Niantic Spatial, Inc. It is used under [its own licence](vendor/8thwall/LICENSE), without warranty of any kind, and is not covered by any licence of this project. `js/iphone-ar.js` connects it to the scenes; other devices never download it.
