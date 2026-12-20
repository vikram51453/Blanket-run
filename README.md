# Blanket Run — Frontend Prototype

**Tagline:** Every Blanket. Every Journey. Every Life Warmer.

Blanket Run is a centralized social-impact donation logistics platform connecting donors, collection centres, shelters, and volunteers. This repository contains the **frontend-only** prototype built for an AWS Hackathon demonstration using HTML5, CSS3, Vanilla JavaScript, Lucide Icons, and Chart.js.

## Important Prototype Notice
- **No AWS Resources Created:** No Lambda, DynamoDB, Amplify, or backend APIs are configured in this phase.
- **Demo Data Only:** All records and authentication are simulated locally using browser `localStorage` (`js/mock-data.js`).
- **AWS Lambda Ready:** Data operations are isolated inside `window.BlanketRunApp` (`js/app.js` & `js/mock-data.js`) so REST/API Gateway + AWS Lambda calls can replace `localStorage` without rewriting dashboard UI controllers.

## Demo Accounts (Password: `demo`)
| Role | Name | Email |
| :--- | :--- | :--- |
| Admin | Priya Nair | `admin@blanketrun.demo` |
| Donor | Arun Kumar | `arun@blanketrun.demo` |
| Collection Centre Manager | Meena Sundaram (Salem) | `salem@blanketrun.demo` |
| Shelter Coordinator | Lakshmi Narayanan (Hope Shelter) | `hope@blanketrun.demo` |
| Volunteer | Karthik Raj | `karthik@blanketrun.demo` |

## Project Structure
- `index.html` — Public landing page (Hero, Active Campaign, How It Works, Impact Stats, Collection Centres, About, Footer)
- `login.html`, `register.html`, `forgot-password.html` — Demo authentication & role registration
- `dashboards/admin.html` — Admin Control Tower (12 sections + Smart Allocation)
- `dashboards/donor.html` — Donor Portal (7 sections + Donation submission & tracking)
- `dashboards/centre.html` — Collection Centre Manager Portal (8 sections + Verification & Pickup handoff)
- `dashboards/shelter.html` — Shelter Coordinator Portal (7 sections + Requests & Receipt confirmation)
- `dashboards/volunteer.html` — Volunteer Dispatch Portal (7 sections + Claiming & Proof of delivery)
- `css/` — Modular design system (`global.css`, `components.css`, `landing.css`, `dashboards.css`, `responsive.css`)
- `js/` — Application logic, mock data adapter, role controllers, and Chart.js visualizations
