import React, { useState } from "react";
import { Activity, AlertCircle, ArrowDown, ArrowDownRight, ArrowRight, ArrowUpRight,
  Bell, BriefcaseBusiness, Check, CheckCircle2, ChevronDown, ChevronLeft,
  ChevronRight, CircleHelp, Clock3, Download, FileCheck2, FileText, Filter,
  LayoutDashboard, LogOut, Menu, MoreHorizontal, Plus, Search, Settings,
  ShieldCheck, SlidersHorizontal, Sparkles, UploadCloud, Users, Wallet,
  X, Zap, ChartNoAxesCombined, RefreshCw, Eye, FileSearch, CircleUserRound,
  CalendarDays, CircleAlert, CheckCheck, Database, ScanText, Bot, Send,
  ClipboardList, Building2, Mail, PanelLeftClose, ArrowUpDown } from "lucide-react";

function Logo(){return <div className="brand"><div className="brand-mark"><Activity size={20}/></div><div><b>tradeveriqo</b><span>TRADE INTELLIGENCE</span></div></div>}

function Status({value}){const cls=(value||"").toLowerCase().replaceAll(" ","-");return <span className={`status ${cls}`}><i/>{value}</span>}

function Priority({value}){return <span className={`priority ${value.toLowerCase()}`}><span/>{value}</span>}

function IconButton({children,label,onClick}){return <button className="icon-btn" title={label} aria-label={label} onClick={onClick}>{children}</button>}

function SectionHeading({eyebrow,title,description,action}){return <div className="section-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</div>}

function MetricCard({label,value,change,icon:Icon,tone="blue",foot}){return <div className="metric-card"><div className="metric-top"><span>{label}</span><div className={`metric-icon ${tone}`}><Icon size={18}/></div></div><div className="metric-value">{value}</div><div className="metric-foot"><span className="trend"><ArrowUpRight size={14}/>{change}</span><span>{foot}</span></div></div>}

function EmptyState({title,description}){return <div className="empty-state"><div className="empty-icon"><FileSearch size={24}/></div><b>{title}</b><span>{description}</span></div>}

function Toggle({defaultOn=false}){const [on,setOn]=useState(defaultOn);return <button className={`toggle ${on?"on":""}`} onClick={()=>setOn(!on)} aria-pressed={on}><i/></button>}

function Field({label,value,disabled=false}){return <label className="field"><span>{label}</span><input defaultValue={value} disabled={disabled}/></label>}

function Modal({title,onClose,children}){return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><div className="modal"><div className="modal-header"><h3>{title}</h3><IconButton label="Close modal" onClick={onClose}><X size={18}/></IconButton></div>{children}</div></div>}

function Detail({label,value}){return <div className="detail-item"><span>{label}</span><b>{value}</b></div>}

export { Logo, Status, Priority, IconButton, SectionHeading, MetricCard, EmptyState, Toggle, Field, Modal, Detail };
