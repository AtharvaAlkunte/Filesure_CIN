import React from 'react';

const FILTER_OPTIONS = [
  { id: 'all', label: 'All' },
  { id: 'valid', label: 'Valid' },
  { id: 'invalid', label: 'Invalid' },
  { id: 'cin', label: 'Companies (CIN)' },
  { id: 'llpin', label: 'LLPs (LLPIN)' },
  { id: 'listed', label: 'Listed' },
  { id: 'unlisted', label: 'Unlisted' },
];

function NaCell({ title = 'Not applicable' }) {
  return (
    <span className="na-text" title={title}>
      N/A
    </span>
  );
}

export default function ResultsTable({
  results,
  totalCount,
  activeFilter,
  onSelectFilter,
  searchQuery,
  onSearchChange,
  onDownloadFilteredCsv,
}) {
  return (
    <section className="card results-card" aria-labelledby="results-heading">
      <div className="results-toolbar">
        <div className="results-title-group">
          <h2 id="results-heading">Validation Results</h2>
          <span className="count-pill">
            Showing {results.length} of {totalCount}
          </span>
        </div>

        <div className="results-controls">
          <label htmlFor="results-search" className="sr-only">
            Search results
          </label>
          <input
            id="results-search"
            type="search"
            className="search-input"
            placeholder="Filter by ID, state, error…"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {results.length !== totalCount && results.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onDownloadFilteredCsv}
            >
              Export Filtered CSV
            </button>
          )}
        </div>
      </div>

      <div className="filter-pills" role="tablist" aria-label="Filter results">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={activeFilter === opt.id}
            className={`filter-pill ${activeFilter === opt.id ? 'is-active' : ''}`}
            onClick={() => onSelectFilter(opt.id)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="table-scroll">
        <table className="results-table">
          <thead>
            <tr>
              <th className="col-line">#</th>
              <th className="col-id sticky-col">Identifier</th>
              <th>Type</th>
              <th>Status</th>
              <th>Listing</th>
              <th>State</th>
              <th>Year</th>
              <th>Industry (NIC-2004)</th>
              <th>Company Type</th>
              <th>Reg. No.</th>
              <th className="col-details">Details / Exact Errors</th>
            </tr>
          </thead>
          <tbody>
            {results.length === 0 ? (
              <tr>
                <td colSpan={11} className="empty-filter-cell">
                  No results match the current filter.{' '}
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => {
                      onSelectFilter('all');
                      onSearchChange('');
                    }}
                  >
                    Reset filters
                  </button>
                </td>
              </tr>
            ) : (
              results.map((item) => {
                const isCin = item.entity_type === 'CIN';
                const isLlpin = item.entity_type === 'LLPIN';
                const naTitle = isLlpin
                  ? 'Not applicable to LLPIN'
                  : 'Unavailable due to invalid format';

                return (
                  <tr
                    key={`${item.line_number}-${item.input}`}
                    className={item.is_valid ? 'row-valid' : 'row-invalid'}
                  >
                    <td className="col-line mono">{item.line_number}</td>

                    <td className="col-id sticky-col">
                      <div className="id-cell">
                        <span className="mono id-text">{item.normalized}</span>
                        {item.input !== item.normalized && (
                          <span className="id-subtext">Raw: {item.input}</span>
                        )}
                      </div>
                    </td>

                    <td>
                      <span
                        className={`badge badge-type-${item.entity_type.toLowerCase()}`}
                      >
                        {item.entity_type}
                      </span>
                    </td>

                    <td>
                      <div className="status-cell">
                        <span
                          className={`badge ${
                            item.is_valid ? 'badge-valid' : 'badge-invalid'
                          }`}
                        >
                          {item.is_valid ? 'Valid Format' : 'Invalid'}
                        </span>
                        {item.is_valid && (
                          <span className="status-subtext">Not MCA verified</span>
                        )}
                      </div>
                    </td>

                    <td>
                      {isCin && item.listing_status ? (
                        <span
                          className={`listing-tag ${
                            item.listing_status === 'Listed'
                              ? 'listing-listed'
                              : 'listing-unlisted'
                          }`}
                        >
                          {item.listing_status}
                        </span>
                      ) : (
                        <NaCell title={naTitle} />
                      )}
                    </td>

                    <td>
                      {isCin && item.state_code ? (
                        <div className="stacked-cell">
                          <span className="mono code-strong">{item.state_code}</span>
                          <span className="cell-subtext">
                            {item.state_name || 'Unknown code'}
                          </span>
                        </div>
                      ) : (
                        <NaCell title={naTitle} />
                      )}
                    </td>

                    <td className="mono">
                      {isCin && item.incorporation_year !== null ? (
                        item.incorporation_year
                      ) : (
                        <NaCell title={naTitle} />
                      )}
                    </td>

                    <td>
                      {isCin && item.industry_code ? (
                        <div className="stacked-cell">
                          <span className="mono code-strong">{item.industry_code}</span>
                          <span className="cell-subtext">
                            {item.industry_description || 'Unmapped'}
                          </span>
                        </div>
                      ) : (
                        <NaCell title={naTitle} />
                      )}
                    </td>

                    <td>
                      {isCin && item.company_type_code ? (
                        <div className="stacked-cell">
                          <span className="mono code-strong">
                            {item.company_type_code}
                          </span>
                          <span className="cell-subtext">
                            {item.company_type_name || 'Unknown type'}
                          </span>
                        </div>
                      ) : (
                        <NaCell title={naTitle} />
                      )}
                    </td>

                    <td>
                      {item.registration_number ? (
                        <div className="stacked-cell">
                          <span className="mono code-strong">
                            {item.registration_number}
                          </span>
                          {isLlpin && (
                            <span className="cell-subtext">LLP sequential</span>
                          )}
                        </div>
                      ) : (
                        <NaCell title={naTitle} />
                      )}
                    </td>

                    <td className="col-details">
                      {item.errors.length > 0 ? (
                        <ul className="error-list">
                          {item.errors.map((err, idx) => (
                            <li key={idx}>{err}</li>
                          ))}
                        </ul>
                      ) : (
                        <div className="valid-note">
                          {isLlpin
                            ? 'Valid LLPIN structure. Listing, state, year, industry & company type are non-applicable.'
                            : 'Valid CIN structure and mapped MCA codes.'}
                        </div>
                      )}
                      {item.warnings.length > 0 && (
                        <ul className="warning-list">
                          {item.warnings.map((warn, idx) => (
                            <li key={idx}>{warn}</li>
                          ))}
                        </ul>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
