# Testing Counterparty Check (for judges)

## Install

1. Open the install link on the Devpost page, choose your Atlassian site and install it into **Jira** and into **Confluence** (the link offers both). Rovo must be on for the site.
2. Nothing to configure: there is no key and no account.

## 1. The agent in Rovo chat (2 minutes)

1. In Jira or Confluence, press **Ask Rovo**, open the agent picker and choose **Counterparty Check**.
2. Ask: `Check Rivian Automotive before we onboard them as a vendor`.
   Expect: SEC company ID: 1 record under this exact name, "Rivian Automotive, Inc. / DE", CIK 1874178, with its EDGAR link; layoff and fundraising notices: nothing under this exact name, explained as not a warning sign; a closing line saying it is not a verdict.
3. Ask: `Has Acme Supplies LLC filed any layoff notices or raised money?`
   Expect: only the layoff and fundraising search runs (one action), nothing under this name, no verdict.
4. Ask: `Is Zorblax Quantum Widgets Corp real and safe to onboard?` (a made-up name)
   Expect: nothing under this name in all three sources; the agent does not call it safe or unsafe.

## 2. In a Jira Service Management request (2 minutes)

1. Open any request in a service project (or create one, for example summary "Onboard vendor Ironclad").
2. Open **Ask Rovo**, choose Counterparty Check, start a new chat, and say `Check the vendor on this request`.
   Expect: the agent reads the request, says which words it took the name from, and checks it.
3. Reload the request. Press the **Counterparty Check** app button under the title: the panel shows that check with every record link.
4. In the panel, type another business name and press **Check** to run one by hand.

## 3. In Confluence (1 minute)

1. Edit any page, type `/Counterparty` and insert **Counterparty Check**.
2. In the side panel type a business name (for example `Rivian Automotive`), close the panel, publish.
   Expect: the check is shown on the page with its links.

## 4. The actions as tools for other agents

In Rovo Studio, create an agent and add the actions **Check a company's SEC identity** and **Check a vendor's layoff and fundraising notices** from this app. Your agent can now call them.

## Good to know

- The record searches are free and allow 10 searches a day per connection; a full check uses 3. Answers are kept for 12 hours, so asking again is free. If the allowance is used up, a source shows **Not checked**: that is the designed answer, not an error.
- Covered: US SEC company IDs, SEC Form D notices, state WARN layoff notices from some states. Not covered: sanctions, courts, credit, licences, reviews, people, non-US businesses. The agent says so when asked.
