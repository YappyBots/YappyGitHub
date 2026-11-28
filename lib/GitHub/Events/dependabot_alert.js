const EventResponse = require('../EventResponse');

class DependabotCreated extends EventResponse {
  constructor(...args) {
    super(...args, {
      description: 'This event is fired when a vulnerability alert is created',
    });
  }

  embed({ action, alert }) {
    const details = this._extractAlertDetails(alert);

    return {
      color: '#8e44ad',
      title: this._formatSummary(action, details),
      url: alert?.html_url,
      description: action === 'created' ? this._formatDescription(details) : '',
    };
  }

  text({ action, alert }) {
    const details = this._extractAlertDetails(alert);
    const affecting = details.vulnerableVersionRange
      ? ` affecting **${details.vulnerableVersionRange}**`
      : '';
    const ref = details.referenceUrl ? ` <${details.referenceUrl}>` : '';

    return [`🛡 ${this._formatSummary(action, details)}${affecting}.${ref}`];
  }

  _extractAlertDetails(alert = {}) {
    const { dependency, security_vulnerability, security_advisory } = alert;
    const { name = 'unknown', ecosystem } = dependency?.package || {};
    const {
      cve_id,
      ghsa_id,
      severity = 'unknown',
      summary,
      references = [],
      vulnerabilities = [],
    } = security_advisory || {};

    // GitHub payloads occasionally omit alert.security_vulnerability (e.g. certain advisory states);
    // fall back to the matching advisory vulnerability entry when available.
    const matchingVulnerability =
      security_vulnerability ??
      vulnerabilities.find(
        (v) => v.package?.name === name && v.package?.ecosystem === ecosystem
      );

    return {
      name,
      ecosystem,
      cveId: cve_id,
      ghsaId: ghsa_id,
      severity,
      summary,
      referenceUrl: references.find((v) => v?.url)?.url,
      vulnerableVersionRange: matchingVulnerability?.vulnerable_version_range,
    };
  }

  _formatSummary(action, { name, ecosystem, severity }) {
    const pkg = ecosystem ? `\`${name}\` (${ecosystem})` : `\`${name}\``;
    return `${this.formatAction(
      action
    )} a ${severity} dependabot alert for ${pkg}`;
  }

  _formatDescription({ summary, vulnerableVersionRange, cveId, ghsaId }) {
    const affecting = vulnerableVersionRange
      ? ` affecting \`${vulnerableVersionRange}\``
      : '';
    const lead = summary ? `${summary}${affecting}.` : affecting.trim();

    const classifications = [
      cveId && `[${cveId}](https://nvd.nist.gov/vuln/detail/${cveId})`,
      ghsaId && `[${ghsaId}](https://github.com/advisories/${ghsaId})`,
    ].filter(Boolean);

    const lines = [];
    if (lead) lines.push(lead);
    if (classifications.length) {
      if (lines.length) lines.push('');
      lines.push(`Classified as ${classifications.join(', ')}`);
    }
    return lines.join('\n');
  }

  formatAction(str) {
    return this.capitalize(str?.replace('_', ' '));
  }
}

module.exports = DependabotCreated;
