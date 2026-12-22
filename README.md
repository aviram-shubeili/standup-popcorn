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

| **Draw a speaker** | **Keep the conversation moving** | **Hand off to a teammate** |
| :--- | :--- | :--- |
| <img src="media/draw.png" alt="Orbit’s speaker draw with four people left and links to two boards" width="270"> | <img src="media/cues.png" alt="Morgan’s turn with the team’s custom update cues expanded" width="270"> | <img src="media/share.png" alt="The Share team setup panel with Export JSON and Import JSON buttons" width="270"> |
| Click **Pop a name**. The draw stays with you when you switch from the backlog to the dashboard. | Someone leaving early? Choose them from **Call on someone** just below the draw button. Open **Update cues** for your team’s prompts. | Export the roster, links, and cues. A backup facilitator can import them and start a fresh round. |

The demo and screenshots use fictional team and work item data.

## Get started

**Running your first standup?** [Watch the narrated setup walkthrough](media/setup.mp4) or follow the steps below. Developers can [load a clone directly](#develop-and-release).

<!-- install-guide -->
### Install in Chrome or Edge

1. [Download Standup-Popcorn.zip](https://github.com/aviram-shubeili/standup-popcorn/releases/latest/download/Standup-Popcorn.zip). If your team has a setup file, ask the facilitator for a copy.
2. On Windows, right-click the ZIP, choose **Extract All**, then **Extract**. Keep the extracted folder in a permanent location.
3. Type `chrome://extensions` or `edge://extensions` in the address bar, press Enter, and enable **Developer mode**.
4. Choose **Load unpacked** and select the folder containing `manifest.json`.
5. Refresh a project page on `dev.azure.com`. Click **Popcorn** in the bottom-right corner, check the project name, and select **Use this project**.

### Run your first standup

**Have a team file?** Open **Team settings → Import & export → Import JSON**, choose the file, review the setup, and click **Replace setup**.

**Starting from scratch?** Under **Team members**, enter a speaker name for each teammate. Use **Paste a list of names** for bulk setup. Click **Start my standup** when ready.

- **Pop a name** draws from the remaining speakers. Filter the board by assignee using Azure DevOps.
- **Undo pick** puts the most recent speaker back in the draw.
- **Call on someone** gives the speaker you choose the same celebration as a random pick.
- **Restart** beside Undo clears the current round. Edit the roster in **Team settings**.
- **Start new round** appears after the last pick.

### Make it yours

**Presentation view.** Use the chevron beside **×** to minimize the panel. The current speaker, draw button, and **Call on someone** stay visible. Hover over the panel or use the keyboard to show skip, undo, and speaker links. On touch screens those actions stay visible. Use the chevron again to restore the full view. The gear opens **Team settings** in either view.

**Two ways to skip.** **Come back later** puts the speaker behind everyone still waiting for a turn. **Skip today** holds them out until the next round. **Undo skip** restores the previous speaker before the next pick.

**Speaker links.** Under **Team settings → Team members**, enter the optional Azure DevOps email next to each speaker name. You can also paste a backlog URL filtered to one person to capture their email. In **Quick links**, enable **Show a link filtered to the speaker** for a compatible Azure DevOps backlog URL. Popcorn shows the shortcut for speakers with a configured assignee. Regular team links remain available for everyone. Team JSON includes these mappings.

**Speaking time.** Opt in under **Team settings** to see average turn lengths and sample counts for the last seven days. A turn is measured from the pick to the next pick or **Finish round**. Skipped turns and turns over 15 minutes are excluded. The history stays in that browser and is excluded from shared JSON.

**Optional speaker timer.** Click **Show timer** under the speaker’s name to try it for one round. Each random or manual pick starts a fresh countdown. At zero, “🍿 Leave some popcorn for others!” pops up for four seconds. The facilitator chooses when to move on. **Hide timer** stops the timer and reminders for this round.

The timer starts off by default. In **Team settings**, set **Seconds per speaker** (90 by default) and check **Show timer by default** to enable it for future rounds. The team JSON includes these preferences. Older files work with the timer off.

In **Team settings**, enter your team name. Open a board with your usual filters and select **Use this page** to save the view. Edit the link name and click **Save team settings**. Use **Add link** to enter another HTTPS URL manually.

Links outside `dev.azure.com` open in a new tab by default. Change **Open in a new tab** on any link. The ↗ marks links that open a new tab. Popcorn stays on Azure DevOps, so you can check a document and return to the same round.

In **Update cues**, choose **Edit cues**, enter one prompt per line, and click **Save team settings**.

### Share a team setup

Save your edits, then choose **Team settings → Import & export → Export JSON**. Review the names, emails, and URLs, including filters, before sending the file to another facilitator.

The filename uses the saved team name (for example, `Orbit.json`) or `standup-popcorn.json` if blank. The file includes each link’s tab preference.

On the other machine, select **Import JSON**, review the preview, and choose **Replace setup**. This starts a fresh round. Each browser profile stores a separate team and round for each Azure DevOps project. Export again to share later changes.

### Update the extension

Popcorn checks the latest public GitHub release at most once a day when you open the panel. The check sends no team settings or project URL. Starting with v0.10.0, click **Download Popcorn** in the update notice to start the versioned ZIP download and open the illustrated guide. On earlier versions, use the [web update guide](https://aviram-shubeili.github.io/standup-popcorn/update.html).

To check immediately, open Popcorn and click **Check for updates** below the installed version. The Website and GitHub links open in a new tab.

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

For a release, update the version in `manifest.json` and push a matching tag such as `v0.6.0`. GitHub Actions checks the tag and scripts, packages the extension, tests the ZIP in Chromium, and publishes the release asset and notes.
