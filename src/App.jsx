import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUpDown,
  ChartNoAxesCombined,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Settings,
  Sparkles,
  Users,
} from "lucide-react";
const dashboard = () => import("./pages/dashboard/DashboardPages.jsx");
const Overview = React.lazy(() => dashboard().then((m) => ({ default: m.Overview })));
const TradesPage = React.lazy(() => dashboard().then((m) => ({ default: m.TradesPage })));
const ReportsPage = React.lazy(() => dashboard().then((m) => ({ default: m.ReportsPage })));
import { DocumentsPage } from "./pages/documents/DocumentsPage.jsx";
import { ExceptionsPage } from "./pages/exceptions/ExceptionsPage.jsx";
import { InvestigationsPage } from "./pages/investigations/InvestigationsPage.jsx";
import { AuditPage, SettingsPage } from "./pages/admin/AdminPages.jsx";
import TeamPage from "./pages/admin/TeamPage.jsx";
import AppShell from "./layout/AppShell.jsx";
import Auth from "./components/Auth.jsx";
import { request } from "./api.js";
import { prepare } from "./data/workspace.js";

const navGroups = [
  {
    label: "WORKSPACE",
    items: [
      ["Overview", LayoutDashboard],
      ["Trade matching", ArrowUpDown],
      ["Documents", FileText],
      ["Exceptions", AlertCircle],
      ["Investigations", Sparkles],
    ],
  },
  {
    label: "INSIGHTS",
    items: [
      ["Reports & analytics", ChartNoAxesCombined],
      ["Audit trail", ClipboardList],
    ],
  },
  {
    label: "ADMINISTRATION",
    items: [
      ["Team & access", Users],
      ["Settings", Settings],
    ],
  },
];

export default function App() {
  const [user, setUser] = useState();
  const [message, setMessage] = useState("");
  useEffect(() => {
    let active = true;
    async function session() {
      try {
        const next = await request("session");
        if (active) {
          setMessage("");
          setUser(next);
        }
      } catch (err) {
        if (active) {
          setMessage(err.message);
          setUser(null);
        }
      }
    }
    session();
    window.addEventListener("focus", session);
    return () => {
      active = false;
      window.removeEventListener("focus", session);
    };
  }, []);
  if (user === undefined) return <div className="loading">Opening TradeVeriqo…</div>;
  if (!user) return <Auth onLogin={setUser} message={message} />;
  return (
    <React.Suspense fallback={<div className="loading">Loading workspace…</div>}>
      <Workspace
        key={user.id}
        user={user}
        endSession={(reason) => {
          setMessage(reason);
          setUser(null);
        }}
      />
    </React.Suspense>
  );
}

function Workspace({ user, endSession }) {
  const [page, setPage] = useState("Overview");
  const [mobileNav, setMobileNav] = useState(false);
  const [workspace, setWorkspace] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [tradeFilter, setTradeFilter] = useState("All");
  const [exceptionFilter, setExceptionFilter] = useState("All");
  const [selectedTrade, setSelectedTrade] = useState(null);
  const [selectedException, setSelectedException] = useState(null);
  const [modal, setModal] = useState("");
  const [toast, setToast] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const pending = useRef(false);
  const { trades, exceptions } = useMemo(() => prepare(workspace?.trades || []), [workspace]);
  const open = exceptions.filter((e) => e.status !== "Resolved");
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  async function update(path = "workspace", body, success) {
    if (pending.current) return false;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const next = await request(path, body, user.id);
      setWorkspace(next);
      if (success) setToast(success);
      return true;
    } catch (err) {
      if (err.status === 401) endSession("Sign in again to continue.");
      else setError(err.message);
      return false;
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  useEffect(() => {
    update();
  }, []);
  async function signOut() {
    try {
      await request("logout", {});
      endSession("");
    } catch (err) {
      setError(err.message);
    }
  }
  function go(next, searchTerm = "") {
    setPage(next);
    setQuery(searchTerm);
    setMobileNav(false);
    setSelectedTrade(null);
    setSelectedException(null);
    setModal("");
    setNotificationsOpen(false);
    setProfileOpen(false);
    setError("");
    setTradeFilter("All");
    setExceptionFilter("All");
    window.scrollTo(0, 0);
  }
  if (!workspace)
    return (
      <div className="loading">
        {error || "Reconciling your trades…"}
        {error && (
          <button className="btn secondary" onClick={() => update()}>
            Retry
          </button>
        )}
      </div>
    );

  const shared = {
    go,
    user,
    files: workspace.files,
    trades,
    exceptions,
    open,
    query,
    setQuery,
    setSelectedTrade,
    setSelectedException,
    setModal,
    busy,
    update,
  };
  function screen() {
    switch (page) {
      case "Overview":
        return <Overview {...shared} />;
      case "Trade matching":
        return <TradesPage {...shared} filter={tradeFilter} setFilter={setTradeFilter} />;
      case "Documents":
        return <DocumentsPage files={workspace.files} busy={busy} update={update} />;
      case "Exceptions":
        return <ExceptionsPage {...shared} filter={exceptionFilter} setFilter={setExceptionFilter} />;
      case "Investigations":
        return <InvestigationsPage {...shared} />;
      case "Reports & analytics":
        return <ReportsPage {...shared} />;
      case "Audit trail":
        return <AuditPage rows={workspace.audit} user={user} />;
      case "Team & access":
        return <TeamPage user={user} />;
      case "Settings":
        return <SettingsPage user={user} signOut={signOut} />;
    }
  }
  return (
    <AppShell
      {...shared}
      page={page}
      mobileNav={mobileNav}
      setMobileNav={setMobileNav}
      navGroups={navGroups}
      unmatched={open.length}
      signOut={signOut}
      profileOpen={profileOpen}
      setProfileOpen={setProfileOpen}
      notificationsOpen={notificationsOpen}
      setNotificationsOpen={setNotificationsOpen}
      selectedTrade={selectedTrade}
      selectedException={selectedException}
      modal={modal}
      toast={toast}
      setToast={setToast}
      error={error}
      setError={setError}
    >
      {screen()}
    </AppShell>
  );
}
