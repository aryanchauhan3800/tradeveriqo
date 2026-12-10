import React, { useEffect, useRef } from "react";
import WorkspaceBackdrop from "./WorkspaceBackdrop.jsx";
import { Activity, AlertCircle, ArrowDown, ArrowDownRight, ArrowRight, ArrowUpRight,
  Bell, BriefcaseBusiness, Check, CheckCircle2, ChevronDown, ChevronLeft,
  ChevronRight, CircleHelp, Clock3, Download, FileCheck2, FileText, Filter,
  LayoutDashboard, LogOut, Menu, MoreHorizontal, Plus, Search, Settings,
  ShieldCheck, SlidersHorizontal, Sparkles, UploadCloud, Users, Wallet,
  X, Zap, ChartNoAxesCombined, RefreshCw, Eye, FileSearch, CircleUserRound,
  CalendarDays, CircleAlert, CheckCheck, Database, ScanText, Bot, Send,
  ClipboardList, Building2, Mail, PanelLeftClose, ArrowUpDown } from "lucide-react";
import { Logo, IconButton, Modal, Field } from "../components/common.jsx";
import { TradeDrawer } from "../components/drawers/TradeDrawer.jsx";
import { ExceptionDrawer } from "../components/drawers/ExceptionDrawer.jsx";

export default function AppShell({ page, mobileNav, setMobileNav, navGroups, go, notify, unmatched, profileOpen, setProfileOpen, notificationsOpen, setNotificationsOpen, selectedTrade, setSelectedTrade, selectedException, setSelectedException, approveException, modal, setModal, createDemoTrade, toast, setToast, children }) {
  const content = useRef(null);
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("glass-in-view");
          observer.unobserve(entry.target);
        }
      }
    });
    content.current.querySelectorAll(".panel, .metric-frame, .metric-card:not(.metric-frame > .metric-card), .metrics-strip, .ai-intro, .audit-banner")
      .forEach(card => observer.observe(card));
    return () => observer.disconnect();
  }, [page]);

  return <div className="app-shell">
    <aside inert={mobileNav ? undefined : ""} className={`sidebar ${mobileNav?"mobile-open":""}`}>
      <div className="sidebar-top"><Logo/><IconButton label="Close menu" onClick={()=>setMobileNav(false)}><X size={18}/></IconButton></div>
      <div className="workspace-switch"><div className="workspace-avatar">NV</div><div><b>Northstar Ventures</b><span>Institutional workspace</span></div><ChevronDown size={15}/></div>
      <nav>{navGroups.map(group=><div className="nav-group" key={group.label}><div className="nav-label">{group.label}</div>{group.items.map(([name,Icon])=><button key={name} className={`nav-item ${page===name?"active":""}`} onClick={()=>go(name)}><Icon size={18}/><span>{name}</span>{name==="Exceptions"&&unmatched>0&&<em>{unmatched}</em>}</button>)}</div>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={17}/></div><b>Need a hand?</b><span>Visit our help centre or contact support.</span><button onClick={()=>notify("Help centre is a demo placeholder.")}>Open help centre <ArrowUpRight size={13}/></button></div><div className="user-profile" onClick={()=>setProfileOpen(!profileOpen)}><div className="user-avatar">AC</div><div className="user-info"><b>Abhishek Chaturvedi</b><span>Trade Operations Analyst</span></div><MoreHorizontal size={18}/>{profileOpen&&<div className="profile-menu"><button onClick={()=>go("Settings")}><Settings size={14}/> Profile settings</button><button onClick={()=>notify("Demo sign out clicked.")}><LogOut size={14}/> Sign out</button></div>}</div></div>
    </aside>
    <main className={page === "Overview" ? "main-area overview" : "main-area"}>
      <WorkspaceBackdrop/>
      <header className="topbar"><div className="topbar-left"><IconButton label="Open navigation" onClick={()=>setMobileNav(true)}><Menu size={19}/></IconButton><Logo/><span className="nav-divider"/><nav className="primary-nav" aria-label="Workspace">{navGroups[0].items.slice(0,4).map(([name])=><button key={name} aria-current={page===name?"page":undefined} onClick={()=>go(name)}>{name}</button>)}</nav></div><div className="topbar-right"><div className="system-status"><i/>All systems operational</div><IconButton label="Search" onClick={()=>{go("Trade matching");setTimeout(()=>document.querySelector(".search-input")?.focus(),50)}}><Search size={18}/></IconButton><div className="relative"><IconButton label="Notifications" onClick={()=>setNotificationsOpen(!notificationsOpen)}><Bell size={18}/><i className="notification-dot"/></IconButton>{notificationsOpen&&<div className="popover notification-pop"><b>Notifications</b><p><span className="dot red"/> 2 high-priority exceptions need review.</p><p><span className="dot green"/> Document ingestion completed.</p><button onClick={()=>{setNotificationsOpen(false);go("Exceptions")}}>View exceptions <ArrowRight size={13}/></button></div>}</div><div className="topbar-divider"/><div className="relative"><button aria-label="Profile menu" aria-expanded={profileOpen} className="top-user" onClick={()=>setProfileOpen(!profileOpen)}><div className="user-avatar small">AC</div><ChevronDown size={14}/></button>{profileOpen&&<div className="profile-menu header-profile"><b>Abhishek Chaturvedi</b><button onClick={()=>{setProfileOpen(false);go("Settings")}}><Settings size={14}/>Profile settings</button><button onClick={()=>{setProfileOpen(false);notify("Demo sign out clicked.")}}><LogOut size={14}/>Sign out</button></div>}</div></div></header>
      <div ref={content} key={page} className={page==="Overview"?"page-content overview-page":"page-content"}>{children}</div>
      <footer className="footer"><span>© 2026 TradeVeriqo Technologies</span><span><i/> Demo environment <span className="footer-sep">·</span> v1.0.0</span></footer>
    </main>
    {mobileNav&&<div className="mobile-scrim" onClick={()=>setMobileNav(false)}/>}
    {selectedTrade&&<TradeDrawer trade={selectedTrade} onClose={()=>setSelectedTrade(null)} onInvestigate={()=>{setSelectedTrade(null);go("AI investigations")}}/>}
    {selectedException&&<ExceptionDrawer item={selectedException} onClose={()=>setSelectedException(null)} onApprove={()=>approveException(selectedException.id)} notify={notify}/>}
    {modal==="newTrade"&&<Modal title="Create a trade record" onClose={()=>setModal("")}><p className="modal-desc">Add a sample internal trade to the demo workspace.</p><div className="form-grid"><Field label="Trade ID" value="Auto-generated" disabled/><Field label="Instrument" value="DEMO Ltd."/><Field label="Quantity" value="100"/><Field label="Price" value="₹500.00"/></div><div className="modal-actions"><button className="btn secondary" onClick={()=>setModal("")}>Cancel</button><button className="btn primary" onClick={createDemoTrade}>Create trade <ArrowRight size={15}/></button></div></Modal>}
    {toast&&<div className="toast"><CheckCircle2 size={17}/>{toast}<button onClick={()=>setToast("")}><X size={14}/></button></div>}
  </div>
}
