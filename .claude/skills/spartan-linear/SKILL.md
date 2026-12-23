---
name: spartan-linear
description: Keep Spartan Linear issues (team HAUX) correct while you work. Use when you start, commit, push, open or merge a pull request, finish, or get blocked on a HAUX issue; when you create or reorder tasks; and when you update doc/task-order.html. Gives the status and label rules, the evidence template and the blocker procedure.
---

# Spartan Linear tracking

Linear is the only task tracker. Repository state is not synced to Linear, so every change to the repo needs a manual update in Linear. The usual failure in this project: the issue said "nothing committed" after a pull request was already open. Each step below prevents that.

## 1. Statuses and labels

Component issues have two single-select label groups. Each issue has exactly one label from each group.

| Group | Labels |
|---|---|
| Development track | `Dev: Not started`, `Dev: In progress`, `Dev: Review`, `Dev: Needs verification`, `Dev: Blocked`, `Dev: Done` |
| Figma track | `Figma: Not started`, `Figma: In progress`, `Figma: Review`, `Figma: Needs verification`, `Figma: Blocked`, `Figma: Done` |

- Mirror both values in the description lines `**Development:** ...` and `**Figma:** ...`. Change the label and the line in the same update.
- Issue status and track labels are different things. **Agent Done** is a status. It means an agent stopped and recorded evidence. It does not mean Done.
- Set the issue status to **Done** only when the labels are `Dev: Done` and `Figma: Done`. Never set Done from code work alone.
- Documentation, plugin, research and infrastructure issues have no track labels. Use the normal status only.
- Add `Human input required` only when the issue cannot reach Done without a decision, credential, permission, account action or manual check from Iroshan. Add `Manual test` when a named human test flow is necessary.

## 2. Lifecycle of one issue

Do each step at the moment it happens. Do not save the updates for the end.

| Event | Status | Dev label | Linear action |
|---|---|---|---|
| Start | In Progress | `Dev: In progress` | Comment: branch name, base commit, prerequisites checked, plan in 2 to 4 sentences. |
| Commit and push | (no change) | (no change) | Edit your evidence comment: commit SHA and branch. |
| Pull request open | Agent Done | `Dev: Review` | Attach the PR link (title "<Name> implementation PR #n"). Post or edit the evidence comment (section 3). |
| Pull request merged | (no change) | (no change) | Comment: "PR #n passed validate and was squash merged into dev as <sha>." State that the Figma track and manual QA are not claimed. |
| Work stopped, part done | Agent Done | Accurate value | Evidence comment with the remaining work first. |
| Blocked | (no change) | `Dev: Blocked` if the blocker is on the Development track | Follow section 4. |

**Before you tell the user that work is finished**, read the issue again with `get_issue` and `list_comments`. Compare the status, both labels, the attached PR link and the latest comment with `git log` and the pull request. Correct any difference. *Why: this check found stale issues in past sessions. It is the only step that proves the issue is correct.*

## 3. Evidence comment template

Use HAUX-100 as the model. Write facts with numbers. Use short sentences and no em dashes.

```md
Implementation committed as `<sha>` on `<branch>`, based on `<base sha>`. [PR #n](<url>) is open into dev. Agent Done; Dev: Review; Figma: <value>.

<unit count> unit, <count> Chromium browser (<count> <Component>), <count> Storybook tests passed. Build, typecheck, token validation and diff check passed.
<What the tests cover: themes, layouts, forms, keyboard, forced colors, RTL.>

Tokens: <n> additive aliases bring <before> to <after>. Prior definitions and identities unchanged. Expected drift is <n>, with no overwrite.

Figma handoff: <page and master node IDs>, <variant count>, <gaps that Figma must reconcile>. No Figma writes.

Remaining: <manual QA items: screen reader, Safari, Firefox>. <Open decisions.>
```

- Separate automated checks from manual checks. Never write that a screen reader or browser check passed unless a person did it.
- Keep the description's "Evidence and remaining work" section in agreement with the comment.

## 4. Blockers

1. Report the blocker in prose: the issue, the evidence, and which acceptance criteria it affects.
2. Name the exact human action, if one is needed. Example: "Run MANUAL-REVIEW O1 to O6 with a real keyboard."
3. Stop. Do not open a multiple-choice question prompt. Wait for the user to reply in prose.

*Why: Iroshan rejected a structured decision prompt and answered in one message. He usually already has the decision.*

Classify the dependency by track before you call something blocked:

```
Is the prerequisite's Development track Done?
├── Yes → code work can continue, even if its Figma track is open
└── No  → Development is blocked. Name the prerequisite issue.
Is this Figma work that needs a token import?
└── Yes → it is also gated by HAUX-85 (v2 importer). Code work is not.
```

## 5. Creating tasks and doc/task-order.html

1. Search the project for an existing issue first. Reuse one issue for each component. Never make a second issue for the same component family.
2. When you create an issue, update `doc/task-order.html` in the same session:
   - Add the exact task name, the issue ID and the direct Linear link.
   - Put the row after its prerequisites and before the tasks that depend on it.
   - Renumber the rows. Keep the compact table: order, task name, ID, link.
   - Keep Agent Done issues in the table until they are Done, Canceled or Archived.
3. Compare the table with Linear after the change. Linear wins every difference.

## 6. Never

- Never edit `content/archive` or `data/tasks.json` to record task state. They are frozen.
- Never use the old Notion pages or old screenshots as proof of current state.
- Never move a component issue to Done when only one track is Done.
