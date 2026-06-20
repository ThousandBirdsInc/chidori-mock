# @chidori-mock/hub

Navigation hub for the Chidori mock packages. The hub embeds each existing React review app with its own seeded in-memory service instance and provides a home page for moving between virtual apps.

## Included Apps

- Google Calendar: `@chidori-mock/google-calendar`
- Gmail: `@chidori-mock/gmail`
- Salesforce: `@chidori-mock/salesforce`
- Slack: `@chidori-mock/slack`
- Linear: `@chidori-mock/linear`

## Review

Run verification:

```sh
npm run build
npm test
```

Start the hub:

```sh
npm run dev:hub
```

Then open `http://127.0.0.1:5178/`.

The home page links to each embedded app. Each app also shows its standalone dev command and URL.
