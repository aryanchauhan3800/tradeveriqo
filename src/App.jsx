import React, { useMemo, useRef, useState } from "react";
import { AlertCircle, ArrowUpDown, ChartNoAxesCombined, ClipboardList, FileText, LayoutDashboard, Settings, Sparkles, Users } from "lucide-react";
import { initialTrades, initialExceptions } from "./data/demoData.js";
import { Overview, TradesPage, ReportsPage } from "./pages/dashboard/DashboardPages.jsx";
import { DocumentsPage } from "./pages/documents/DocumentsPage.jsx";
import { ExceptionsPage } from "./pages/exceptions/ExceptionsPage.jsx";
import { InvestigationsPage } from "./pages/investigations/InvestigationsPage.jsx";
import { AuditPage, SettingsPage } from "./pages/admin/AdminPages.jsx";
import TeamPage from "./pages/admin/TeamPage.jsx";
import AppShell from "./layout/AppShell.jsx";

export default function App() {
  const [page,setPage]=useState("Overview");
  const [mobileNav,setMobileNav]=useState(false);
  const [trades,setTrades]=useState(initialTrades);
  const [exceptions,setExceptions]=useState(initialExceptions);
  const [query,setQuery]=useState("");
  const [tradeFilter,setTradeFilter]=useState("All");
  const [exceptionFilter,setExceptionFilter]=useState("All");
  const [selectedTrade,setSelectedTrade]=useState(null);
  const [selectedException,setSelectedException]=useState(null);
  const [modal,setModal]=useState("");
  const [toast,setToast]=useState("");
  const [files,setFiles]=useState([]);
  const [uploadSource,setUploadSource]=useState("Broker confirmation");
  const [dateRange,setDateRange]=useState("Last 7 days");
  const fileRef=useRef(null);
  const [notificationsOpen,setNotificationsOpen]=useState(false);
  const [profileOpen,setProfileOpen]=useState(false);

  const notify=(msg)=>{setToast(msg);window.clearTimeout(window.__tvToast);window.__tvToast=window.setTimeout(()=>setToast(""),3000)};
  const navGroups=[
    {label:"WORKSPACE",items:[["Overview",LayoutDashboard],["Trade matching",ArrowUpDown],["Documents",FileText],["Exceptions",AlertCircle],["AI investigations",Sparkles]]},
    {label:"INSIGHTS",items:[["Reports & analytics",ChartNoAxesCombined],["Audit trail",ClipboardList]]},
    {label:"ADMINISTRATION",items:[["Team & access",Users],["Settings",Settings]]}
  ];
  const filteredTrades=useMemo(()=>trades.filter(t=>(tradeFilter==="All"||t.status===tradeFilter)&&`${t.id} ${t.counterparty} ${t.instrument} ${t.issue}`.toLowerCase().includes(query.toLowerCase())),[trades,tradeFilter,query]);
  const filteredExceptions=useMemo(()=>exceptions.filter(e=>(exceptionFilter==="All"||e.status===exceptionFilter)&&`${e.id} ${e.trade} ${e.counterparty} ${e.issue}`.toLowerCase().includes(query.toLowerCase())),[exceptions,exceptionFilter,query]);
  const matched=trades.filter(t=>t.status==="Matched").length;
  const unmatched=trades.filter(t=>t.status==="Unmatched").length;
  const pending=trades.filter(t=>t.status==="Pending").length;

  function go(p){setPage(p);setQuery("");setMobileNav(false);setSelectedTrade(null);setSelectedException(null)}
  function approveException(id){setExceptions(old=>old.map(e=>e.id===id?{...e,status:"Resolved"}:e));setTrades(old=>old.map(t=>t.id===exceptions.find(e=>e.id===id)?.trade?{...t,status:"Matched"}:t));setSelectedException(null);setModal("");notify("Exception marked as resolved. Audit event recorded.");}
  function uploadSelected(e){const picked=Array.from(e.target.files||[]);if(!picked.length)return;const added=picked.map((f,i)=>({id:`DOC-${Date.now()+i}`,name:f.name,size:(f.size/1024).toFixed(0)+" KB",source:uploadSource,status:"Uploaded",date:"Just now",file:f}));setFiles(old=>[...added,...old]);notify(`${picked.length} document${picked.length>1?"s":""} uploaded to the demo workspace.`);e.target.value=""}
  function createDemoTrade(){const id=`TRD-${1025+trades.length-initialTrades.length}`;setTrades(old=>[{id,counterparty:"New broker",instrument:"DEMO Ltd.",type:"Equity",quantity:"100",price:"₹500.00",brokerPrice:"₹500.00",date:"09 Dec 2026",status:"Pending",risk:"Low",issue:"Awaiting confirmation"},...old]);setModal("");notify("Demo trade created.");}
  function renderPage() {
    switch (page) {
      case "Overview": return <Overview trades={trades} exceptions={exceptions} matched={matched} unmatched={unmatched} pending={pending} go={go} setSelectedTrade={setSelectedTrade} setSelectedException={setSelectedException} setModal={setModal} />;
      case "Trade matching": return <TradesPage trades={filteredTrades} query={query} setQuery={setQuery} filter={tradeFilter} setFilter={setTradeFilter} setSelectedTrade={setSelectedTrade} setModal={setModal} />;
      case "Documents": return <DocumentsPage files={files} fileRef={fileRef} onUpload={uploadSelected} source={uploadSource} setSource={setUploadSource} notify={notify} />;
      case "Exceptions": return <ExceptionsPage exceptions={filteredExceptions} query={query} setQuery={setQuery} filter={exceptionFilter} setFilter={setExceptionFilter} setSelectedException={setSelectedException} notify={notify} />;
      case "AI investigations": return <InvestigationsPage exceptions={exceptions} setSelectedException={setSelectedException} go={go} />;
      case "Reports & analytics": return <ReportsPage trades={trades} exceptions={exceptions} dateRange={dateRange} setDateRange={setDateRange} />;
      case "Audit trail": return <AuditPage />;
      case "Team & access": return <TeamPage notify={notify} />;
      case "Settings": return <SettingsPage notify={notify} />;
      default: return null;
    }
  }

  return (
    <AppShell
      page={page} mobileNav={mobileNav} setMobileNav={setMobileNav}
      navGroups={navGroups} go={go} notify={notify} unmatched={unmatched}
      profileOpen={profileOpen} setProfileOpen={setProfileOpen}
      notificationsOpen={notificationsOpen} setNotificationsOpen={setNotificationsOpen}
      selectedTrade={selectedTrade} setSelectedTrade={setSelectedTrade}
      selectedException={selectedException} setSelectedException={setSelectedException}
      approveException={approveException} modal={modal} setModal={setModal}
      createDemoTrade={createDemoTrade} toast={toast} setToast={setToast}
    >
      {renderPage()}
    </AppShell>
  );
}
