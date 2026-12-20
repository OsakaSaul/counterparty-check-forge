# Privacy: Counterparty Check (Forge app)

What the app handles, and where it goes.

- **Sent outside Atlassian:** the business name you ask about (typed, or taken from the work item by the agent) is sent to `foxapis.com` to search public records. Nothing else from Jira or Confluence is sent.
- **Read from Jira:** when the agent is asked about "this request", it reads the work item's summary and description with your own permissions, to find the business name. That text stays inside the app's answer to you.
- **Stored (Forge storage, on Atlassian):** the public records found for a business name (kept 12 hours so a repeat question uses no search) and the last check made on a work item (the name, the time and the records). No personal data about you is stored.
- **Not stored, not sent:** assignees, reporters, comments, attachments, page content.
- **Who runs foxapis.com:** FoxAPIs. Its record searches log the request to count the daily free allowance.

Questions or a removal request: open an issue at https://github.com/OsakaSaul/counterparty-check-forge/issues .
