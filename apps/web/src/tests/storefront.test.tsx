// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { LanguageProvider, useLanguage } from '../contexts/AppContexts';

function LangProbe() {
  const { locale, dir, t, toggleLocale } = useLanguage();
  return (
    <div>
      <span data-testid="locale">{locale}</span>
      <span data-testid="dir">{dir}</span>
      <span data-testid="headline">{t.hero.headline}</span>
      <button onClick={toggleLocale}>Switch</button>
    </div>
  );
}

describe('SPICORA Bilingual Localization (EN LTR / AR RTL)', () => {
  it('defaults to Arabic RTL and switches cleanly to English LTR', () => {
    render(
      <LanguageProvider>
        <LangProbe />
      </LanguageProvider>
    );

    expect(screen.getByTestId('locale').textContent).toBe('ar');
    expect(screen.getByTestId('dir').textContent).toBe('rtl');
    expect(screen.getByTestId('headline').textContent).toBe('اكتشف المعنى الحقيقي للمذاق الأصيل.');

    fireEvent.click(screen.getByText('Switch'));

    expect(screen.getByTestId('locale').textContent).toBe('en');
    expect(screen.getByTestId('dir').textContent).toBe('ltr');
    expect(screen.getByTestId('headline').textContent).toBe('Discover the True Essence of Flavor.');
  });
});
