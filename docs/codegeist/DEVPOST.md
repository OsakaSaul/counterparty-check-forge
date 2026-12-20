# Devpost submission pack: Counterparty Check (Codegeist 2026, second entry)

Paste each block into the matching field of https://codegeist2026.devpost.com/ . Deadline: **Tue Dec 22, 2026 12:00pm PST (Wed Dec 23, 05:00 JST).**

## 1. Project name

Counterparty Check: a Rovo agent that checks a vendor against public records

## 2. Elevator pitch (under 200 characters)

Ask Rovo "is this vendor in any public records?" from a service request. It reads the request, checks SEC, layoff and fundraising records and answers with a link for each. No verdict.

## 3. Category and bonus prizes

- Category: **Apps for Business Teams**.
- Bonus prize: **Best Agents (Rovo)**. The app ships a `rovo:agent` (Counterparty Check) and three `action` modules. Two of them (check-company, check-vendor-risk) are general tools that any agent on the site can call, including agents people build themselves in Rovo Studio. The third (read-work-item) lets the agent take the business name from the Jira Service Management request it is opened on.

## 4. Inspiration

Every procurement, finance and legal team has the same small, risky moment: a request comes in to onboard a new vendor or pay a first invoice, and someone has to decide whether the business is what it says. The checking is done by hand in a dozen browser tabs, or skipped. Meanwhile AI answers to "is this company legit?" sound confident and cite nothing. We wanted the opposite: an agent that only says what a public record says, links to that record, and is honest about everything it cannot see.

## 5. What it does

- **In a Jira Service Management request** (a vendor onboarding or legal request): open Rovo, pick Counterparty Check and say "check the vendor on this request". The agent reads the request, takes the business name from it (and says which words it took), and checks it.
- **Three public-record sources:** the SEC company list (CIK, with EDGAR links), SEC Form D private fundraising notices, and state WARN layoff notices.
- **Answers you can check:** every record comes with its link. Records under similar names are listed apart and not counted. "Nothing under this name" is explained as not a warning sign. A source that could not be searched says "Not checked", never "clear". There is no score and no verdict, even when asked "is it safe?".
- **The request keeps the result:** a Counterparty Check panel on the work item shows the last check, so the next agent on the ticket sees it without asking again. Anyone can also run a check from the panel by typing a name.
- **Confluence:** a Counterparty Check macro embeds a check on a vendor onboarding or supplier page.
- **Reusable tools:** check-company and check-vendor-risk are Rovo actions any agent can call.

## 6. How we built it

- **Forge, all native.** `rovo:agent` with its prompt as a resource file, three `action` modules backed by Forge functions on nodejs22.x, a `jira:issuePanel` and a Confluence `macro`, both in UI Kit. No external server.
- **One record layer.** All the rules (name matching, similar names, "not checked" vs "nothing found", links only over https, no verdict) are pure functions in `src/lib.js`, used by the actions, the panel and the macro alike, with 17 unit and static tests that run without an Atlassian account.
- **Least privilege.** `read:jira-work` (only to read the request text the agent is asked about, as the asking user), `storage:app`, and one egress address, `foxapis.com`. Nothing is written to Jira or Confluence.
- **Forge storage.** Answers are cached for 12 hours, so the free record allowance goes further and repeat questions are instant. The last check on a work item is kept as one key per source, because Rovo can run two actions at the same time.

## 7. Challenges we ran into

- **Agents answer from chat history.** In our first test, "check the vendor on this request" checked a company mentioned earlier in the chat. We added the read-work-item action and told the agent to use it whenever the user says "this request".
- **Parallel actions.** Rovo ran check-company and check-vendor-risk at the same time, and the saved result lost one source. We moved to one storage key per source and assemble them on read.
- **Names are not identities.** The SEC writes "Rivian Automotive, Inc. / DE"; our first version listed it as a similar name. The matcher now drops the state tag, with tests for it.
- **Free data has limits.** The record searches allow 10 a day per connection, so the app caches answers and says "Not checked" instead of guessing when the allowance runs out.

## 8. Accomplishments that we're proud of

An agent that refuses to give a verdict and still saves real work: it reads the request, runs three searches and leaves a cited result on the ticket in about twenty seconds. Every sentence it says has a record link behind it.

## 9. What we learned

Rovo agents are strongest when their actions return facts with their sources and their prompt is strict about what may be said. Reusable actions turn one app into tools for every agent on the site.

## 10. What's next

- More public sources: federal contract awards, nonprofit status, more states' layoff notices.
- An optional FoxAPIs key setting for teams that need more than the free daily allowance.
- A Jira automation rule template: when a vendor onboarding request is created, ask the agent and post the result to the panel.

## 11. Built with (tags)

forge, atlassian-forge, rovo, rovo-agents, jira-service-management, jira-cloud, confluence, ui-kit, javascript, node.js, forge-storage, foxapis

## 12. Try it out links

- Install link (judges): **PASTE from Developer Console > Distribution** (see TESTING.md for the steps to paste next to it).
- Repo: https://github.com/OsakaSaul/counterparty-check-forge
- Demo video (YouTube, public, under 5 minutes): **PASTE after recording** (script: VIDEO-SCRIPT.md).

## 13. Explanation field: how the project meets the main technology requirement

Counterparty Check is built on Atlassian Forge and integrates with Rovo, Jira Service Management and Confluence. It ships a `rovo:agent` and three Rovo `action` modules (Forge functions on nodejs22.x); two of the actions are reusable tools for any agent on the site. In Jira Service Management, the agent reads the request it is opened on (`read:jira-work`, as the asking user) and a UI Kit `jira:issuePanel` shows the last check on the request. In Confluence, a UI Kit `macro` embeds a check on a page. Results are cached in Forge storage (`storage:app`) and the one outside call goes to a declared egress address (`foxapis.com`). It runs entirely on Forge: no external server, no Connect.

## 14. Why Apps for Business Teams

The people who onboard vendors and approve first payments are procurement, finance, legal and support teams, and they work in Jira Service Management and Confluence, not in code. The app fits the place they already handle the request.

## 15. Forge experience (if the form asks)

- New Forge modules used for the first time: `rovo:agent`, `action`, Confluence `macro`. We had built a `jira:projectPage` app before.
- What worked well: `forge site provision` gave a full Jira, Jira Service Management, Confluence and Rovo site in minutes; deploy and install from the CLI only.
- What was hard: UI Kit text fields that are controlled by state dropped typing (we made them uncontrolled); custom macro config needs its own submit flow, so we used the classic config panel; two actions running in parallel needed separate storage keys.

## 16. AI tools used

The code, tests and this text were written with an AI coding assistant (Claude Code), directed and reviewed by the author. The app itself uses Rovo for its agent; it calls no other AI service.

## 17. Before you press Submit (Saul)

1. Paste the install link from Developer Console > Distribution (section 12) with the steps in TESTING.md.
2. Record the video with VIDEO-SCRIPT.md, upload to YouTube as public, check it logged out, paste the link.
3. Category: Apps for Business Teams. Bonus: Best Agents.
4. Add yourself as team member and tick the rules box.
5. Submit before Dec 22, 2026 12:00pm PST (Dec 23 05:00 JST).
