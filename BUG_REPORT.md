# QA issues

| Severity | Issue | Resolution |
| --- | --- | --- |
| High | Keyboard focus stayed on the tutorial checkbox after enabling it, so movement and jump were ignored. | The input manager now allows gameplay bindings on a focused checkbox while preserving Space to toggle it. |
| Medium | The result celebration displayed a large winner over the two regular-size athletes. | The result frame now uses a single animated winner and hides the regular-size sprites and ball. |
| Medium | The menu key art cropped part of the volleyball in the desktop stage. | Moved the cover image vertically to retain the ball while preserving the landscape crop. |
| QA | The CDP `touchEnd` command ends the browser's contact sequence. | The multi-touch test uses real three-contact input and real cancellation. It dispatches a single PointerEvent for the partial-release assertion. |
| High | The initial perfect contact zone was far inside the attack boundary. The earliest contact usually scored a normal smash before a perfectly timed contact could occur. | Moved the sweet spot to the front and upper reach of the swing, and checked real step entry against the timing window. Seeded Master games now produce perfect contacts. |
| Medium | Advancing a tutorial immediately reset the world and discarded the triggering gameplay event. Launcher input fields could show the previous drill's values. | Briefly keep the successful action on screen and refresh the launcher values as the next lesson loads. |
| High | The practice launcher toolbar overlapped movement and aim on the 844 × 390 touch layout. | Reserved stage height for practice tools and positioned touch groups at the safe-area edges of the viewport. |
| Low | WebKit logged an unsupported viewport metadata argument. | Removed the argument and kept viewport sizing in CSS. |
| Medium | Turning off the tutorial left its active launcher preset in place for the selected drill. | Save the configured launch on tutorial entry and restore it on exit. Full tutorial coverage and a custom-launch regression test pass. |
| Open | Headless tablet WebKit misses the 60 FPS target. | The latest production smoke measured 22 FPS. Isolating the visible Canvas improved the diagnostic run to roughly 58 FPS while the simulation still ran. Physical iPad performance remains unmeasured. |
| Low | A point banner could remain behind the result or pause panel after a screen transition. | Reset the banner DOM with the rest of the screen, and remove the ball shadow from the finished-match frame. |
| Medium | A slow WebKit rendering frame extended the opening past its audio, and the countdown could briefly appear over the final versus image. | Use one presentation clock for the camera and nameplates, align the audio to that clock, and repaint the court in the frame that starts the countdown. |
| Low | Moki, Pip, and Bumo's serve arm appeared to attach to their faces. | Give each athlete a torso anchor and a lower side grip. Render the arm behind the body silhouette and carry the visual toss into the original launch point. |
