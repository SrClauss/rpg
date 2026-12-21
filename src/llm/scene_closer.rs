use crate::llm::environment_agent::EnvironmentAgent;
use crate::llm::orchestrator::NarrativeOrchestrator;
use crate::llm::skeleton_agent::SkeletonAgent;
use crate::narrative::chronicle::{ChronicleEntry, ChronicleEntryType};
use crate::narrative::entity_store::TargetSpecificModifier;
use crate::narrative::living_scene::{LivingScene, SceneResolutionReason};
use crate::state::CampaignState;
use serde::{Deserialize, Serialize};
use std::error::Error;

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct SceneClosureResult {
    pub chronicle_event_id: String,
    pub polished_chapter_text: String,
    pub scene_summary: String,
    pub resolution_reason: SceneResolutionReason,
    pub skeleton_was_corrupted: bool,
    pub affected_entities: Vec<String>,
    #[serde(default)]
    pub completed_act_number: u32,
    #[serde(default)]
    pub next_act_number: Option<u32>,
    #[serde(default)]
    pub next_act_title: Option<String>,
    #[serde(default)]
    pub campaign_ready_to_conclude: bool,
    #[serde(default)]
    pub total_acts: usize,
    #[serde(default)]
    pub progress_pct: u32,
}

pub struct SceneCloser;

impl SceneCloser {
    pub async fn close_and_consolidate(
        scene: &mut LivingScene,
        reason: SceneResolutionReason,
        state: &mut CampaignState,
        orchestrator: &NarrativeOrchestrator,
        skeleton_agent: &SkeletonAgent,
    ) -> Result<SceneClosureResult, Box<dyn Error>> {
        // 1. Gera resumo da cena viva a partir do histórico de turnos
        let mut turns_summary = String::new();
        let mut rules_history = Vec::new();
        let mut involved_actors = Vec::new();

        for turn in &scene.turn_history {
            turns_summary.push_str(&format!(
                "- Rodada/Turno {}: {} executou {}. Reação/Resultado: {}\n",
                turn.turn_number, turn.actor_name, turn.player_input, turn.environment_reaction
            ));

            if let Some(ref res) = turn.rules_result {
                rules_history.push(res.clone());
            }

            if !involved_actors.contains(&turn.actor_id) {
                involved_actors.push(turn.actor_id.clone());
            }
        }

        let summary = format!(
            "Cena '{}' em {} encerrada (Motivo: {:?}).\nTurnos ocorridos:\n{}",
            scene.title, scene.location, reason, turns_summary
        );

        scene.close_scene(reason.clone(), &summary);

        // 2. Registra entrada provisória para gerar o event_id na crônica
        let mut chronicle = state.get_chronicle_book()?;
        let mut entry = ChronicleEntry::new(
            scene.chapter,
            &scene.title,
            ChronicleEntryType::LivingSceneSummary,
            &summary,
            rules_history.clone(),
            involved_actors.clone(),
        );

        let event_id = chronicle.append_entry(&mut entry)?;

        // 3. Sincroniza HP/condições/XP dos heróis e aplica impactos nas entidades envolvidas
        let entity_store = state.get_entity_store()?;
        let hp_floor = if reason == SceneResolutionReason::PartyDefeated {
            Some(1)
        } else {
            None
        };
        EnvironmentAgent::sync_participants_to_store(
            scene,
            &entity_store,
            hp_floor,
            reason == SceneResolutionReason::PartyDefeated,
        );

        let completes_act = matches!(
            reason,
            SceneResolutionReason::ObjectivesCompleted | SceneResolutionReason::ManualResolution
        );
        if completes_act && !scene.xp_awarded {
            EnvironmentAgent::award_narrative_xp(scene, &entity_store, scene.chapter.max(1));
        }

        let mut affected_entity_ids = Vec::new();

        let world_entities = entity_store.list_world_entities().unwrap_or_default();
        for mut entity in world_entities {
            let matches_scene = summary.to_lowercase().contains(&entity.name.to_lowercase())
                || scene.location.to_lowercase().contains(&entity.name.to_lowercase());

            if matches_scene {
                let desc = format!("Participou ou esteve presente no evento '{}'", scene.title);
                let psych = format!(
                    "Testemunhou as ações do grupo durante o encerramento da cena em {}",
                    scene.location
                );

                entity.add_impact(
                    &event_id,
                    &desc,
                    &psych,
                    vec![TargetSpecificModifier {
                        target_actor_id: "*".to_string(),
                        dc_adjustment: 0,
                        dice_mode: None,
                        reason: "Reconhecimento das atitudes do grupo".to_string(),
                    }],
                );

                let _ = entity_store.save_world_entity(&entity);
                affected_entity_ids.push(entity.id);
            }
        }

        // 4. Avalia, repara e avança o Esqueleto Oculto + eventos autônomos
        let mut skeleton_corrupted = false;
        let mut completed_act_number = scene.chapter.max(1);
        let mut next_act_number: Option<u32> = None;
        let mut next_act_title: Option<String> = None;
        let mut campaign_ready_to_conclude = false;
        let mut total_acts: usize = 1;
        let mut progress_pct: u32 = 0;

        if let Some(ref mut manifest) = state.manifest {
            completed_act_number = manifest
                .hidden_skeleton
                .current_act()
                .map(|a| a.act_number)
                .unwrap_or(scene.chapter.max(1));

            if completes_act {
                // Marca ato atual como concluído antes/independentemente do reparo de atos futuros
                if let Some(act) = manifest.hidden_skeleton.current_act_mut() {
                    act.completed = true;
                }
            }

            let corrupted = skeleton_agent
                .evaluate_and_repair(
                    &mut manifest.hidden_skeleton,
                    &summary,
                    scene.chapter,
                )
                .await
                .unwrap_or(false);

            if completes_act
                && manifest.hidden_skeleton.current_act_index + 1
                    < manifest.hidden_skeleton.expected_acts.len()
            {
                manifest.hidden_skeleton.current_act_index += 1;
            }

            skeleton_corrupted = corrupted;
            total_acts = manifest.hidden_skeleton.expected_acts.len().max(1);
            campaign_ready_to_conclude = manifest.hidden_skeleton.all_acts_completed();
            progress_pct = manifest.hidden_skeleton.progress_pct(&manifest.status);

            if !campaign_ready_to_conclude {
                if let Some(next_act) = manifest.hidden_skeleton.current_act() {
                    next_act_number = Some(next_act.act_number);
                    next_act_title = Some(next_act.title.clone());
                }
            }

            if completes_act {
                let target_chapter = next_act_number.unwrap_or(completed_act_number + 1);
                let triggered_events = manifest
                    .hidden_skeleton
                    .trigger_due_world_events(target_chapter);
                for ev in triggered_events {
                    let mut ev_entry = ChronicleEntry::new(
                        target_chapter,
                        &format!("Evento Autônomo: {}", ev.description),
                        ChronicleEntryType::AutonomousEvent,
                        ev.impact_summary.as_deref().unwrap_or(&ev.description),
                        Vec::new(),
                        involved_actors.clone(),
                    );
                    let _ = chronicle.append_entry(&mut ev_entry);
                }
            }

            let _ = state.save_manifest();
        }

        // 5. Aciona a Dobradinha Literária (Gemini -> DeepSeek -> resumo direto)
        let literary_context = format!(
            "Cena: {}. Local: {}. Resumo dos Acontecimentos da Cena Viva:\n{}",
            scene.title, scene.location, summary
        );

        let polished_chapter = match orchestrator
            .generate_refined_narrative(
                &literary_context,
                "Consolidação e encerramento do capítulo com prosa poética e dramática.",
            )
            .await
        {
            Ok(p) => p,
            Err(e) => {
                eprintln!(
                    "[SCENE_CLOSER] Falha na dobradinha literária: {}. Usando resumo direto.",
                    e
                );
                format!("Capítulo: {}\n\n{}", scene.title, summary)
            }
        };

        // 6. Atualiza o livro da crônica com o capítulo final literário
        let mut final_chapter_entry = ChronicleEntry::new(
            scene.chapter,
            &format!("Capítulo: {}", scene.title),
            ChronicleEntryType::LiteraryChapter,
            &polished_chapter,
            rules_history,
            involved_actors,
        );
        let final_event_id = chronicle.append_entry(&mut final_chapter_entry)?;

        // 7. Atualiza o estado da campanha salvando a cena concluída e removendo do active_scene
        state.active_scene = None;
        let _ = state.save_active_scene();

        let clean_scene_summary = format!("{} — {}", scene.title, scene.location);

        Ok(SceneClosureResult {
            chronicle_event_id: final_event_id,
            polished_chapter_text: polished_chapter,
            scene_summary: clean_scene_summary,
            resolution_reason: reason,
            skeleton_was_corrupted: skeleton_corrupted,
            affected_entities: affected_entity_ids,
            completed_act_number,
            next_act_number,
            next_act_title,
            campaign_ready_to_conclude,
            total_acts,
            progress_pct,
        })
    }
}
