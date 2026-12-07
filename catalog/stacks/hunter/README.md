# Hunter

This stack exposes `hunter_email_finder` and `hunter_email_verifier`. Finder takes `first_name`, `last_name`, and a bare company `domain`. Verifier takes `email`. Results carry Hunter’s score and status. A Finder result with a null address represents no match.

## Bind a worker

Give each client worker its own private RUDI home and secret store. Install this stack and its operator skill into that home. Provide `HUNTER_ACCOUNT_EMAIL` and `HUNTER_API_KEY` there. Store the backup in the client’s password-manager item. Keep private bindings and keys outside the registry. At launch, select the worker’s RUDI home from trusted deployment configuration. Give the worker access only to its assigned stack instance. A shared router configured with one client’s credential would give its callers access to that client’s account.

Run `rudi secrets set HUNTER_API_KEY` with the worker’s `RUDI_HOME` selected and enter the key at its hidden prompt. Configure the account email in the same home. For each call the stack checks the key against Hunter’s account endpoint before transmitting any contact information. A missing or mismatched binding stops the lookup. Every lookup uses a fixed HTTPS origin, disables redirects, and makes one lookup attempt. Finder and Verifier can spend the bound client’s Hunter credits.

Install the shared code once per isolated worker runtime as additional clients are enrolled. Choose a distinct Hunter account for each client when credit and data ownership must be separate. Multiple keys for the same Hunter account can share the same credits.

Run `npm ci` and `npm test` from the stack directory. The tests use local fixtures. Hunter’s public test API key returns sample results on the lookup endpoints and cannot establish a production account binding. [Hunter API documentation](https://hunter.io/api-documentation/v2)

## Background Compute jobs

The optional job entry point runs on Node 22.13 or newer. Register a Compute service with one attempt and a timeout of at least 60 seconds. Its command takes the Node binary, `src/compute-job.mjs`, the registered service name, the Compute jobs database path, the installed router's `router-mcp.js` path and the client's private RUDI home, in that order. Use absolute paths in the registered service. The router must list only the two Hunter tools in that home.

Enqueue one lookup with a unique idempotency key and a JSON payload such as `{"tool":"hunter_email_verifier","arguments":{"email":"alex@example.org"}}`. The worker reads only the matching running job through a read-only database connection and dispatches one lookup through the scoped router. Its result is written to `results/<job-id>.json` in that client's private home. A `.started` file without a result means dispatch may have happened. Inspect the job before submitting another lookup.
