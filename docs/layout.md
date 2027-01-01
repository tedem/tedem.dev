# Layout standard

Every distance, text size, and corner on the site and in its admin comes from this page. A new part of a page takes its measures from here; `tests/Unit/LayoutStandardTest.php` refuses any other.

## The scale

Everything stands on a 4px grid. These are the only steps, with 2px and 6px for what is smaller than a line of text:

| Tailwind | `0.5` | `1` | `1.5` | `2` | `3` | `4` | `6` | `8` | `10` | `12` | `16` | `20` | `24` | `32` |
| -------- | ----- | --- | ----- | --- | --- | --- | --- | --- | ---- | ---- | ---- | ---- | ---- | ---- |
| Pixels   | 2     | 4   | 6     | 8   | 12  | 16  | 24  | 32  | 40   | 48   | 64   | 80   | 96   | 128  |

`gutter` is 24px that gives way on a narrow phone with enlarged text. Children are spaced with `gap`, never with `space-x` or `space-y`: Those add a margin around what isn't shown, too.

## Icon and text

The size of the text decides both the icon and the space between them, whichever comes first.

| Text            | Icon            | Between         |
| --------------- | --------------- | --------------- |
| 12px            | 12px (`size-3`) | 6px (`gap-1.5`) |
| 14px            | 16px (`size-4`) | 8px (`gap-2`)   |
| 16px and larger | 20px (`size-5`) | 12px (`gap-3`)  |

- **A list of points** (a check before each line) has 12px between, whatever the text size, so that lines of text stand clear of the marks.
- **An arrow at the end of a link in running text** follows the text size too, 4px after it (`ml-1`), as it belongs to the last word.
- **A product or account picture** isn't an icon: 12px (`gap-3`) from its name, 8px in a control or a small card.
- **A tile** (an icon or a number in a circle at the head of a card or row) is 40px, always round, with a 20px icon.

## Controls

| Control                           | Height                 | Sides | Icon side | Between icon and text |
| --------------------------------- | ---------------------- | ----- | --------- | --------------------- |
| Button `xs`                       | 24px                   | 8px   | 6px       | 6px                   |
| Button `sm`                       | 32px                   | 12px  | 8px       | 8px                   |
| Button                            | 36px                   | 16px  | 12px      | 8px                   |
| Button `lg`                       | 40px                   | 20px  | 16px      | 8px                   |
| `chip`                            | 28px                   | 12px  | 12px      | 6px                   |
| `chip` large                      | 32px                   | 12px  | 12px      | 6px                   |
| Capsule                           | 36px                   | 16px  | 12px      | 8px                   |
| Item of a menu                    | 36px, 40px on the site | 12px  | 12px      | 8px                   |
| Touch, field                      | 44px or 48px           | 16px  | 16px      | 8px                   |
| Field in the admin and at sign-in | 36px                   | 12px  | 12px      | 8px                   |
| Field with its label inside       | 60px                   | 16px  | 16px      | 12px                  |

- **`chip`** (`app.css`) is every small label: a status, a date, a tag, a kind. Never built by hand. `min-h-8` makes the large one, for chips that can be pressed or stand over a page title.
- **Capsule** is what can be pressed in a bar: navigation, filters, the links to each product.
- **A count or a key** in a control or menu is 20px high with 6px sides and 12px text.

Between controls:

| What                                     | Space                                         |
| ---------------------------------------- | --------------------------------------------- |
| Buttons side by side, chips side by side | 8px (`gap-2`)                                 |
| Buttons one under the other              | 12px (`gap-3`)                                |
| Items of one bar or menu                 | 4px (`gap-1`), 2px inside a segmented control |
| A label and its field                    | 8px (`gap-2`)                                 |
| Fields of a form                         | 24px (`gap-6`)                                |

## Cards

| What                                       | Phone        | From `md` |
| ------------------------------------------ | ------------ | --------- |
| Room in a card (`cell`)                    | 24px         | 32px      |
| Room in a small card (menus, side columns) | 16px or 24px | the same  |
| Room in a card for reading (post, terms)   | 24px         | 48px      |
| Room in a banner across the page           | 24px         | 64px      |
| A panel's distance from the card around it | 8px          | 8px       |
| Between cards                              | 12px         | 16px      |

## Text in a column

| From                           | To                         | Space                |
| ------------------------------ | -------------------------- | -------------------- |
| Chips over a page title        | title                      | 24px                 |
| Page title                     | lead, actions              | 24px                 |
| Label of a section             | title                      | 16px                 |
| Title of a section             | text                       | 16px                 |
| Head of a section              | its cards                  | 32px, 40px from `md` |
| Head of a page                 | its cards                  | 40px, 48px from `lg` |
| Label or icon of a card        | title, or text without one | 32px                 |
| Card title of 24px             | text                       | 12px                 |
| Card title of 20px and smaller | text                       | 8px                  |
| Name in a row, field, or list  | the line under it          | 2px or 4px           |
| Text                           | actions, extras            | 24px                 |

The header stands 80px over the first thing on a page, 128px from `md` (`PAGE_TOP`). Sections stand 96px apart, 128px from `lg` (`SECTION_TOP`), and the last one ends the same distance over the footer (`PAGE_BOTTOM`). The first section stands 64px under the head of its page, which has room of its own. Two groups of cards in the same section stand half as far apart as sections: 48px, 64px from `lg`. A side column stops 112px from the top of the window (`top-28`).

The admin is a workplace, so it's closer: Its page title is 32px with 16px to the text, its blocks stand 40px apart, and a list 16px under its filters.

In a post, a heading of 24px stands 16px over its text and a smaller one 12px; the space over headings and between paragraphs follows the text size.

## Text sizes

| Class       | Size | For                                                        |
| ----------- | ---- | ---------------------------------------------------------- |
| `text-xs`   | 12px | labels, chips, dates; the smallest text there is           |
| `text-sm`   | 14px | controls, card text, menus                                 |
| `text-base` | 16px | text in large cards, names, fields                         |
| `text-lead` | 17px | the line under a title, posts                              |
| `text-lg`   | 18px | card titles                                                |
| `text-xl`   | 20px | card titles that stand alone                               |
| `text-2xl`  | 24px | large card titles                                          |
| `2rem`      | 32px | section titles on a phone, figures                         |
| `2.5rem`    | 40px | section titles, large figures, page titles on a phone      |
| `3.5rem`    | 56px | page titles from `sm`; a post and an error page stay at it |
| `4.5rem`    | 72px | page titles from `lg`                                      |

A large size may give way on a narrow phone: `text-[min(2.5rem,11.5vw)]`.

## Corners

| Class          | Radius | For                                                    |
| -------------- | ------ | ------------------------------------------------------ |
| `rounded-2xl`  | 28px   | a card (`card` has it)                                 |
| `rounded-xl`   | 20px   | a panel 8px inside a card, menus, and dialogs' insides |
| `rounded-lg`   | 16px   | a box in a panel, a text field of several lines        |
| `rounded-md`   | 12px   | a field, an item of a menu                             |
| `rounded-sm`   | 8px    | what is smaller: a key, a mark                         |
| `rounded-full` |        | every control and chip                                 |

A corner inside another is the outer one less the distance between them, so the two curves run side by side.

## What stands outside

Drawings and playthings are pictures, measured by what they show: the product drawings and live scenes, the screens in the hero, the terminal (it counts in characters), the logo game, the clock, the sky, the scenes of the owner's day, the question jar, and the contact form's stamp. The test names their files. What stands around them follows this page.
