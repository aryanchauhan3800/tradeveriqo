import React from "react";
import { Plus, RefreshCw, MoreHorizontal } from "lucide-react";
import { SectionHeading, Status } from "../../components/common.jsx";

// Display order requested for the TradeVeriqo workspace members page.
// Only the names/order supplied by the project owner are treated as confirmed.
const teamMembers = [
  {
    initials: "KV",
    name: "Keerti Vardhan Singh",
    email: "keerti@northstar.example",
    team: "Reconciliation Specialist",
    access: "Member",
  },
  {
    initials: "SS",
    name: "Shubham Singh",
    email: "shubham@northstar.example",
    team: "Trade Operations Analyst",
    access: "Member",
  },
  {
    initials: "AC",
    name: "Abhishek Chaturvedi",
    email: "abhishek@northstar.example",
    team: "Trade Operations Analyst",
    access: "Admin",
  },
  {
    initials: "SG",
    name: "Shubham Gupta",
    email: "Email not provided",
    team: "Not assigned",
    access: "Member",
  },
  {
    initials: "TS",
    name: "Tanya Sharma",
    email: "tanya@northstar.example",
    team: "Middle-Office Team",
    access: "Member",
  },
];

export default function TeamPage({ notify }) {
  return (
    <>
      <SectionHeading
        eyebrow="WORKSPACE ADMINISTRATION"
        title="Team & access"
        description="Manage workspace members, roles and permissions."
        action={
          <button
            className="btn primary"
            onClick={() => notify("Invite member flow is a demo placeholder.")}
          >
            <Plus size={15} /> Invite member
          </button>
        }
      />

      <div className="metrics-strip">
        <div><span>Team members</span><b>05</b></div>
        <div><span>Administrators</span><b>01</b></div>
        <div><span>Pending invites</span><b>02</b></div>
        <div><span>Workspace role</span><b>Admin</b></div>
      </div>

      <div className="panel table-panel">
        <div className="panel-heading">
          <div>
            <h3>Workspace members</h3>
            <p>People with access to Northstar Ventures</p>
          </div>
          <button
            className="btn secondary small"
            onClick={() => notify("Permissions refreshed.")}
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>MEMBER</th>
                <th>ROLE / TEAM</th>
                <th>ACCESS LEVEL</th>
                <th>STATUS</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {teamMembers.map((member) => (
                <tr key={member.name}>
                  <td>
                    <div className="member-cell">
                      <div className="user-avatar small">{member.initials}</div>
                      <div>
                        <b>{member.name}</b>
                        <small>{member.email}</small>
                      </div>
                    </div>
                  </td>
                  <td>{member.team}</td>
                  <td>{member.access}</td>
                  <td><Status value="Active" /></td>
                  <td>
                    <button
                      className="more-btn"
                      aria-label={`Member settings for ${member.name}`}
                      onClick={() => notify(`Member settings for ${member.name} (demo).`)}
                    >
                      <MoreHorizontal size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
