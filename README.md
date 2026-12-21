<p align="center">
  <img src="media/banner.png" alt="Standup Popcorn — Who’s up next? A speaker picker for Azure DevOps" width="100%">
</p>

<p align="center">
  <strong>Does Alex always go first just because his name starts with A?</strong><br>
  Draw the next speaker right on your Azure DevOps board. Everyone gets a turn before anyone comes up twice.
</p>

<p align="center">
  <a href="media/demo.mp4"><img src="media/preview.gif" width="840" alt="Popcorn draws Sam and Morgan over a sample sprint backlog. Open the narrated demo."></a>
</p>

<p align="center">
  <strong><a href="media/demo.mp4">▶ Watch the demo · 37 sec</a></strong> &nbsp; · &nbsp; <strong><a href="media/setup.mp4">▶ Set up Popcorn · 50 sec</a></strong>
</p>

## 🍿 A round with Team Orbit

| **Draw a speaker** | **Keep the conversation moving** | **Hand off to a teammate** |
| :--- | :--- | :--- |
| <img src="media/draw.png" alt="Orbit’s speaker draw with four people left and links to two boards" width="270"> | <img src="media/cues.png" alt="Morgan’s turn with the team’s custom update cues expanded" width="270"> | <img src="media/share.png" alt="The Share team setup panel with Export JSON and Import JSON buttons" width="270"> |
| Click **Pop a name**. The draw stays with you when you switch from the backlog to the dashboard. | Someone leaving early? Pick them under **Team & controls**. Open **Update cues** for your team’s prompts. | Export the roster, links, and cues. A backup facilitator can import them and start a fresh round. |

The demo and screenshots use fictional team and work item data.

## Get started

**Running your first standup?** [Watch the narrated setup walkthrough](media/setup.mp4) or follow the steps below. If you’re preparing a ZIP for your team, see [Build from source](#build-from-source).

<!-- install-guide -->
### Install in Chrome or Edge

1. Ask a teammate for `Standup-Popcorn.zip` and, if available, the team’s `standup-popcorn.json` file.
2. On Windows, right-click the ZIP, choose **Extract All**, then **Extract**. Keep the extracted folder in a permanent location.
3. Type `chrome://extensions` or `edge://extensions` in the address bar, press Enter, and enable **Developer mode**.
4. Choose **Load unpacked** and select the folder containing `manifest.json`.
5. Refresh your Azure DevOps project page and click **Popcorn** in the bottom-right corner.

### Run your first standup

**Have a team file?** Open **Share team setup → Import JSON**, choose the JSON file, review the names and links, and click **Replace setup**.

**Starting from scratch?** Enter one name per line and click **Start my standup**.

- **Pop a name** draws from the remaining speakers. Filter the board by assignee using Azure DevOps.
- **Undo pick** puts the most recent speaker back in the draw.
- **Team & controls** lets you edit the roster, call on someone directly, or restart a round.
- **Start new round** appears after the last pick.

### Make it yours

In **Team settings**, enter your team name. Open a board with your usual filters and select **Use this page** to save the view. Edit the link name and click **Save team settings**. Use **Add link** to enter another HTTPS URL manually.

In **Update cues**, choose **Edit cues**, enter one prompt per line, and click **Save cues**.

### Share a team setup

Save your edits, then choose **Share team setup → Export JSON**. Review the names and URLs, including filters, before sending the file to another facilitator.

On the other machine, select **Import JSON**, review the preview, and choose **Replace setup**. This starts a fresh round. Each browser profile stores one team locally. Export again to share later changes.

### Update the extension

Replace the files in the folder you originally loaded, click **Reload** on the browser’s extension card, and refresh Azure DevOps.

<!-- source-guide -->
## Build from source

Run this command from the repository root with Python 3. Replace the example URL with your Azure DevOps project root.

```sh
python build.py "https://dev.azure.com/example-org/example-project"
```

The build creates a `dist` folder for local installation and a `Standup-Popcorn.zip` archive for teammates. The extension runs on pages under the configured project.
