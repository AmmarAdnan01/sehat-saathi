# Account API v1

Base: `https://sehatsaathi-api.ammaradnan.com/api/v1` (proposed, not yet deployed). Send `Accept: application/json` and `Content-Type: application/json`; authenticated requests use `Authorization: Bearer <token>`.

| Method / path | Input | Response / access |
|---|---|---|
| POST /register | email, password, password_confirmation | 201 `{user, token}`; 5/minute/IP |
| POST /login | email, password | 200 `{user, token}`; 5/minute/IP |
| POST /forgot-password | email | 200 generic message; 3/minute/IP |
| GET /me | — | 200 `{user}`; authenticated, verification not required |
| POST /logout | — | 204; revokes current token |
| POST /email/verification-notification | — | 200 message; authenticated; 3/minute/IP |
| PATCH /profile | name, goal | 200 `{user}`; verified account |
| PUT /password | current_password, password, password_confirmation | 204; verified; revokes all tokens; 5/minute/IP |
| DELETE /account | password | 204; authenticated; deletes own account; 5/minute/IP |

`User`: id, name (empty before onboarding), email, email_verified_at (nullable ISO timestamp), goal (`management`, `prevention` or null), onboarding_completed_at (nullable ISO timestamp), created_at and updated_at. Password hashes and remember tokens are never serialized. Tokens expire after 30 days and require login again; there is no refresh-token endpoint.

Profile: preferred name 1–80 characters and a supported goal are required together. First successful update completes onboarding. The endpoint ignores extra fields and derives the owner from authentication; email and verification cannot be edited. Passwords require at least 10 characters and matching confirmation; bcrypt inputs longer than 72 bytes or containing a null byte are rejected before hashing. Email input is trimmed and lowercased on registration, login and recovery.

Errors: 401 unauthenticated/expired token; 403 unverified account or invalid signed link; 422 `{message, errors: {field: [messages]}}`; 429 throttled; 5xx server failure. App retains the session on connection failures and clears it for 401, explicit local sign-out, or successful password change/deletion. Sign-out removes the device token immediately and then attempts server revocation; if offline, the app explains that the server token will expire automatically. Requests time out after 15 seconds.

Browser routes: `/email/verify/{id}/{hash}` uses a 60-minute signed URL. `/reset-password/{token}?email=...` renders a CSRF-protected reset form; links expire after 60 minutes and are single-use. Reset revokes all sessions. Users return to the app manually. `/privacy` carries the full prototype privacy notice. There is no public web login or session cookie used by the mobile app.

Generated email links use the configured APP_URL as their canonical origin; request Host headers cannot replace the destination. Mail delivery uses synchronous Laravel notifications. An initial mail failure does not discard the newly created account; users can request another verification email. Recovery responses remain generic even when delivery fails. Check private server logs for mail errors; never log bearer tokens or request password bodies.


## Glucose records (release 1.1)

All routes require authenticated verified accounts. Ownership always derives from the token.

| Method / path | Behaviour |
|---|---|
| POST /glucose-readings | Create using client UUID and operation_id UUID; duplicate UUID returns current server record without overwriting it |
| GET /glucose-readings/{uuid} | Read own record, including a deletion marker; another account receives 404 |
| PUT /glucose-readings/{uuid} | Full replacement of mutable fields using current revision and fresh operation_id |
| DELETE /glucose-readings/{uuid} | Mark deleted using revision and operation_id; no resurrection of deleted UUIDs |
| GET /glucose-readings/changes?after=0 | Ordered change snapshots, up to 100; returns records, cursor and has_more |

Mutation fields: uuid on create; operation_id; value (positive decimal, up to 3 decimal places, maximum 999999999 as a storage limit); unit mg/dL or mmol/L; measured_at (ISO timestamp, not future); timezone_offset (minutes east of UTC, -840..840); nullable context (fasting, before_meal, after_meal, bedtime, other); nullable note up to 500 characters. Edits/deletes require revision. Unknown submitted fields are ignored.

Success returns `{record}` with uuid, numeric value, unit, measured_at (UTC ISO), timezone_offset, context, note, integer revision and deleted. Repeating the latest operation ID is idempotent. Stale mutations return 409 `{record}` so the client can retain its draft and resolve. A different account never sees this conflict record. Deleted UUIDs remain reserved.

The change feed is an event stream, not a list of current readings: apply records in order and retain the highest revision per UUID. Commit the returned cursor only after persisting every record in the page. Deleted readings remain in internal history until account deletion. Account deletion cascades through both tables. API storage is access-controlled, not end-to-end encrypted.
