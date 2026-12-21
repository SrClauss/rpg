/**
 * dev_drawer.test.tsx
 * Comprehensive Vitest Unit Tests for DevDrawer and Scenario Simulator.
 * Location: src/__tests__/dev_drawer.test.tsx
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { useTacticalStore } from '../store/useTacticalStore';
import { DevDrawer, JSON_TEMPLATES } from '../components/DevDrawer';

describe('DevDrawer Component & Scenario Simulator Suite', () => {
  beforeEach(() => {
    useTacticalStore.setState({
      scene: null,
      sceneMode: 'descriptive',
      activeTurnTokenId: null,
      selectedTokenId: null,
      hoveredToken: null,
      isDevDrawerOpen: false,
      selectedScenarioKey: null,
      eventLogs: [],
      roomCode: 'DEV-01',
      campaignId: 'campaign_alpha',
    });
  });

  it('renders floating toggle button when drawer is closed', () => {
    const html = renderToStaticMarkup(<DevDrawer isOpen={false} />);
    expect(html).toContain('Simulador Dev');
    expect(html).toContain('Descritivo');
    expect(html).toContain('translate-x-full');
  });

  it('renders open slide-over panel with header and 3 tabs when open', () => {
    const html = renderToStaticMarkup(<DevDrawer isOpen={true} />);
    expect(html).toContain('Simulador Tático &amp; Dev');
    expect(html).toContain('#DEV-01');
    expect(html).toContain('Controles &amp; Cenários');
    expect(html).toContain('Injetor JSON');
    expect(html).toContain('Logs');
    expect(html).toContain('translate-x-0');
  });

  it('renders interactive mode toggles for descriptive and combat', () => {
    useTacticalStore.getState().loadDemoScenario('ambush');
    const html = renderToStaticMarkup(<DevDrawer isOpen={true} />);
    expect(html).toContain('Modo Interativo de Cena');
    expect(html).toContain('Modo Descritivo');
    expect(html).toContain('Modo Combate');
    expect(html).toContain('Tokens travados');
    expect(html).toContain('Halos Dijkstra');
  });

  it('displays active turn token and turn advance button', () => {
    useTacticalStore.getState().loadDemoScenario('ambush');
    const html = renderToStaticMarkup(<DevDrawer isOpen={true} />);
    expect(html).toContain('Gerenciador de Turnos');
    expect(html).toContain('Rodada #1');
    expect(html).toContain('Próximo Turno (Avançar Iniciativa)');
    expect(html).toContain('Valeros, o Guardião');
  });

  it('renders single-letter initial badges in participant picker per user directive', () => {
    useTacticalStore.getState().loadDemoScenario('village');
    const html = renderToStaticMarkup(<DevDrawer isOpen={true} />);
    expect(html).toContain('Seletor de Participante Ativo');
    // Valeros -> 'V'
    expect(html).toContain('>V<');
    // Lyra -> 'L'
    expect(html).toContain('>L<');
    // Ancião Aldous -> 'A'
    expect(html).toContain('>A<');
  });

  it('renders the 3 demo scenario loader cards with proper biome and mode tags', () => {
    const html = renderToStaticMarkup(<DevDrawer isOpen={true} />);
    expect(html).toContain('Vila Serena de Oakhaven');
    expect(html).toContain('Emboscada na Floresta');
    expect(html).toContain('Câmara do Trono Carmesim');
    expect(html).toContain('Descritivo');
    expect(html).toContain('Combate');
    expect(html).toContain('Chefe Lendário');
  });

  it('contains all 5 mandatory raw JSON event templates with valid syntax', () => {
    const requiredTypes = [
      'INITIAL_SYNC',
      'SCENE_STARTED',
      'SCENE_MOVED',
      'SCENE_TURN_ENDED',
      'TURN_PROCESSED',
    ];

    for (const type of requiredTypes) {
      expect(JSON_TEMPLATES[type]).toBeDefined();
      expect(JSON_TEMPLATES[type].template.type).toBe(type);
      // Validate that JSON serializes and deserializes cleanly
      const str = JSON.stringify(JSON_TEMPLATES[type].template);
      const parsed = JSON.parse(str);
      expect(parsed.type).toBe(type);
    }
  });

  it('dispatches JSON templates via store injectRawJson cleanly', () => {
    // Test INITIAL_SYNC injection
    const initialSyncRes = useTacticalStore
      .getState()
      .injectRawJson(JSON.stringify(JSON_TEMPLATES.INITIAL_SYNC.template));
    expect(initialSyncRes.success).toBe(true);
    expect(useTacticalStore.getState().roomCode).toBe('DEV-01');

    // Test SCENE_STARTED injection
    const sceneStartedRes = useTacticalStore
      .getState()
      .injectRawJson(JSON.stringify(JSON_TEMPLATES.SCENE_STARTED.template));
    expect(sceneStartedRes.success).toBe(true);
    expect(useTacticalStore.getState().scene?.title).toBe(
      'Cripta dos Ancestrais Esquecidos'
    );

    // Test TURN_PROCESSED injection
    const turnRes = useTacticalStore
      .getState()
      .injectRawJson(JSON.stringify(JSON_TEMPLATES.TURN_PROCESSED.template));
    expect(turnRes.success).toBe(true);
  });
});
