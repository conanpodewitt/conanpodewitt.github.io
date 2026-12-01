# Agent reference — conanpodewitt.github.io

Conan Po Dewitt’s personal website runs as static files on GitHub Pages at `conanpodewitt.com`. Work on `dev`. Pages uses `main`. No build step, npm, runtime CDN, analytics or auto-loaded embeds. Keep this reference current when project behaviour changes.

Address the owner as Conan. Po is his middle name.

## Desktop

- `index.html` contains the system bar, five application launchers, one foreground window, taskbar and a readable introductory card with a résumé link. The card and PDF work with JavaScript disabled.
- `static/css/desktop.css` owns the complete interface. The local pixel-art wallpaper is `static/images/perth-skyline.png`. ImageGen adapted [Perth skyline 2024](https://commons.wikimedia.org/wiki/File:Perth_skyline_2024.jpg) by GenericWikiUser1 (CC0), keeping the photographed skyline and changing the light to dusk. Hand-drawn 22px launcher sprites live in `static/images/desk-icons/`. The portrait is `static/images/face.png`. The narrow layout moves files above the window and crops the landscape.
- `src/desktop.js` owns window state. Each open file keeps its content, scroll offset and dragged position while switching or minimised. Closing clears that file’s state. Escape minimises the foreground file. Taskbar buttons restore files. The clock uses Australia/Perth.
- Work history, education and skills live in `src/resumeContent.js`. Keep professional details factual. The MPE ended in November 2025. Keep phone numbers off the web page. The PDF at `static/files/conanpodewitt.pdf` can differ. Contact email is `conanpodewitt@gmail.com`.
- Profile and PDF links open on user action with `noopener noreferrer`. The desktop itself has no WebGL requirement.

## Models inside entries

Each file renders its pixel illustrations in place. Read me leads with work experience and then introduces the Pioneer project. Work log roles use model IDs from the résumé content. Project lab documents the Pioneer, matrix multiplication and ensemble-learning projects. Work log and Project lab both call skillsSection(), using the same skill destinations in src/resumeContent.js. The Rocket internship describes intensive NextGen academy training. Education has a turning textbook and Address book has a rotary telephone. Launcher text supplies window and taskbar titles. Skill buttons focus and scroll to their configured entry, opening its disclosure first. Systems programming skills link to the OpenMP/MPI matrix multiplier in Project lab. These are illustrative objects.

`src/illustrations.js` shares one low-resolution WebGL renderer among visible `desk-model` elements. Their independent canvases animate automatically at up to 18 fps and support drag and focused arrow-key rotation. Offscreen, detached and background-tab illustrations do not consume animation frames. Desktop copy and links work independently of WebGL. Closing an app releases its model geometry; minimising or switching apps preserves it. Model geometry lives in `src/hardware.js`.

The import map points to vendored Three.js r185.1. Keep `three.module.js` beside `three.core.js`; OrbitControls imports the bare `three` specifier. `static/vendor/` is committed. The .gitignore entry for `/vendor` only covers the repository root. The old Bootswatch CSS, fonts and pioneer image are not loaded.

## Preview and verification

Serve the repository root with `python3 -m http.server 8000`. ES modules require HTTP. Conan often leaves this server running. Check port 8000 first and reuse the server when it serves this tree. Test file switching, minimise/restore, closing and keyboard focus at wide and narrow sizes. Verify reading and scrolling on a narrow screen. Verify the optional model separately; headless Chrome requires software WebGL such as SwiftShader to render it.
