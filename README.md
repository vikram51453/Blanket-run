# Blanket Run — AWS Amplify Static Web Application

**Tagline:** Every Blanket. Every Journey. Every Life Warmer.

**Live Application:** https://blanket-run-vqgarp.amplify.app/

Blanket Run is a centralized social-impact donation logistics platform connecting donors, collection centres, shelters, and volunteers.

## Problem & Solution
- **Problem:** Winter relief drives often suffer from fragmented coordination—donors lack visibility into urgent needs, collection centres track stock manually, and shelters wait without real-time allocation or delivery tracking.
- **Solution:** Blanket Run unifies all five operational roles in one platform with campaign management, donation verification, live hub inventory, smart shelter allocation, and end-to-end volunteer delivery tracking.

## Tech Stack
- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **UI & Visualization:** Lucide Icons, Chart.js
- **Hosting:** AWS Amplify (`amplify.yml`)
- **Storage:** Browser `localStorage` (`blanket_run_platform_v3`, `blanket_run_session_v3`)

## Architecture
- **Hosting:** Deployed as a static website on **AWS Amplify** (`amplify.yml`).
- **Data & Authentication:** Authentication, user sessions, and operational records run locally in browser `localStorage` (`js/mock-data.js`, `js/app.js`, `js/auth.js`). This is a client-side local storage setup and not a production authentication system.
- **Zero Backend Runtime Dependencies:** The frontend runs entirely client-side without calling AWS Lambda, API Gateway, or DynamoDB.

## Accounts (Password: `password123`)
| Role | Name | Email |
| :--- | :--- | :--- |
| Admin | System Administrator | `admin@blanketrun.org` |
| Donor | Donor Account | `donor@blanketrun.org` |
| Collection Centre Manager | Centre Manager (Central Warmth Hub) | `centre@blanketrun.org` |
| Shelter Coordinator | Shelter Coordinator (Hope Night Shelter) | `shelter@blanketrun.org` |
| Volunteer | Volunteer Account | `volunteer@blanketrun.org` |

## Workflow
1. **Campaigns & Onboarding:** Admin creates relief campaigns; Donors, Volunteers, Collection Centre Managers, and Shelter Coordinators sign in or register.
2. **Donations & Verification:** Donors submit blanket donations to an active campaign and collection centre. Centre Managers verify or reject incoming donations, automatically updating centre stock.
3. **Inventory Management:** Collection Centre Managers track available and reserved stock, while Admin monitors inventory across all centres.
4. **Shelter Requests & Allocation:** Shelter Coordinators submit item requests. Admin reviews, approves, and allocates stock from active collection centres, and Centre Managers confirm pickup readiness.
5. **Volunteer Dispatch & Delivery:** Volunteers view `AVAILABLE` delivery tasks, claim a task, and update its status through `PICKED_UP`, `IN_TRANSIT`, and `DELIVERED`, followed by receipt confirmation from the Shelter Coordinator.

## Project Structure
- `amplify.yml` — AWS Amplify static build & hosting configuration
- `index.html` — Public landing page (Hero, Active Campaign, How It Works, Impact Stats, Collection Centres, About, Footer)
- `login.html`, `register.html`, `forgot-password.html` — Authentication & role registration
- `dashboards/admin.html` — Admin Control Tower (12 sections + Smart Allocation)
- `dashboards/donor.html` — Donor Portal (Donation submission & tracking)
- `dashboards/centre.html` — Collection Centre Manager Portal (Verification, Inventory & Pickup handoff)
- `dashboards/shelter.html` — Shelter Coordinator Portal (Requests & Receipt confirmation)
- `dashboards/volunteer.html` — Volunteer Dispatch Portal (Task claiming & Delivery updates)
- `css/` — Modular design system (`global.css`, `components.css`, `landing.css`, `dashboards.css`, `responsive.css`)
- `js/` — Application logic, `localStorage` data store, role controllers, and Chart.js visualizations
