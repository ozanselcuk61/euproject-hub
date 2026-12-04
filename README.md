# EUProject Hub

Modern web platform for managing Erasmus+ (KA220, KA210, KA15X, KA171, Sport) and EU-funded projects.

## Features
- **Project Management**: Multi-project dashboard, KA220/KA210 templates, Gantt chart, partner map, and timeline.
- **Partner Collaboration**: Dual-contact partner records, email invitations, and shared project access.
- **Work Packages & Activities**: Expandable WPs with nested activities, deadlines, and progress tracking.
- **Task Management**: Kanban board, list, and monthly calendar views with filters and deadline reminders.
- **Lump-Sum Budget & Finance**: WP and partner allocations, transfer history, and EU 20% management cap alerts.
- **Documents**: Folder organization, drag-and-drop uploads via Firebase Storage.
- **Dissemination & Meetings**: Activity logging, TPM/online meeting planner, and AI final report generation with PDF/CSV/JSON export.

## Stack
- Static frontend: Vanilla HTML, CSS, JavaScript
- Backend services: Firebase Auth, Cloud Firestore, Firebase Storage, Cloud Functions
- Payments & Email: Stripe Checkout, EmailJS

## Local Development
Serve the root directory with any static HTTP server (e.g., `npx serve .` or `python3 -m http.server 8000`) and open `index.html` or `app.html`.