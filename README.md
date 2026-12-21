# Standup Popcorn

A small Chrome and Edge extension that adds a speaker picker to your configured project in Azure DevOps. Open and edit work items using the controls on the Azure DevOps page.

## Try it

1. Open `chrome://extensions` in Chrome or `edge://extensions` in Edge and turn on **Developer mode**.
2. Select **Load unpacked** and choose the folder containing `manifest.json`.
3. Open or refresh a page in your configured project. Click **Popcorn** in the bottom-right corner.
4. On first use, enter one speaker per line and click **Start my standup**. Edit the roster later under **Team & controls**.
5. Under **Team settings**, enter your team name. Use **Add link** to enter a name and HTTPS URL, or **Use this page** to capture the current page and its filters. Edit the suggested name and click **Save team settings**.
6. Click **Pop a name** to draw from the remaining speakers. Use **Undo pick** or **Call on someone** when you want to change the order. In **Update cues**, click **Edit cues** to write your own prompts, one per line. Click **Save cues** to apply them.

After the last draw, **Start new round** appears in place of **Pop a name**. To restart partway through a round, use **Team & controls**. The team settings, roster, and current round are stored in the facilitator's browser profile and follow them when switching project pages. Each browser profile currently holds one team's settings.

If the extension is already installed, update the files in the folder you originally loaded. Then click **Reload** on the extension card and refresh Azure DevOps.

The extension uses a manually entered roster. Use the backlog's own assignee filter after each draw.


## Share a team setup

Save any edits first. Under **Share team setup**, select **Export JSON**. The file includes the team name, roster, quick links (including URL filters), and update cues. It contains team information, so review it before sharing with another facilitator.

On the other machine, install the extension for the same project. Open **Share team setup**, select **Import JSON**, and review the names and link destinations. **Replace setup** replaces local settings and starts a fresh round. **Cancel** keeps the existing setup. Each copy is independent. Export again to share later changes.

## Build for a project

Run Python 3 from this source directory with your project root. Replace the example organization and project.

    python build.py "https://dev.azure.com/example-org/example-project"

Load the generated `dist` folder locally or extract `Standup-Popcorn.zip` for another facilitator. Project-specific output and exported setup files belong outside version control.
