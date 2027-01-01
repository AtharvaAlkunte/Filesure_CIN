import React, { useState } from 'react';

export default function ReferenceGuide({ reference }) {
  const [activeTab, setActiveTab] = useState('anatomy');
  const [codeSearch, setCodeSearch] = useState('');

  if (!reference) {
    return (
      <section className="card reference-card">
        <p className="muted-text">Loading format reference mappings…</p>
      </section>
    );
  }

  const query = codeSearch.trim().toLowerCase();
  const stateEntries = Object.entries(reference.state_codes).filter(
    ([code, name]) =>
      !query ||
      code.toLowerCase().includes(query) ||
      name.toLowerCase().includes(query)
  );
  const companyEntries = Object.entries(reference.company_type_codes).filter(
    ([code, name]) =>
      !query ||
      code.toLowerCase().includes(query) ||
      name.toLowerCase().includes(query)
  );
  const nicEntries = Object.entries(reference.nic_2004_divisions).filter(
    ([code, name]) =>
      !query ||
      code.toLowerCase().includes(query) ||
      name.toLowerCase().includes(query)
  );

  return (
    <section className="card reference-card" aria-label="Format and code reference guide">
      <div className="reference-header">
        <div>
          <h2>Format &amp; Predefined MCA Code Guide</h2>
          <p className="muted-text">
            Served directly from the FastAPI backend so validation logic and documentation stay in sync.
          </p>
        </div>
        <div className="reference-tabs" role="tablist">
          {[
            { id: 'anatomy', label: 'CIN & LLPIN Anatomy' },
            { id: 'states', label: `State Codes (${Object.keys(reference.state_codes).length})` },
            { id: 'types', label: `Company Types (${Object.keys(reference.company_type_codes).length})` },
            { id: 'nic', label: `NIC-2004 (${Object.keys(reference.nic_2004_divisions).length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`filter-pill ${activeTab === tab.id ? 'is-active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'anatomy' && (
        <div className="anatomy-grid">
          <div className="anatomy-box">
            <h3>CIN — 21 Characters</h3>
            <p className="mono regex-line">{reference.cin_regex}</p>
            <div className="anatomy-segments">
              <div className="seg seg-blue">
                <span className="seg-sample mono">L</span>
                <span className="seg-meta">Pos 1 · Listing (L/U)</span>
              </div>
              <div className="seg seg-teal">
                <span className="seg-sample mono">17110</span>
                <span className="seg-meta">Pos 2–6 · NIC Industry</span>
              </div>
              <div className="seg seg-purple">
                <span className="seg-sample mono">MH</span>
                <span className="seg-meta">Pos 7–8 · State/UT</span>
              </div>
              <div className="seg seg-amber">
                <span className="seg-sample mono">1973</span>
                <span className="seg-meta">
                  Pos 9–12 · Year ({reference.min_incorporation_year}–{reference.max_incorporation_year})
                </span>
              </div>
              <div className="seg seg-indigo">
                <span className="seg-sample mono">PLC</span>
                <span className="seg-meta">Pos 13–15 · Type</span>
              </div>
              <div className="seg seg-slate">
                <span className="seg-sample mono">019786</span>
                <span className="seg-meta">Pos 16–21 · Reg. No.</span>
              </div>
            </div>
          </div>

          <div className="anatomy-box">
            <h3>LLPIN — 8 Characters</h3>
            <p className="mono regex-line">{reference.llpin_regex}</p>
            <div className="anatomy-segments">
              <div className="seg seg-purple">
                <span className="seg-sample mono">AAB</span>
                <span className="seg-meta">Pos 1–3 · Letters (A–Z)</span>
              </div>
              <div className="seg seg-slate">
                <span className="seg-sample mono">-</span>
                <span className="seg-meta">Pos 4 · Hyphen</span>
              </div>
              <div className="seg seg-teal">
                <span className="seg-sample mono">1234</span>
                <span className="seg-meta">Pos 5–8 · Sequential (0001–9999)</span>
              </div>
            </div>
            <p className="anatomy-note">
              Unlike a CIN, an LLPIN does not encode listing status, state, incorporation year,
              industry, or company type. Those fields are marked <strong>N/A</strong>.
            </p>
          </div>
        </div>
      )}

      {activeTab !== 'anatomy' && (
        <div className="code-lookup-body">
          <input
            type="search"
            className="search-input"
            placeholder="Search code or description…"
            value={codeSearch}
            onChange={(e) => setCodeSearch(e.target.value)}
          />
          <div className="code-grid">
            {activeTab === 'states' &&
              stateEntries.map(([code, name]) => (
                <div key={code} className="code-item">
                  <span className="mono code-chip">{code}</span>
                  <span>{name}</span>
                </div>
              ))}
            {activeTab === 'types' &&
              companyEntries.map(([code, name]) => (
                <div key={code} className="code-item">
                  <span className="mono code-chip">{code}</span>
                  <span>{name}</span>
                </div>
              ))}
            {activeTab === 'nic' &&
              nicEntries.map(([code, name]) => (
                <div key={code} className="code-item">
                  <span className="mono code-chip">{code}</span>
                  <span>{name}</span>
                </div>
              ))}
          </div>
        </div>
      )}
    </section>
  );
}
