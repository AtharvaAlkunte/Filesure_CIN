import React, { useEffect, useMemo, useState } from 'react';
import { fetchReferenceData, validateIdentifiers } from './api.js';
import Header from './components/Header.jsx';
import InputPanel, { SAMPLE_INPUT } from './components/InputPanel.jsx';
import NoticeBanner from './components/NoticeBanner.jsx';
import ReferenceGuide from './components/ReferenceGuide.jsx';
import ResultsTable from './components/ResultsTable.jsx';
import SummaryCards from './components/SummaryCards.jsx';
import { downloadResultsCsv } from './utils/csv.js';

function matchesFilter(item, filter) {
  switch (filter) {
    case 'valid':
      return item.is_valid;
    case 'invalid':
      return !item.is_valid;
    case 'cin':
      return item.is_valid && item.entity_type === 'CIN';
    case 'llpin':
      return item.is_valid && item.entity_type === 'LLPIN';
    case 'listed':
      return (
        item.is_valid &&
        item.entity_type === 'CIN' &&
        item.listing_status === 'Listed'
      );
    case 'unlisted':
      return (
        item.is_valid &&
        item.entity_type === 'CIN' &&
        item.listing_status === 'Unlisted'
      );
    case 'all':
    default:
      return true;
  }
}

export default function App() {
  const [rawInput, setRawInput] = useState('');
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [referenceOpen, setReferenceOpen] = useState(false);
  const [referenceData, setReferenceData] = useState(null);

  const lines = useMemo(() => rawInput.split(/\r?\n/), [rawInput]);
  const nonEmptyCount = useMemo(
    () => lines.filter((line) => line.trim().length > 0).length,
    [lines]
  );

  useEffect(() => {
    if (referenceOpen && !referenceData) {
      fetchReferenceData()
        .then(setReferenceData)
        .catch(() => {
          // Reference guide is optional; silently keep panel ready to retry.
        });
    }
  }, [referenceOpen, referenceData]);

  const filteredResults = useMemo(() => {
    if (!response) return [];
    const q = searchQuery.trim().toLowerCase();
    return response.results.filter((item) => {
      if (!matchesFilter(item, activeFilter)) return false;
      if (!q) return true;
      const haystack = [
        item.input,
        item.normalized,
        item.entity_type,
        item.listing_status,
        item.state_code,
        item.state_name,
        item.incorporation_year,
        item.industry_code,
        item.industry_description,
        item.company_type_code,
        item.company_type_name,
        item.registration_number,
        ...item.errors,
        ...item.warnings,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [response, activeFilter, searchQuery]);

  const handleValidate = async () => {
    const trimmedLines = lines.filter((line) => line.trim().length > 0);
    if (trimmedLines.length === 0) {
      setApiError('Enter at least one CIN or LLPIN (one per line).');
      return;
    }

    setLoading(true);
    setApiError('');
    try {
      const data = await validateIdentifiers(lines);
      setResponse(data);
      setActiveFilter('all');
      setSearchQuery('');
    } catch (err) {
      setApiError(
        err.message ||
          'Unable to reach the FastAPI backend. Ensure it is running on port 8000.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setRawInput('');
    setResponse(null);
    setApiError('');
    setActiveFilter('all');
    setSearchQuery('');
  };

  const handleLoadSample = () => {
    setRawInput(SAMPLE_INPUT);
    setApiError('');
  };

  const handleDownloadAllCsv = () => {
    if (!response || response.results.length === 0) return;
    downloadResultsCsv(response.results, 'cin-llpin-validation-results.csv');
  };

  const handleDownloadFilteredCsv = () => {
    if (filteredResults.length === 0) return;
    downloadResultsCsv(
      filteredResults,
      `cin-llpin-results-${activeFilter}.csv`
    );
  };

  return (
    <div className="app-shell">
      <Header
        referenceOpen={referenceOpen}
        onToggleReference={() => setReferenceOpen((open) => !open)}
      />

      <main className="container main-content">
        <NoticeBanner disclaimer={response?.disclaimer} />

        {referenceOpen && <ReferenceGuide reference={referenceData} />}

        <InputPanel
          rawInput={rawInput}
          onChange={setRawInput}
          onValidate={handleValidate}
          onClear={handleClear}
          onLoadSample={handleLoadSample}
          onDownloadCsv={handleDownloadAllCsv}
          loading={loading}
          hasResults={Boolean(response && response.results.length > 0)}
          apiError={apiError}
          nonEmptyCount={nonEmptyCount}
        />

        {response ? (
          <>
            <SummaryCards
              summary={response.summary}
              activeFilter={activeFilter}
              onSelectFilter={setActiveFilter}
            />
            <ResultsTable
              results={filteredResults}
              totalCount={response.results.length}
              activeFilter={activeFilter}
              onSelectFilter={setActiveFilter}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onDownloadFilteredCsv={handleDownloadFilteredCsv}
            />
          </>
        ) : (
          <section className="empty-state" aria-label="Getting started">
            <p className="empty-state-title">No results yet</p>
            <p className="muted-text">
              Paste one or more CINs or LLPINs above and click{' '}
              <strong>Validate &amp; Decode</strong>, or click{' '}
              <button
                type="button"
                className="link-button"
                onClick={handleLoadSample}
              >
                Load Sample
              </button>{' '}
              to test valid, LLPIN, and invalid examples.
            </p>
          </section>
        )}
      </main>

      <footer className="app-footer">
        <div className="container footer-inner">
          <span>
            Offline regex &amp; MCA code mapping checker · No database, login, or external API calls.
          </span>
          <span>
            Always verify live company/LLP status on the official MCA portal.
          </span>
        </div>
      </footer>
    </div>
  );
}
