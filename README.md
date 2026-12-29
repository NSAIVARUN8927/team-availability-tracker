# Team Availability Tracker

A small dashboard that shows each team member as a card with an availability
toggle. Availability is stored in a SQLite database, so it survives a page
refresh or a server restart. Built for the VirtualWorks Full Stack
Development internship (Task 5).

![Desktop screenshot](screenshots/desktop.png)
![Phone screenshot](screenshots/mobile.png)

## How it works

- A `members` table (id, name, role, available) is created on first run and
  seeded with 8 sample members from `members.json`.
- `GET /members` returns the list; `PATCH /members/<id>` changes one
  member's availability.
- The page only flips a card's color and checkbox **after** the server
  replies with `200` and the saved value. While a request is in flight, the
  checkbox is disabled and the card is dimmed so a second click can't fire a
  second request.
- If the request fails (server error, no connection, etc.), the checkbox is
  switched back to what it was before the click, and an error message is
  shown. Nothing on screen is ever left in an unsaved state.
- The "X of Y available" count at the top is always calculated from the
  same `members` array the cards are rendered from, so it can never drift
  out of sync with what's on screen.

## Built with

Python, Flask, SQLite, HTML, CSS, JavaScript (fetch)

## Run it on your computer

Requirements: Python 3.10 or newer.

**Windows (PowerShell):**
```
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python app.py
```

**macOS / Linux:**
```
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python app.py
```

Then open **http://127.0.0.1:5000**

The database file `team.db` is created automatically next to `app.py` the
first time the server runs, and seeded from `members.json`. Delete `team.db`
to reset the data back to the original 8 members.

## API

| Method | Path | What it does |
|---|---|---|
| GET | `/members` | Returns every member as a JSON list: `[{"id": 1, "name": "...", "role": "...", "available": true}, ...]` |
| PATCH | `/members/<id>` | Body `{"available": true}` or `{"available": false}`. Returns the updated member with status `200`. |

Error responses:

| Situation | Status |
|---|---|
| Body isn't valid JSON, isn't an object, or `available` is missing | 400 |
| `available` isn't a real boolean (e.g. `"yes"`, `1`, `null`) | 400 |
| No member with that id | 404 |

Full details, including exact error bodies, are in [`api_contract.md`](api_contract.md).

## How I tested it

1. Started the server, then ran the checker in another terminal:
   ```
   python check_members.py
   ```
   Result:
   ```
   PASS  GET /members answers 200 with a list
   PASS  there are 5 to 8 members
   PASS  every member has id, name, role and available
   PASS  available is a real true/false (not 1/0 or text)
   PASS  PATCH /members/<id> answers 200
   PASS  the PATCH reply holds the saved value
   PASS  the change is saved (GET /members shows it)
   PASS  PATCH with "yes" instead of true/false is refused with 400
   PASS  PATCH with 1 instead of true is refused with 400
   PASS  PATCH with no available field is refused with 400
   PASS  PATCH with null is refused with 400
   PASS  PATCH with a body that is not JSON is refused with 400
   PASS  PATCH for a member that does not exist answers 404
   PASS  switched the member back to the original value
   PASS  the wrong bodies changed nothing (the value is the original again)

   13 passed, 0 failed
   ```
2. Tested the failure path as described in [`failure_testing.md`](failure_testing.md):
   - Started the server with `FAIL_PATCH=1` and clicked a toggle: it
     switched back, showed "Saving failed (FAIL_PATCH=1 test mode)." and
     the count at the top did not change.
   - DevTools → Network → Offline, clicked a toggle: the same switch-back
     and error message happened.
   - Refreshed the page after each test: the cards always showed exactly
     what was in the database, never the failed attempt.
3. Checked the layout against [`mobile_checklist.md`](mobile_checklist.md)
   using DevTools device toolbar at 360×800 and 390×844: one column on a
   phone, no sideways scrolling, and the toggle/label targets are at least
   44×44 px.

## Project structure

```
app.py                Flask server and the two API routes
members.json           Seed data loaded into the database on first run
static/
  index.html            Page markup (title, count, message area, card grid)
  app.js                Fetches members, renders cards, handles the toggle
                         and its success/failure paths
  style.css             Card grid, colors, responsive layout
check_members.py       Script that exercises the API end to end
api_contract.md         Exact request/response shapes for both endpoints
failure_testing.md      Three ways to make a save fail on purpose
mobile_checklist.md     What the responsive layout must satisfy
screenshots/            Desktop and phone screenshots used above
```

## What I learned

- Updating the UI only from the server's confirmed response (not from what
  the user clicked) is what actually prevents the screen from showing a
  state that was never saved.
- Disabling the control and marking the card "pending" while a request is
  in flight is a simple way to stop a second click from racing the first.
- Deriving the available count from the same in-memory list used to render
  the cards, instead of keeping a separate counter, is what guarantees the
  two can never disagree.

## Credits

Starter project structure, API contract, checker script, failure-testing
guide and mobile checklist provided by VirtualWorks for internship
practice.
