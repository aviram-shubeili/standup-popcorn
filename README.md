<p align="center">
  <img src="media/banner.png" alt="Standup Popcorn — Who’s up next? A speaker picker for Azure DevOps" width="100%">
</p>

<p align="center">
  <a href="https://aviram-shubeili.github.io/standup-popcorn/"><strong>Try the playground</strong></a> &nbsp; · &nbsp; <a href="https://github.com/aviram-shubeili/standup-popcorn/releases/latest/download/Standup-Popcorn.zip"><strong>Download Popcorn for Chrome and Edge</strong></a><br><br>
  <strong>Does Alex always go first just because his name starts with A?</strong><br>
  Draw the next speaker right on your Azure DevOps board. Everyone gets a turn before anyone comes up twice.
</p>

<p align="center">
  <a href="media/demo.mp4"><img src="media/preview.gif" width="840" alt="Popcorn draws Sam and Morgan over a sample sprint backlog. Open the narrated demo."></a>
</p>

<p align="center">
  <strong><a href="media/demo.mp4">▶ Watch the demo · 37 sec</a></strong> &nbsp; · &nbsp; <strong><a href="media/setup.mp4">▶ Set up Popcorn · 54 sec</a></strong>
</p>

## 🍿 A round with Team Orbit

| **Draw a speaker** | **Open a board** | **Come back tomorrow** |
| :--- | :--- | :--- |
| <img src="media/draw.png" alt="Morgan’s turn with a countdown and four people left" width="270"> | <img src="media/cues.png" alt="Links and cues expanded with two team boards" width="270"> | <img src="media/session.png" alt="Yesterday’s session with the option to start fresh or resume" width="270"> |
| Click **Pop a name** or choose someone from **Call on someone**. | Open the speaker’s filtered backlog or use **Links & cues** to switch boards. Popcorn remembers whose turn it is. | Choose **Start new session** to put everyone back in the draw or **Resume** to pick up where you left off. |

The demo and screenshots use fictional team and work item data.

## Get started

**Running your first standup?** [Watch the narrated setup walkthrough](media/setup.mp4) or follow the steps below. Developers can [load a clone directly](#develop-and-release).

<!-- install-guide -->
### Install in Chrome or Edge

**Already installed?** Update the files in your original Popcorn folder and click **Reload**. Loading another folder creates a separate copy with its own settings. If Popcorn detects a duplicate on the board, one copy stops. In your browser’s Extensions, disable the extra copy and refresh your Azure DevOps tabs. Check your team setup before removing anything.

1. [Download Standup-Popcorn.zip](https://github.com/aviram-shubeili/standup-popcorn/releases/latest/download/Standup-Popcorn.zip). If your team has a setup file, ask the facilitator for a copy.
2. On Windows, right-click the ZIP, choose **Extract All**, then **Extract**. Keep the extracted folder in a permanent location.
3. Type `chrome://extensions` or `edge://extensions` in the address bar, press Enter, and enable **Developer mode**.
4. Choose **Load unpacked** and select the folder containing `manifest.json`.
5. Refresh a project page on `dev.azure.com`. Click **Popcorn** in the bottom-right corner, check the project name, and select **Use this project**.

### Run your first standup

Choose a path in **Team settings → Setup guide**. You can reopen the guide at any time.

- **Import team settings** opens a file chooser. Review the JSON file before applying it. Replacing a setup starts a fresh round.
- **Set up with an agent** copies a prompt when you click **Copy prompt**. Paste it into a trusted assistant, answer its questions and import the JSON file it creates. No refresh is needed.
- **Take the setup tour** walks through team members, quick links, actions after a pop, timing and update cues. Only speaker names are required. Save at the end to apply your changes or cancel to discard them.

- **Pop a name** draws from the remaining speakers. You can also set Popcorn to open the speaker’s work automatically.
- **Undo pick** asks before returning the current speaker to the draw. Previous speakers stay marked as finished.
- **Call on someone** gives the speaker you choose the same celebration as a random pick.
- **Round details** numbers speakers in the order they were called, followed by waiting, deferred and skipped teammates. Choose **Add back** beside a skipped teammate to return them to the draw without interrupting the speaker.
- **Finish round** stops the last speaker’s timer and opens **Round insights** with participation, speaking order and skipped teammates. With speaking stats enabled, bars show each timed turn. The standup duration includes pauses. The average turn includes only recorded turns. When the last timer expires, a reminder appears. You decide when to finish.
- **New session** clears picks and skips and restores the team’s timer preference. Mid-round, Popcorn asks you to confirm. Your roster, links and saved speaking stats stay in place.

Popcorn remembers your place across tabs and reloads. When you return on a later day with a session still in progress, choose **Start new session** or **Resume**. Resuming keeps the picks and skips and restarts the current speaker’s timer. Popcorn uses your computer’s local date.

### Make it yours

**Presentation view.** New teams start in compact view. Click **Pop** to draw or the chevron to show the controls. They stay open until you click it again or draw a name. Hovering leaves the panel alone. Click 📌 to keep it open across rounds and reloads. You can also choose **Panel view** under **Team settings → Team members**. This preference travels with exported team settings.

The compact count includes the current speaker. Skips are listed separately. During the speaker reveal, both random and manual picks pause briefly to prevent double draws.

**Move the panel.** Drag the ⠿ handle to a corner of your board, or focus it and press Enter to cycle through the corners. Popcorn remembers the corner for this project in your browser.

**Two ways to skip.** Choose directly on the speaker card, in compact view or in the open panel. **Come back later** puts the speaker behind everyone still waiting for a turn. **Back to** marks their return. **Skip today** holds them out until the next round unless you add them back. **Undo skip** restores the previous speaker before the next pick.

**Speaker links.** Under **Team settings → Team members**, enter the optional Azure DevOps email next to each speaker name. You can also paste a backlog URL filtered to one person to capture their email. In **Quick links**, enable **Show a link filtered to the speaker** for a compatible Azure DevOps backlog URL. Popcorn shows the shortcut for speakers with a configured assignee. Open **Links & cues** for the full set of team links. Team JSON includes these mappings.

**After a pop.** Under **Team settings → After a pop**, choose what happens once the celebration finishes. This works with **Pop a name** and **Call on someone**.

- **Stay on this page** is the default.
- **Open the speaker’s work** filters a compatible Azure DevOps backlog by the speaker’s configured email. If the email is missing, Popcorn stays on the current page.
- **Open the same link for everyone** opens a board, dashboard or other HTTPS page without adding speaker information.

Select a quick link or choose **Custom URL** to use a destination that stays off the panel. Set **Open in a new tab** here independently of your shortcut preferences. Removing a selected quick link turns the action off. Team JSON includes the action. The playground previews the setting without opening pages.

**Standup history.** By default, Popcorn keeps the last 12 finished standups for this project in this browser. Each entry stores only the start time, elapsed time and speaker count. The clock runs from the first pick to **Finish round**, including pauses. Rounds spanning different calendar days are excluded. Select a bar in **Round insights** or **Team settings → Timer & stats** to see the duration and speaker count. From the fourth round, compare the latest time with the median of earlier rounds on the chart. To erase history and stop saving it, uncheck **Save the last 12 standups** and save. Neither this preference nor the history travels with team JSON.

**Speaking time.** Opt in under **Team settings → Timer & stats** to see average turn lengths and sample counts for the last seven days. A turn is measured from the pick to the next pick or **Finish round**. Skipped turns and turns over 15 minutes are excluded. Round insights compares a speaker with their own average when at least two prior turns are available in the last seven days. The current round is excluded from that average. Teal shows the current turn and gold shows the average on the same scale. Hover over, tap or focus the bars to see the average and number of prior turns. The history stays in that browser and is excluded from shared JSON.

**Optional speaker timer.** Click **Show timer** beside the speaker’s name to try it for one round. Each random or manual pick starts a fresh countdown. At zero the countdown disappears until the next pick. “🍿 Leave some popcorn for others!” pops up for four seconds. On the last turn, a bouncing arrow above **Finish round** points to Round insights instead. The facilitator chooses when to move on. Click the countdown to hide it and silence reminders for this round.

The timer starts off by default. In **Team settings**, set **Seconds per speaker** (90 by default) and check **Show timer by default** to enable it for future rounds. The team JSON includes these preferences. Older files work with the timer off.

In **Team settings**, enter your team name. Open a board with your usual filters and select **Use this page** to save the view. Edit the link name and click **Save team settings**. Use **Add link** to enter another HTTPS URL manually.

Links outside `dev.azure.com` open in a new tab by default. Change **Open in a new tab** on any link. The ↗ marks links that open a new tab. Popcorn stays on Azure DevOps, so you can check a document and return to the same round.

In **Team settings → Update cues**, enter one prompt per line, and click **Save team settings**.

### Share a team setup

Save your edits, then choose **Team settings → Import & export → Export JSON**. Review the names, emails, and URLs, including filters, before sending the file to another facilitator.

The filename uses the saved team name (for example, `Orbit.json`) or `standup-popcorn.json` if blank. The file includes each link’s tab preference.

On the other machine, select **Import JSON**, review the preview, and choose **Replace setup**. This starts a fresh round. Each browser profile stores a separate team and round for each Azure DevOps project. Export again to share later changes.

### Update the extension

Popcorn checks for a new GitHub release when you open the panel or return to an enabled project. Automatic checks reuse the result for 24 hours. An **Update** badge on the closed launcher and a download banner in the open panel announce new versions, even in Presentation view. The check sends no team settings or project URL. Starting with v0.10.0, click **Download Popcorn** in the update notice to start the versioned ZIP download and open the illustrated guide. On earlier versions, use the [web update guide](https://aviram-shubeili.github.io/standup-popcorn/update.html).

To check immediately, choose **Team settings → About & updates → Check for updates**. The Website and GitHub links open in a new tab.

1. Extract the ZIP. Copy the contents into the **original Popcorn folder**, replacing the existing files. Keep `manifest.json` at the top level. For a Git clone, run `git pull --ff-only` instead.
2. Click **Reload** on the Popcorn card in `chrome://extensions` or `edge://extensions`.
3. Refresh Azure DevOps and open Popcorn.

When upgrading from a project-specific build, export your setup first. Enable your original project first to migrate the previous setup, or import the saved JSON if you changed installation folders.

### Site access

The extension runs on `dev.azure.com` so it can offer setup on any project. Each project needs its own opt-in before showing a roster. The playground runs in memory and forgets names when you refresh.

<!-- source-guide -->
## Develop and release

Clone this repository and use **Load unpacked** on its root folder. The checked-in `manifest.json` works directly in Chrome and Edge.

To make a distributable ZIP, run `python build.py` with Python 3. To run the browser smoke test, install Playwright with `python -m pip install playwright`, run `python -m playwright install chromium`, then run `python smoke.py`.

For any visually noticeable change, include screenshots or another visual in the GitHub release notes. Capture the packaged extension using sample data. Store the visuals in `media/releases/<tag>/` and write `.github/releases/<tag>.md` with descriptive alt text and image URLs pinned to that tag. Check that the images load on the published release.

For a release, update the version in `manifest.json` and push a matching tag such as `v0.6.0`. GitHub Actions checks the tag and scripts, packages the extension, tests the ZIP in Chromium, and publishes the release asset and notes.
