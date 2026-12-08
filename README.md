# SwiftParcel · Courier Booking & Tracking System

**Mahavir Makwana · 24DCE065 · CHARUSAT / CSPIT · ITUE301 · Set A · 20 marks**

Customers book shipments from operational hubs and track their own parcels. Agents advance delivery status and manage hub availability. The production UI, API and database were exercised together on 8 December 2026.

## Run locally

Tested with Node 24, npm 11 and a running local MongoDB service. From the repository root on Windows, run the following once. Skip the two copy commands when the local environment files already exist.

```powershell
npm.cmd --prefix backend ci
npm.cmd --prefix frontend ci
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Paste the generated value into `JWT_SECRET` in `backend/.env`. Set `SEED_CUSTOMER_PASSWORD` and `SEED_AGENT_PASSWORD` to two local passwords of at least eight characters. Use `MONGO_URI=mongodb://127.0.0.1:27017/swiftparcelDB`, `PORT=3000` and `VITE_API_URL=http://localhost:3000/api/v1`. Start MongoDB, then seed before starting the API. Seeding preserves existing accounts, passwords and hub states.

```powershell
npm.cmd --prefix backend run seed
npm.cmd --prefix backend start
```

In a second terminal run `npm.cmd --prefix frontend run dev`. The customer and agent accounts are `customer@swiftparcel.test` and `agent@swiftparcel.test`. Their passwords are local to this installation. Customers can also register through the sign-in screen.

| Service | URL or command |
|---|---|
| Development UI | http://localhost:5173 |
| Production preview | Run `npm.cmd --prefix frontend run build`, then `npm.cmd --prefix frontend run preview`. Open http://localhost:4173 |
| API | http://localhost:3000/api/v1/hubs |
| Direct API entry | In `backend`, run `node server.js` |

## Structure and examination coverage

| Task | Implementation | Verification |
|---|---|---|
| 1 · React | `frontend/src/{pages,components,context}`. React Router serves sign-in/registration, booking, My Parcels and the agent dashboard. Context persists customer, role and JWT. Controlled inputs derive the estimate during render. | Registration, login, refresh, route guards, mobile layout and logout passed. |
| 2 · Integration | Fetch service supplies bearer tokens. My Parcels handles loading and errors, filters locally and updates one parcel on cancellation. React.lazy and Suspense load AgentPanel on demand. | Real browser bookings, filters, cancellation and chunk requests captured. |
| 3 · REST and JWT | `backend/{controllers,routes,middleware}`. Express, bcryptjs, jsonwebtoken, dotenv and CORS. | Eight required endpoints exercised, including role and ownership failures. |
| 4 · MongoDB | `backend/{models,config,scripts}`. Mongoose schemas, server pricing, atomic status writes and idempotent seeding. | Database-backed tests and a saved Parcel in Compass. |
| 5 · Performance | `backend/{events,listeners,config}`. node-cache and a shared native EventEmitter. | Three independent MISS/HIT pairs and time-ordered notification logs. |

## REST API

All paths below use the prefix `/api/v1`. Success wraps the result in `{ "success": true, "data": ... }`. Errors return `success: false` and a message. Authenticated requests use `Authorization: Bearer <token>`.

| Method and resource | Access | Example JSON body or result |
|---|---|---|
| POST /auth/register | Public | `{"name":"Exam Customer","email":"reader@example.test","password":"<local-password>"}` |
| POST /auth/login | Public | `{"email":"reader@example.test","password":"<local-password>"}` → customer and one-hour JWT |
| GET /hubs | Public | Hub array and X-Cache header |
| PATCH /hubs/:id | Agent | `{"isOperational":true}` sets the state. An empty body toggles it. |
| POST /parcels | Customer | `{"originHubId":"<hub ObjectId>","destinationCity":"Rajkot","weightKg":2,"serviceType":"express"}` |
| GET /parcels/my | Customer | Own parcels, newest first, including origin name and city |
| PATCH /parcels/:id/cancel | Customer owner | Empty body. Send the parcel ObjectId. |
| PATCH /parcels/:id/status | Agent | `{"status":"in-transit"}`. Accepts parcel ObjectId or tracking ID. |

**HTTP statuses.** 200 for reads, login and updates, 201 for registration and booking, 400 for validation and illegal transitions, 401 for invalid credentials or tokens, 403 for denied roles or ownership, 404 for missing resources, 409 for duplicate keys and 500 for unexpected errors.

**Middleware order.** Request logger → CORS → JSON parser → versioned routers → notFound → errorHandler. Protected routes verify JWT, check roles, then validate input where applicable. The logger reads the final status on the response finish event.

**Richardson Maturity Model, Level 2.** Resource URLs identify hubs and parcels.
GET, POST and PATCH express operations, with HTTP status codes communicating outcomes.

## Data model and business rules

All three collections use the exact singular names and include createdAt and updatedAt. Customer stores a name, unique normalized email, hidden bcrypt hash, optional phone and customer/agent/admin role. Public registration always creates a customer. Hub stores a name, city, six-digit pincode and operational flag. Parcel stores a unique SP tracking ID, two ObjectId references, destination, weight, service, charge and status. A compound index on `{customerId:1, createdAt:-1}` supports ordered customer history.

Booking validates an operational hub and a numeric weight of 0.1–30 kg. Standard charge is rounded from 50 + 20 × weight. Express applies a 1.5 multiplier before rounding. A 2 kg express parcel costs **₹135**. The server assigns price, owner, tracking ID and initial status.

Only a booked parcel can be cancelled. Delivery advances booked → in-transit → out-for-delivery → delivered. Atomic updates match the expected previous status. Cancelled and delivered parcels are terminal.

## Production bundles

Raw JavaScript bytes measured from the emitted files. The static baseline is available at commit `ff1a885`.

| Build | Main bundle | Main bytes | Agent chunk |
|---|---|---:|---|
| Static import | index-D6MqkPIW.js | 285,559 | Included in main |
| Lazy import | index-ayVuZzHQ.js | 283,795 | AgentPanel-F3MVA38u.js, 3,081 bytes |

Main JavaScript decreased by **1,764 bytes (0.618%)**. The browser trace recorded only the main script before agent navigation and the separate chunk on agent login under emulated Slow 3G. See [browser network trace](evidence/lazy-network.json), [static output](evidence/build-static.txt) and [lazy output](evidence/build-lazy.txt).

## Hub cache measurements

node-cache stores `hubs:all` for 60 seconds. Every successful agent update invalidates this entry. A version check prevents an older in-flight query from repopulating the cache after an update. Node Fetch timed local requests through JSON decoding. Each trial started with an agent PATCH, then two GETs verified the response headers and updated contents.

| Trial | MISS (ms) | HIT (ms) |
|---|---:|---:|
| 1 | 6.989 | 3.223 |
| 2 | 7.728 | 2.549 |
| 3 | 13.590 | 10.478 |
| Average | 9.436 | 5.417 |

Cache hits had lower end-to-end latency in all three local trials. [Raw responses, headers and test results](evidence/api-results.json)

## Notifications and scaling

After persistence, the API emits parcel-booked with the tracking ID, destination and email. A listener registered at startup starts its two-second timer, yields and catches errors locally. The first test booking returned in 48.345 ms. The logger recorded 201 at 08:15:03.506 UTC and notification completion at 08:15:05.510 UTC. [Server transcript](evidence/server-console.txt)

Three backend instances would hold independent hub caches, allowing stale entries after invalidation.
A shared Redis cache gives all instances the same entries and invalidations.
In-process events stay on one instance and can disappear during failure.
RabbitMQ or Redis-backed BullMQ can persist notification jobs for separate workers while stateless API instances sit behind a load balancer.

## Testing, screenshots and report

Run `npm.cmd --prefix backend test` with MongoDB running. The script creates a unique temporary database, seeds it, launches an API instance on an available port, records responses and timings, and removes its own database. Local measurements vary across runs.

**Executed:** 43 API checks and 11 production-browser workflow checks passed. These include role enforcement, forged booking fields, owner isolation, populated and sorted results, cancelled/delivered terminal states, concurrent transitions, cache invalidation, mobile layout and customer/agent workflows. [API details](evidence/api-results.json) · [Browser details](evidence/browser-results.json) · [Dashboard](evidence/my-parcels.png) · [Compass](evidence/compass-parcel.png)

Import [the Postman collection](evidence/SwiftParcel.postman_collection.json). Set the seed passwords as **local** variables. Run Customer login, Agent login and List hubs. Send Book 2 kg express parcel to capture HTTP 201. Send Invalid weight for HTTP 400. Use the response Headers tab for List hubs after Set hub operational and invalidate cache. Record MISS and then HIT, repeat three times and average each column. Book a fresh parcel before testing cancellation after a status change.

The [PDF report](24DCE065_SetA_Report.pdf) includes the Postman booking, validation and cache headers, plus the Slow 3G Network capture. Rebuild it with `python evidence/capture-report.py` using ReportLab and Pillow.
