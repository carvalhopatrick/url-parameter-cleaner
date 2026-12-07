# URL Parameter Cleaner (Firefox)

Automatically removes specific GET parameters from website URLs based on configurable rules.

## Features

- **Toolbar Popup UI**: Add custom website/parameter rules directly from the extension popup.
- **Toggle & Delete**: Enable or disable individual rules, pause all cleaning with the master switch, or delete rules at any time.
- **Subdomain & Wildcard Matching**: Rules automatically match subdomains (e.g., `reddit.com` matches `www.reddit.com` and `old.reddit.com`). Use `*` to apply a rule across all websites.
- **Advanced Filtering**: Optionally restrict a rule to URLs whose path contains a specific string or that include required parameters (e.g., `list=WL`).

## Default Rules

Comes pre-configured with two toggleable/deletable rules, as examples:

- YouTube: `list=WL&index=` -> Don't open the playlist sidebar when choosing a video from Watch Later (slows down page for large playlists)
- Reddit: `tl=` -> Stop Reddit's auto-translation feature (it's bad and i'm trilingual)

## Installation

https://addons.mozilla.org/en-US/firefox/addon/url-parameter-cleaner/

## License

[GPLv3](LICENSE)

Contributions are welcome.
