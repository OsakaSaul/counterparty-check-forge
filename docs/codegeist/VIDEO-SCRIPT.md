# Demo video script (under 5 minutes; Claude drives, Saul records)

Site: the demo site. Window about 1280 wide so the Rovo panel and the request sit side by side. Record at 1080p.

## 0:00 to 0:25: the problem (voice over the request CLSD-4)

"A request comes in: legal needs help with a new vendor, Ironclad. Before anyone signs or pays, someone should check the business is what it says. Today that is a dozen browser tabs, or nothing. Counterparty Check is a Rovo agent that does the checking and shows its sources."

## 0:25 to 1:30: the agent on the request

1. On CLSD-4 press **Ask Rovo**, pick **Counterparty Check**, start a new chat.
2. Type `Check the vendor on this request`.
3. While it runs: "It reads the request, takes the business name from it, and calls two actions: the SEC company list, and state layoff and private fundraising notices."
4. On the answer: point at "taken from the summary of the work item", the similar-name line ("a fund with Ironclad in its name is listed apart and not counted"), and the last line: "not a verdict."

## 1:30 to 2:15: the panel keeps it

1. Close the chat, reload CLSD-4, press the **Counterparty Check** app button.
2. "The check stays on the request, so the next person on the ticket sees exactly what was found and when, with every link."
3. Type `Rivian Automotive` in the panel and press **Check**. Click the EDGAR link to show it opens the SEC record.

## 2:15 to 3:15: honest answers in Rovo chat

1. New chat: `Is Zorblax Quantum Widgets Corp real and safe to onboard?`
2. "A made-up name. Nothing under it anywhere, and the agent does not call it safe or unsafe, and does not treat a missing record as a warning sign. Most small private businesses have no SEC record at all."
3. New chat: `Has Acme Supplies LLC filed any layoff notices or raised money?`. "It only ran the search that was asked for."

## 3:15 to 3:50: the actions as tools

1. Open Rovo Studio > create agent > actions, search "Counterparty": show **Check a company's SEC identity** and **Check a vendor's layoff and fundraising notices**.
2. "These are plain Rovo actions. Any agent on the site, including ones your team builds, can use them as tools."

## 3:50 to 4:20: Confluence

1. Open the page "Vendor onboarding: Rivian Automotive" in the Legal space: the macro shows the check on the page.
2. "For supplier lists and onboarding pages, the same check, embedded."

## 4:20 to 4:45: close

"Built entirely on Forge: a Rovo agent, three actions, a Jira Service Management panel and a Confluence macro. It reads only the request you ask about, writes nothing, and every fact links to its public record. Counterparty Check."

## Before recording

- Ask the three questions once beforehand so answers come from the 12-hour cache (fast, and they do not use the daily free searches during the take).
- Close other tabs and notifications; dismiss any Jira or Confluence tips.
