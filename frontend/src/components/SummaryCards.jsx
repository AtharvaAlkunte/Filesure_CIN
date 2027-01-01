import React from 'react';

const CARDS = [
  { key: 'total', label: 'Total', filter: 'all', tone: 'neutral', hint: 'Non-empty lines' },
  { key: 'valid', label: 'Valid Format', filter: 'valid', tone: 'success', hint: 'Not MCA verified' },
  { key: 'invalid', label: 'Invalid', filter: 'invalid', tone: 'danger', hint: 'Format or code errors' },
  { key: 'companies', label: 'Companies', filter: 'cin', tone: 'info', hint: 'Valid CINs' },
  { key: 'llps', label: 'LLPs', filter: 'llpin', tone: 'purple', hint: 'Valid LLPINs' },
  { key: 'listed', label: 'Listed', filter: 'listed', tone: 'teal', hint: 'CIN prefix L' },
  { key: 'unlisted', label: 'Unlisted', filter: 'unlisted', tone: 'slate', hint: 'CIN prefix U' },
];

export default function SummaryCards({ summary, activeFilter, onSelectFilter }) {
  return (
    <section className="summary-grid" aria-label="Validation summary counts">
      {CARDS.map((card) => {
        const isActive = activeFilter === card.filter;
        return (
          <button
            key={card.key}
            type="button"
            className={`summary-card tone-${card.tone} ${isActive ? 'is-active' : ''}`}
            onClick={() => onSelectFilter(isActive && card.filter !== 'all' ? 'all' : card.filter)}
            title={`Filter table by ${card.label}`}
          >
            <span className="summary-label">{card.label}</span>
            <span className="summary-value">{summary[card.key]}</span>
            <span className="summary-hint">{card.hint}</span>
          </button>
        );
      })}
    </section>
  );
}
