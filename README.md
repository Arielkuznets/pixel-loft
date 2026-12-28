<img src=".claude-plugin/icon.png" alt="The companion at the window of its house" width="112" align="right">

# Pixel Loft

A pixel house for the margin of your chat in the Claude desktop app. A small companion lives in it while you work: it writes code, fixes a server, boxes, plays, waters its plant, and writes quotes on a blackboard. When it is in your way, one press puts the whole house out of sight.

<p>
  <img src="docs/demo.gif" alt="The companion boxes, calls for an answer and gets a trophy, and a click on the sign hides the house and brings it back" width="74%">
  <img src="docs/in-the-app.png" alt="The house in the margin of the app, with the companion at its game and the sign under it" width="24%">
</p>

*On the left, a preview drawn by the mod's own code. On the right, the house in the app itself, on Windows 11.*

## Install

In the desktop app, on the Code tab:

1. Press **+** next to the message box, then **Plugins**, then **Add marketplace**, and enter `Arielkuznets/pixel-loft`.
2. Press **Add plugin**.
3. Open a new session, and the house slides in.

Or from a terminal:

```
claude plugin install pixel-loft --marketplace Arielkuznets/pixel-loft
```

To bring it up to date later, or to remove it:

```
claude plugin update pixel-loft@pixel-loft
claude plugin uninstall pixel-loft@pixel-loft
```

## Use

There is nothing to set up. A sign under the house shows how much of your plan is used, how the last test run went and what waits in Git. A click on the sign hides the house, and another brings it back. These do the rest:

| Command | What it does |
| --- | --- |
| `/loft` | Hide the house, or bring it back. A click on the sign does the same. |
| `/loft hi` | Say hi. So does a click on the house. |
| `/loft trophies` | Show the card of trophies |
| `/loft left`, `/loft right` | Move the house to the other side of the window |
| `/loft off`, `/loft on` | Take the whole look off, or put it back |

### Three things to try

1. Ask for something that needs your choice, such as *"Ask me which of two names I like better"*. The companion stops where it is and waves until you answer.
2. Ask for helpers: *"Use three agents at once to read the README, the tests and the code"*. Each moves in with a tag of its task, and three at once earn a trophy.
3. Ask for a test run and a commit: *"Run the tests, and commit if they pass"*. The sign under the house shows how the run went, and both count on the shelf in the gym.

### When something is off

- **No house in sight?** The chat itself has to be about 1,180 pixels wide: a window of about 1,480 with the sidebar open, or a smaller one with the sidebar closed. Where there is less, the house steps aside by itself, and `/loft` tells you so. It steps aside for a side panel too, and comes back when the panel is closed.
- **The colors changed, but there is no house and no picture behind the chat?** The system is asked for less transparency, and then the app covers the picture. On Windows, turn on *Settings > Personalization > Colors > Transparency effects*. On a Mac, turn off *System Settings > Accessibility > Display > Reduce transparency*.
- **The house stands still?** The app holds it still where the system is asked for less motion, or where the computer is too busy to draw it.
- **It is on the wrong side?** It stands across from the sidebar, and goes by the language of your computer. If your app is in another language, `/loft left` or `/loft right` puts it right for good.

Something else? [Open an issue](https://github.com/Arielkuznets/pixel-loft/issues) and say which system and which version of the app you have. A picture helps. Pictures of it on a Mac, or in English, are welcome too.

## The house

![All six rooms at once](docs/rooms.gif)

| Floor | What goes on there |
| --- | --- |
| Roof | A telescope, a plant to water, and the sky and clock of your own hour |
| Board | One of 209 quotes, written out by hand, line by line |
| Games | A console, an arcade machine and a high score |
| Servers | A red server that needs fixing, and packets on the wall |
| Gym | A treadmill, a barbell, a punching bag, and your trophies |
| Study | Code that gets written, thought about, deleted and written again |

A round of the house takes a little under three minutes, and a quote comes back after more than four hours.

## It knows what you are doing

- **A question for you?** While a question, a plan or a permission waits for your answer, the companion stops where it is and waves.
- **Agents at work?** Each one moves in as a small helper that carries parcels across its floor, under a tag with its task. It says "Done!" on its way out.
- **A day of work** makes the plant on the roof grow. Its pot counts the days.

![The plant after 1, 2, 4, 7, 14, 30, 60 and 100 days](docs/plant.png)

- **Trophies** fill the shelf in the gym: for commits, merges, releases, green test runs, a failed run you fixed, a week in a row, and more.

![The card of trophies](docs/trophies.png)

The chat gets a matching look too: the time over each of your messages, and a tab with the file name over code.

## What it costs your computer

The app paints its backdrop anew up to 60 times a second for as long as anything in it moves. With the house in view that took about 8% of the processor of a mid-range laptop from 2023, and the graphics chip works along with it. You will hardly notice it with the power plugged in. On battery you may.

It costs next to nothing:

- while the house is hidden, because nothing in the backdrop moves then
- while you work in another window, because the app puts the house to rest after 20 seconds

## Privacy

Nothing leaves your computer. The mod keeps its counts (days, commits, test runs, clicks) in one small file with Claude Code's own settings, and reads `git status` in the folder you work in. It stores none of your messages or code.

## How it works

The whole window behind the chat is one SVG, and it is a function of the clock: given a moment, the code works out where the companion is, what it holds and how far it has written. Drawing it again at any time picks the round up at the same step, so there is little to remember between drawings.

| Folder | What is in it |
| --- | --- |
| `hooks/register.tsx` | Listens to the app: messages, commands that ran, agents, questions |
| `hooks/loft.ts` | What happens to the house: hiding, waiting, growing, helpers |
| `hooks/growth.ts` | The counts behind the plant and the trophies |
| `hooks/house/` | The drawing: rooms, furniture, the companion, its round, the writing |
| `hooks/reply.ts`, `words.ts`, `draw.ts`, `card.ts` | The look of the chat itself |
| `tests/` | 91 tests, from the length of a quote to a whole session |

To work on it:

```
git clone https://github.com/Arielkuznets/pixel-loft
claude --plugin-dir ./pixel-loft
claude plugin validate ./pixel-loft
claude plugin test ./pixel-loft
```

## Good to know

- It draws in the desktop app's Code tab. A terminal shows none of it. It was made with version 20.3155 of the app, so if nothing shows, update the app first.
- It has been used on Windows 11 in Hebrew, where the house stands on the left. In a language that reads from the left it stands on the right, across from the sidebar. That side, macOS and Linux are covered by the tests alone so far.
- This is a fan project, not made or endorsed by Anthropic. The companion is drawn after the mascot of Claude Code.
- Each quote was looked up word for word in its source. Three of them, by Seneca, Hillel and Rabbi Tarfon, are translated here.

## License

[MIT](LICENSE), for the code and the drawings of the house. The mascot, and the names Claude and Anthropic, belong to Anthropic.
