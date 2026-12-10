# tradeveriqo

This is the same React/Vite UI reorganized into feature-based modules. Existing screen styling and demo interactions are retained.

## Run
```powershell
npm install
npm run dev
```

## Structure
- `src/App.jsx`: application state, page routing and top-level callbacks.
- `src/layout/AppShell.jsx`: sidebar, top bar, footer, overlays and page frame.
- `src/components/common.jsx`: reusable UI components.
- `src/components/drawers/`: trade and exception detail drawers.
- `src/pages/dashboard/`: overview, trade table, matching and reports.
- `src/pages/documents/`: document upload/list.
- `src/pages/exceptions/`: exception queue.
- `src/pages/investigations/`: AI investigation UI.
- `src/pages/admin/`: audit, team and settings.
- `src/data/demoData.js`: sample data for local UI preview.

## Notes
The app remains a frontend demo using sample data and React state. The next task is connecting its API calls to the Node/Express backend and PostgreSQL.
