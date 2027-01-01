import React from 'react';

export default function NoticeBanner({ disclaimer }) {
  return (
    <section className="notice-banner" aria-label="Verification scope notice">
      <div className="notice-icon" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="notice-body">
        <p className="notice-title">
          Format Validation vs. Live MCA Registration Verification
        </p>
        <p className="notice-text">
          {disclaimer ||
            'This tool performs offline regex and predefined MCA code mapping checks only. It does NOT connect to the Ministry of Corporate Affairs (MCA21) database to confirm whether an entity actually exists, is active/struck off, or matches a legal name.'}
        </p>
        <div className="notice-scopes">
          <span className="scope-chip scope-checked">
            <strong>Checked locally:</strong> Syntax, listing flag, state/UT code, year range, NIC-2004 division, company type &amp; non-zero serial
          </span>
          <span className="scope-chip scope-not-checked">
            <strong>Not checked:</strong> Actual MCA21 registration, live status, legal name &amp; compliance filings
          </span>
        </div>
      </div>
    </section>
  );
}
