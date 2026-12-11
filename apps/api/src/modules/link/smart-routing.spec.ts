import {
  evaluateSmartRouting,
  extractOrderedLanguagePreferences,
  SmartRoutingRuleSchema,
  type SmartRoutingRule,
} from '@repo/shared';

describe('Smart Routing Engine (@repo/shared)', () => {
  it('sorts Accept-Language entries descending by RFC 9110 q quality weights', () => {
    const groups = extractOrderedLanguagePreferences('fr-CA;q=0.4, es-BO;q=0.9, en-US;q=0.8');
    expect(groups).toEqual([
      ['es-bo', 'es'],
      ['en-us', 'en'],
      ['fr-ca', 'fr'],
    ]);
  });

  it('evaluates country, language, device, and OS deterministically with fallback', () => {
    const rules: SmartRoutingRule[] = [
      {
        id: 'es-mobile',
        label: 'Spanish Mobile App',
        destinationUrl: 'https://example.com/es-app',
        languages: ['es'],
        devices: ['mobile'],
      },
      {
        id: 'us-desktop',
        label: 'US Desktop Landing',
        destinationUrl: 'https://example.com/us-web',
        countries: ['US'],
        os: ['macOS', 'Windows'],
      },
    ];

    const matchEs = evaluateSmartRouting(rules, 'https://example.com/default', {
      acceptLanguage: 'en-US;q=0.7, es-ES;q=0.95',
      device: 'mobile',
      os: 'iOS',
    });
    expect(matchEs.matchedRule?.id).toBe('es-mobile');
    expect(matchEs.destinationUrl).toBe('https://example.com/es-app');

    const matchUs = evaluateSmartRouting(rules, 'https://example.com/default', {
      country: 'us',
      device: 'desktop',
      os: 'macOS',
    });
    expect(matchUs.matchedRule?.id).toBe('us-desktop');
    expect(matchUs.destinationUrl).toBe('https://example.com/us-web');

    const fallback = evaluateSmartRouting(rules, 'https://example.com/default', {
      country: 'DE',
      device: 'desktop',
      os: 'Linux',
    });
    expect(fallback.matchedRule).toBeNull();
    expect(fallback.destinationUrl).toBe('https://example.com/default');
  });

  it('rejects credentialed or javascript URLs in SmartRoutingRuleSchema', () => {
    expect(
      SmartRoutingRuleSchema.safeParse({
        id: 'bad-1',
        destinationUrl: 'https://user:pass@evil.com/path',
      }).success,
    ).toBe(false);

    expect(
      SmartRoutingRuleSchema.safeParse({
        id: 'bad-2',
        destinationUrl: 'javascript:alert(1)',
      }).success,
    ).toBe(false);
  });
});
