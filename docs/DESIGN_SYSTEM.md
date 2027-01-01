# Design and interaction

Al Haq uses a doorway mark, paired Arabic and English names and a single source photograph. Source Serif 4 sets editorial headings. Noto Sans Arabic provides Urdu and Latin controls. Use the 24px English lockup or the standalone app mark on narrow screens. Avoid distorting the doorway or using it to imply partner certification.

See src/style.css for paper #f7f5ef, surface #fffefb, text #1c2922, muted #536056, action #175b45, focus, borders, motion and 46px target height. Commands are outlined or solid. No decorative gradient or permanent floating action obscures a commitment. Maintain 18px minimum page gutters, a 1190px maximum width, 1px rules and 5px corners. Icons are original stroke paths on a 24-unit canvas. Logical properties, bdi and dir=auto handle mixed text. Disable transitions for reduced motion.

| Screen | Primary action |
| --- | --- |
| Public | Choose the help direction, then an entry route |
| Explore | Search and narrow one list |
| Detail | Inspect counts and reserve one part |
| Post | Complete one stage and review consent |
| Activity and inbox | Reopen a handover, report trouble or confirm receipt |
| Staff | Address reports, then the oldest waiting submissions |
| Readings | Locate a source by topic and open it |

## Visual review

The first release used a large illustration and three equivalent boxes. The new phone layout puts the decision before the photograph and moves signed-in navigation to the bottom. Review of 375px and 1440px captures prompted removal of a platform-dependent arrow glyph, more separation between demo and invite, and restoration of the Arabic name on phones down to 351px. Browser tests repeated after these changes. At the narrowest width the lockup drops the secondary wordmark for room. Pending human checks include assistive technology, large system fonts and native keyboards. Full-page captures show the fixed navigation at its initial viewport position.

[Initial phone](screens/before-375.webp) · [Initial desktop](screens/before-1440.webp) · [New phone](screens/home-375.webp) · [New desktop](screens/home-1440.webp) · [Urdu phone](screens/urdu-375.webp) · [Urdu desktop](screens/urdu-1440.webp) · [Browse](screens/en-explore-375.webp)
