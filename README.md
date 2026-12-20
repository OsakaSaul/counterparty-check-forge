# Counterparty Check for Jira Service Management and Confluence

A Rovo agent for procurement, finance, legal and support teams. Before you buy from, pay, onboard or partner with a business, ask it "Is this vendor in any public records?" from a Jira Service Management request, from Rovo chat or from a Confluence page. It answers with the public records filed under that exact name, each with its link, and says plainly when nothing matched or when a search did not run. It gives no score and no verdict.

Built on Atlassian Forge for Codegeist 2026 (Apps for Business Teams).

## What is in it

| Module | What it does |
|---|---|
| `rovo:agent` Counterparty Check | Takes the question, finds the business name (in the question, or in the request it was opened on), runs the actions, answers with links |
| `action` read-work-item | Reads the summary and description of the work item the chat is opened on, as the asking user |
| `action` check-company | SEC company list (CIK): filers under that exact name, with their EDGAR links |
| `action` check-vendor-risk | State WARN layoff notices and SEC Form D private fundraising notices under that exact name |
| `jira:issuePanel` | On any Jira or Jira Service Management work item: the last check made on it (by the agent or by hand), and a box to run a new one |
| `macro` (Confluence) | Embeds a check of one business on a page, for a vendor onboarding page or a supplier list |

check-company and check-vendor-risk are ordinary Rovo actions: other agents on the site, including ones people build in Rovo Studio, can call them as tools.

## Rules the code enforces

In `src/lib.js`, so the agent, the panel and the macro get the same facts:

- A name is not an identifier. A record counts only when its filer or employer name matches the name asked for (legal suffixes and the SEC's state tag aside). Records under other names are listed apart as similar names and count for nothing. Two filers with one name stay two; none is picked.
- "Nothing under this name" is not a warning sign. A search that did not run is "not checked", never "nothing found".
- No record is shown without its link. There is no verdict field.

## Records and limits

Records come from the free, no-key record searches at `https://foxapis.com/mcp/data` (SEC company IDs, SEC Form D notices, state WARN layoff notices from some US states). They allow 10 searches in 24 hours per connection; one full check uses 3. The app keeps each answer for 12 hours in Forge storage, so asking again about the same business uses no search. When the allowance is used up, the answer says "Not checked" for that source.

Not covered: sanctions lists, courts, credit, licences, reviews, people, bank details, businesses outside the US. Never use these records for decisions about a person's credit, employment or housing.

## Permissions

- `read:jira-work`: only the read-work-item action, which reads the summary and description of the work item Rovo was opened on, with the asking user's own permissions.
- `storage:app`: the 12-hour answer cache and the last check per work item.
- One outside address: `foxapis.com`. The business name is sent to it; nothing else from Jira or Confluence is.

Nothing is written to Jira or Confluence.

## Develop

```
npm install
npm test                    # unit and static tests, no Atlassian account needed
npm run validate:manifest   # offline manifest check
forge deploy && forge install
```

## Licence

MIT. See `LICENSE`. Privacy: see `PRIVACY.md`.
