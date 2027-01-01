import React from 'react';

export default function Header({ onToggleReference, referenceOpen }) {
  return (
    <header className="app-header">
      <div className="container header-inner">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M9 12l2 2 4-4m5-3v6c0 4.5-3.2 7.6-8 9-4.8-1.4-8-4.5-8-9V7l8-3 8 3z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div>
            <div className="brand-title-row">
              <h1>CIN &amp; LLPIN Checker</h1>
              <span className="mode-badge" title="Validates format and codes locally without querying MCA21">
                Format Validation Only
              </span>
            </div>
            <p className="brand-subtitle">
              Batch validate and decode Indian corporate &amp; LLP identifiers using regex and predefined MCA mappings.
            </p>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onToggleReference}
          aria-expanded={referenceOpen}
        >
          {referenceOpen ? 'Hide Format Guide' : 'Format & Code Guide'}
        </button>
      </div>
    </header>
  );
}
