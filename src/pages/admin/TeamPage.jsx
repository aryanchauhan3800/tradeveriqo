import React from "react";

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

export default function TeamPage({ user }) {
  return (
    <>
      <SectionHeading
        eyebrow="WORKSPACE ADMINISTRATION"
        title="Team & access"
        description="Only your account has access to this workspace."
      />
      <div className="panel">
        <article className="event-row">
          <div>
            <b>{user.name}</b>
            <p>{user.email}</p>
          </div>
          <Status value="Owner" />
        </article>
        <div className="panel-heading">
          <div>
            <h3>Sample team directory</h3>
            <p>These sample profiles have no workspace access.</p>
          </div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>MEMBER</th>
                <th>ROLE / TEAM</th>
                <th>SAMPLE ROLE</th>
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
