const FORMULA_PREFIX = /^[=+\-@\t\r]/;

function csvCell(value) {
  const text = value === null || value === undefined ? 'N/A' : String(value);
  // Mitigate CSV formula injection when opened in spreadsheet tools.
  const safe = FORMULA_PREFIX.test(text) ? `'${text}` : text;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildCsvContent(results) {
  const headers = [
    'Line',
    'Input',
    'Normalized',
    'Entity Type',
    'Format Valid',
    'Verification Status',
    'Listing Status',
    'State Code',
    'State Name',
    'Incorporation Year',
    'Industry Code',
    'Industry Description',
    'Company Type Code',
    'Company Type Name',
    'Registration Number',
    'Errors',
    'Warnings',
  ];

  const rows = results.map((item) => {
    const isCin = item.entity_type === 'CIN';
    return [
      item.line_number,
      item.input,
      item.normalized,
      item.entity_type,
      item.is_valid ? 'Valid' : 'Invalid',
      item.verification_status,
      isCin && item.listing_status ? item.listing_status : 'N/A',
      isCin && item.state_code ? item.state_code : 'N/A',
      isCin && item.state_name ? item.state_name : 'N/A',
      isCin && item.incorporation_year !== null ? item.incorporation_year : 'N/A',
      isCin && item.industry_code ? item.industry_code : 'N/A',
      isCin && item.industry_description ? item.industry_description : 'N/A',
      isCin && item.company_type_code ? item.company_type_code : 'N/A',
      isCin && item.company_type_name ? item.company_type_name : 'N/A',
      item.registration_number ?? 'N/A',
      item.errors.length ? item.errors.join(' | ') : '',
      item.warnings.length ? item.warnings.join(' | ') : '',
    ]
      .map(csvCell)
      .join(',');
  });

  return [headers.map(csvCell).join(','), ...rows].join('\r\n');
}

export function downloadResultsCsv(results, filename = 'cin-llpin-validation-results.csv') {
  const csv = buildCsvContent(results);
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
