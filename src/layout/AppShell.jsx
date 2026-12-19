import React, { useEffect, useRef } from "react";
import WorkspaceBackdrop from "./WorkspaceBackdrop.jsx";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  LogOut,
  Menu,
  MoreHorizontal,
  Search,
  Settings,
  X,
} from "lucide-react";
import { Logo, IconButton, Modal } from "../components/common.jsx";
import { TradeDrawer } from "../components/drawers/TradeDrawer.jsx";
import { ExceptionDrawer } from "../components/drawers/ExceptionDrawer.jsx";

export default function AppShell({
  page,
  mobileNav,
  setMobileNav,
  navGroups,
  go,
  files,
  unmatched,
  profileOpen,
  setProfileOpen,
  notificationsOpen,
  setNotificationsOpen,
  selectedTrade,
  setSelectedTrade,
  selectedException,
  setSelectedException,
  user,
  signOut,
  exceptions,
  busy,
  update,
  error,
  setError,
  modal,
  setModal,
  toast,
  setToast,
  children,
}) {
  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
  const content = useRef(null);
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("glass-in-view");
          observer.unobserve(entry.target);
        }
      }
    });
    content.current
      .querySelectorAll(
        ".panel, .metric-frame, .metric-card:not(.metric-frame > .metric-card), .metrics-strip, .ai-intro, .audit-banner",
      )
      .forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [page]);

  return (
    <div className="app-shell">
      <aside inert={mobileNav ? undefined : ""} className={`sidebar ${mobileNav ? "mobile-open" : ""}`}>
        <div className="sidebar-top">
          <Logo />
          <IconButton label="Close menu" onClick={() => setMobileNav(false)}>
            <X size={18} />
          </IconButton>
        </div>
        <div className="workspace-switch">
          <div className="workspace-avatar">TV</div>
          <div>
            <b>My workspace</b>
            <span>Private account</span>
          </div>
          <ChevronDown size={15} />
        </div>
        <nav>
          {navGroups.map((group) => (
            <div className="nav-group" key={group.label}>
              <div className="nav-label">{group.label}</div>
              {group.items.map(([name, Icon]) => (
                <button
                  key={name}
                  className={`nav-item ${page === name ? "active" : ""}`}
                  onClick={() => go(name)}
                >
                  <Icon size={18} />
                  <span>{name}</span>
                  {name === "Exceptions" && unmatched > 0 && <em>{unmatched}</em>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">
              <CircleHelp size={17} />
            </div>
            <b>Need a hand?</b>
            <span>See how trade records are compared.</span>
            <button onClick={() => go("Settings")}>
              Matching rules <ArrowUpRight size={13} />
            </button>
          </div>
          <div className="user-profile" onClick={() => setProfileOpen(!profileOpen)}>
            <div className="user-avatar">{initials}</div>
            <div className="user-info">
              <b>{user.name}</b>
              <span>{user.email}</span>
            </div>
            <MoreHorizontal size={18} />
            {profileOpen && (
              <div className="profile-menu">
                <button onClick={() => go("Settings")}>
                  <Settings size={14} /> Profile settings
                </button>
                <button onClick={() => signOut()}>
                  <LogOut size={14} /> Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>
      <main className={page === "Overview" ? "main-area overview" : "main-area"}>
        <WorkspaceBackdrop />
        <header className="topbar">
          <div className="topbar-left">
            <IconButton label="Open navigation" onClick={() => setMobileNav(true)}>
              <Menu size={19} />
            </IconButton>
            <Logo />
            <span className="nav-divider" />
            <nav className="primary-nav" aria-label="Workspace">
              {navGroups[0].items.map(([name]) => (
                <button key={name} aria-current={page === name ? "page" : undefined} onClick={() => go(name)}>
                  {name}
                </button>
              ))}
            </nav>
          </div>
          <div className="topbar-right">
            <div className="system-status">
              <i />
              {busy ? "Updating…" : "Connected"}
            </div>
            <IconButton
              label="Search"
              onClick={() => {
                go("Trade matching");
                setTimeout(() => document.querySelector(".search-input")?.focus(), 50);
              }}
            >
              <Search size={18} />
            </IconButton>
            <div className="relative">
              <IconButton label="Notifications" onClick={() => setNotificationsOpen(!notificationsOpen)}>
                <Bell size={18} />
                <i className="notification-dot" />
              </IconButton>
              {notificationsOpen && (
                <div className="popover notification-pop">
                  <b>Notifications</b>
                  <p>
                    <span className="dot red" /> {unmatched} exceptions awaiting resolution.
                  </p>
                  <button
                    onClick={() => {
                      setNotificationsOpen(false);
                      go("Exceptions");
                    }}
                  >
                    View exceptions <ArrowRight size={13} />
                  </button>
                </div>
              )}
            </div>
            <div className="topbar-divider" />
            <div className="relative">
              <button
                aria-label="Profile menu"
                aria-expanded={profileOpen}
                className="top-user"
                onClick={() => setProfileOpen(!profileOpen)}
              >
                <div className="user-avatar small">{initials}</div>
                <ChevronDown size={14} />
              </button>
              {profileOpen && !mobileNav && (
                <div className="profile-menu header-profile">
                  <b>{user.name}</b>
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      go("Settings");
                    }}
                  >
                    <Settings size={14} />
                    Profile settings
                  </button>
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      signOut();
                    }}
                  >
                    <LogOut size={14} />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <div
          ref={content}
          key={page}
          className={page === "Overview" ? "page-content overview-page" : "page-content"}
        >
          {children}
        </div>
        <footer className="footer">
          <span>© 2026 TradeVeriqo Technologies</span>
          <span>
            <i /> Includes synthetic trades <span className="footer-sep">·</span> v1.0.0
          </span>
        </footer>
      </main>
      {mobileNav && <div className="mobile-scrim" onClick={() => setMobileNav(false)} />}
      {selectedTrade && (
        <TradeDrawer
          trade={selectedTrade}
          onClose={() => setSelectedTrade(null)}
          onInvestigate={() => {
            setSelectedTrade(null);
            setSelectedException(exceptions.find((e) => e.key === selectedTrade.key));
          }}
        />
      )}
      {selectedException && (
        <ExceptionDrawer
          item={selectedException}
          investigate={
            page !== "Investigations" && selectedException.status !== "Resolved"
              ? () => go("Investigations", selectedException.trade)
              : null
          }
          files={files}
          onClose={() => setSelectedException(null)}
          busy={busy}
          onReview={async (status, note) => {
            if (
              await update(
                "reviews/" + selectedException.key,
                { previous: selectedException.status, status, note },
                "Review saved.",
              )
            )
              setSelectedException(null);
          }}
        />
      )}
      {modal === "newTrade" && <NewTrade busy={busy} update={update} close={() => setModal("")} />}
      {error && (
        <div role="alert" className="toast failure">
          <AlertCircle size={17} />
          {error}
          <button aria-label="Dismiss" onClick={() => setError("")}>
            <X size={14} />
          </button>
        </div>
      )}
      {!error && toast && (
        <div role="status" className="toast">
          <CheckCircle2 size={17} />
          {toast}
          <button onClick={() => setToast("")}>
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

function NewTrade({ busy, update, close }) {
  async function submit(e) {
    e.preventDefault();
    const row = Object.fromEntries(new FormData(e.currentTarget));
    if (row.executed_at.length === 16) row.executed_at += ":00";
    row.executed_at += "+05:30";
    if (await update("trades", row, "Trade saved. Matching updated.")) close();
  }
  return (
    <Modal title="New internal trade" onClose={close}>
      <form onSubmit={submit}>
        <div className="form-grid">
          {Object.entries({
            internal_id: "Trade ID",
            execution_ref: "Execution reference",
            broker: "Broker",
            symbol: "Symbol",
            instrument: "Instrument",
          }).map(([field, label]) => (
            <label className="field" key={field}>
              <span>{label}</span>
              <input name={field} required maxLength={field === "internal_id" ? 64 : 120} />
            </label>
          ))}
          <label className="field">
            <span>Side</span>
            <select className="select" name="side">
              <option>BUY</option>
              <option>SELL</option>
            </select>
          </label>
          <label className="field">
            <span>Quantity</span>
            <input name="quantity" type="number" min="1" max="999999999" required />
          </label>
          <label className="field">
            <span>Price (INR)</span>
            <input name="price_inr" type="number" min="0.01" step="0.01" required />
          </label>
          <label className="field">
            <span>Execution time (IST)</span>
            <input name="executed_at" type="datetime-local" step="1" required />
          </label>
          <label className="field">
            <span>Settlement date</span>
            <input name="settlement_date" type="date" required />
          </label>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn secondary" onClick={close}>
            Cancel
          </button>
          <button disabled={busy} className="btn primary">
            Save and run matching
          </button>
        </div>
      </form>
    </Modal>
  );
}
