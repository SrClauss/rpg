import React, { useCallback, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Users, ArrowRight, AlertCircle } from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { useJourneyI18n } from '../i18n/journeyTranslations';
import {
  FullSrdSheetBuilder,
  type SrdSheetBuilderValue,
} from '../components/character/FullSrdSheetBuilder';

const API_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL ||
  'http://localhost:3001';

export const JoinRoomPage: React.FC = () => {
  const { roomCode = '' } = useParams();
  const { user, token } = useAuthStore();
  const { jt } = useJourneyI18n();
  const navigate = useNavigate();

  const [heroName, setHeroName] = useState(user?.name || 'Adventurer');
  const [heroRace, setHeroRace] = useState('human');
  const [heroClass, setHeroClass] = useState('fighter');
  const [sheet, setSheet] = useState<SrdSheetBuilderValue | null>(null);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSheetChange = useCallback((val: SrdSheetBuilderValue) => {
    setSheet(val);
  }, []);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoining(true);
    setError(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch(`${API_BASE}/api/campaigns/join`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          room_code: roomCode.trim().toUpperCase(),
          player_name: heroName.trim() || user?.name || 'Adventurer',
          class_name: heroClass,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message || `HTTP ${res.status}`);
        setJoining(false);
        return;
      }

      const campaignId = String(data.campaign_id || data.id || roomCode);
      const playerId = String(data.player_id || '');
      try {
        sessionStorage.setItem(
          `rpg_player_${campaignId}`,
          JSON.stringify({
            player_id: playerId,
            player_code: data.player_code || '',
            player_name: heroName.trim() || user?.name || 'Adventurer',
            room_code: data.room_code || roomCode.trim().toUpperCase(),
            is_host: Boolean(data.is_host),
          })
        );
      } catch {
        // ignore storage quota errors
      }

      // Immediately sync the invited player's full SRD 5.1 sheet to the campaign lobby
      if (playerId && sheet) {
        try {
          await fetch(`${API_BASE}/api/campaigns/${encodeURIComponent(campaignId)}/lobby/select-heroes`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
              player_id: playerId,
              heroes: [
                {
                  hero_id: playerId,
                  player_id: playerId,
                  name: heroName.trim() || user?.name || 'Adventurer',
                  race: heroRace,
                  class_name: heroClass,
                  stats: {
                    ...sheet.ability_scores,
                    ability_scores: sheet.ability_scores,
                    alignment: sheet.alignment,
                    background: sheet.background,
                    proficient_skills: sheet.proficient_skills,
                    skillProficiencies: sheet.proficient_skills,
                    languages: sheet.languages,
                  },
                },
              ],
            }),
          });
        } catch {
          // non-blocking: player can still edit in lobby
        }
      }

      let isLobby = data.campaign_status === 'lobby';
      if (!data.campaign_status) {
        try {
          const stateRes = await fetch(
            `${API_BASE}/api/campaigns/${encodeURIComponent(campaignId)}/state`,
            { headers }
          );
          if (stateRes.ok) {
            const stateData = await stateRes.json();
            isLobby = stateData.status === 'lobby';
          }
        } catch {
          // fallback to table if state check fails
        }
      }

      navigate(
        isLobby
          ? `/app/campaign/${encodeURIComponent(campaignId)}/lobby`
          : `/app/campaign/${encodeURIComponent(campaignId)}`,
        { replace: true }
      );
    } catch {
      setError('Erro de conexão com o servidor.');
      setJoining(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="p-6 sm:p-8 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl space-y-5">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-700/50">
            <Users className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-white">
              {jt('joinPageTitle')} · <span className="font-mono text-emerald-400">{roomCode.toUpperCase()}</span>
            </h1>
            <p className="text-xs text-slate-400">{jt('joinPageSubtitle')}</p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-700/60 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleJoin} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="join-hero-name" className="block text-xs font-medium text-slate-300 mb-1">
                {jt('joinHeroNameLabel')}
              </label>
              <input
                id="join-hero-name"
                type="text"
                required
                value={heroName}
                onChange={(e) => setHeroName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label htmlFor="join-hero-race" className="block text-xs font-medium text-slate-300 mb-1">
                Raça
              </label>
              <select
                id="join-hero-race"
                value={heroRace}
                onChange={(e) => setHeroRace(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              >
                <option value="human">Humano</option>
                <option value="elf">Elfo</option>
                <option value="dwarf">Anão</option>
                <option value="halfling">Halfling</option>
                <option value="dragonborn">Draconato</option>
                <option value="gnome">Gnomo</option>
                <option value="half_elf">Meio-Elfo</option>
                <option value="half_orc">Meio-Orc</option>
                <option value="tiefling">Tiefling</option>
              </select>
            </div>
            <div>
              <label htmlFor="join-hero-class" className="block text-xs font-medium text-slate-300 mb-1">
                Classe
              </label>
              <select
                id="join-hero-class"
                value={heroClass}
                onChange={(e) => setHeroClass(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              >
                <option value="barbarian">Bárbaro</option>
                <option value="bard">Bardo</option>
                <option value="cleric">Clérigo</option>
                <option value="druid">Druida</option>
                <option value="fighter">Guerreiro</option>
                <option value="monk">Monge</option>
                <option value="paladin">Paladino</option>
                <option value="ranger">Patrulheiro</option>
                <option value="rogue">Ladino</option>
                <option value="sorcerer">Feiticeiro</option>
                <option value="warlock">Bruxo</option>
                <option value="wizard">Mago</option>
              </select>
            </div>
          </div>

          <FullSrdSheetBuilder idPrefix="join" onChange={handleSheetChange} />

          <button
            type="submit"
            disabled={joining}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{joining ? jt('loading') : jt('joinEnterTableBtn')}</span>
            {!joining && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>
      </div>
    </div>
  );
};
