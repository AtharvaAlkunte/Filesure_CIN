import React from 'react';

export const SAMPLE_INPUT = [
  'L17110MH1973PLC019786',
  'L85110KA1981PLC013115',
  'U72900DL2021PTC384512',
  'u74999tg2022opc045678',
  'U72900UR2019NPL010234',
  'AAB-1234',
  'ACA-9876',
  'AAA1234',
  'AAA-0000',
  'U00000ZZ2099XYZ000000',
  'U72900 KA2020PTC123456',
  'X72A00DL1800P1C12345Z',
  'NOT_VALID_99',
].join('\n');

export default function InputPanel({
  rawInput,
  onChange,
  onValidate,
  onClear,
  onLoadSample,
  onDownloadCsv,
  loading,
  hasResults,
  apiError,
  nonEmptyCount,
}) {
  const handleKeyDown = (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      if (!loading && nonEmptyCount > 0) {
        onValidate();
      }
    }
  };

  return (
    <section className="card input-card" aria-labelledby="input-heading">
      <div className="input-header">
        <div>
          <h2 id="input-heading">Enter CINs or LLPINs</h2>
          <p className="muted-text">
            Paste one identifier per line. Blank lines are ignored and lowercase letters are normalized automatically.
          </p>
        </div>
        <div className="input-meta">
          <span className="line-counter">
            {nonEmptyCount} {nonEmptyCount === 1 ? 'entry' : 'entries'}
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onLoadSample}
            disabled={loading}
          >
            Load Sample
          </button>
        </div>
      </div>

      <label htmlFor="identifier-textarea" className="sr-only">
        CIN or LLPIN list, one per line
      </label>
      <textarea
        id="identifier-textarea"
        className="identifier-textarea"
        value={rawInput}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={'L17110MH1973PLC019786\nU72900KA2020PTC123456\nAAB-1234'}
        rows={6}
        spellCheck="false"
        autoComplete="off"
      />

      {apiError && (
        <div className="inline-error" role="alert">
          {apiError}
        </div>
      )}

      <div className="action-bar">
        <div className="action-group-left">
          <button
            type="button"
            className="btn btn-primary"
            onClick={onValidate}
            disabled={loading || nonEmptyCount === 0}
          >
            {loading ? 'Validating…' : 'Validate & Decode'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClear}
            disabled={loading && !rawInput && !hasResults}
          >
            Clear
          </button>
          <span className="shortcut-hint">Ctrl+Enter</span>
        </div>

        <button
          type="button"
          className="btn btn-outline"
          onClick={onDownloadCsv}
          disabled={!hasResults}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Download CSV
        </button>
      </div>
    </section>
  );
}
