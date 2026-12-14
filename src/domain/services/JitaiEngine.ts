import type {
  CheckinRecord,
  CommunicationStyle,
  LibraryFeedbackItem,
} from '../entities/AppState';
import type { LibraryCardId } from '../entities/LibraryCard';

export type JitaiClassId =
  | 'hiperativacao_alerta'
  | 'sobrecarga_sensorial'
  | 'neblina_alexitimia'
  | 'inquietacao_ruminacao'
  | 'bateria_critica'
  | 'desgaste_acumulado';

export interface JitaiTriggerReason {
  code: string;
  labelKey: string;
}

export interface JitaiCardRecommendation {
  cardId: LibraryCardId;
  markedHelpfulBefore: boolean;
  adaptationNoteKey?: string;
}

export interface JitaiEvaluationResult {
  matchedClasses: JitaiClassId[];
  triggerReasons: JitaiTriggerReason[];
  recommendations: JitaiCardRecommendation[];
  effectiveStyle: CommunicationStyle;
  forcedDirectStyle: boolean;
  exploratoryTone: boolean;
  showCumulativeWearNote: boolean;
}

const MAX_CONSECUTIVE_GAP_MS = 72 * 60 * 60 * 1000; // 72 hours guard against false-positive streaks

const MOTOR_EFFORT_CARDS: ReadonlySet<LibraryCardId> = new Set(['card-3', 'card-6']);
const SINK_REQUIRED_CARDS: ReadonlySet<LibraryCardId> = new Set(['card-2']);

/**
 * Checks if there are 3+ consecutive check-ins (newest first, starting from `recordsDesc[0]`)
 * with high masking (`>= 3`) or no recovery (`=== 'nao'`), without multi-day pauses (> 72h)
 * between adjacent records.
 */
export function hasConsecutiveCumulativeWear(records: readonly CheckinRecord[]): boolean {
  if (records.length < 3) {
    return false;
  }

  const sortedDesc = [...records].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );

  let streak = 0;
  for (let i = 0; i < sortedDesc.length; i += 1) {
    const item = sortedDesc[i];
    const isHighWear =
      (item.esforcoMasking !== undefined && item.esforcoMasking >= 3) ||
      item.recuperacao === 'nao';

    if (!isHighWear) {
      break;
    }

    if (i > 0) {
      const prevTime = new Date(sortedDesc[i - 1].timestamp).getTime();
      const currTime = new Date(item.timestamp).getTime();
      if (
        Number.isFinite(prevTime) &&
        Number.isFinite(currTime) &&
        prevTime - currTime > MAX_CONSECUTIVE_GAP_MS
      ) {
        break;
      }
    }

    streak += 1;
    if (streak >= 3) {
      return true;
    }
  }

  return false;
}

export class JitaiEngine {
  /**
   * Deterministic Specification + Strategy evaluation of post-check-in suggestions.
   * Pure domain service: zero React/DOM dependencies.
   */
  evaluate(params: {
    current: CheckinRecord;
    allCheckinsIncludingCurrent: readonly CheckinRecord[];
    libraryFeedback: Record<string, LibraryFeedbackItem>;
    preferredStyle: CommunicationStyle;
  }): JitaiEvaluationResult {
    const {
      current,
      allCheckinsIncludingCurrent,
      libraryFeedback,
      preferredStyle,
    } = params;

    const sinais = new Set(current.sinaisCorporais);
    const contexto = new Set(current.contexto);
    const rotulo = new Set(current.rotuloOpcional ?? []);

    const matchedClasses: JitaiClassId[] = [];
    const triggerReasons: JitaiTriggerReason[] = [];
    const candidatePool: LibraryCardId[] = [];

    const addReason = (code: string, labelKey: string) => {
      if (!triggerReasons.some((r) => r.code === code)) {
        triggerReasons.push({ code, labelKey });
      }
    };

    const addCandidates = (cards: readonly LibraryCardId[]) => {
      for (const cardId of cards) {
        if (!candidatePool.includes(cardId)) {
          candidatePool.push(cardId);
        }
      }
    };

    // Class 1: Hiperativação / Alerta
    const isClass1 =
      current.estadoResposta === 'agitado' ||
      rotulo.has('alerta_tenso') ||
      sinais.has('coracao_acelerado') ||
      sinais.has('mandibula_tensa') ||
      sinais.has('ombros_rigidos');

    if (isClass1) {
      matchedClasses.push('hiperativacao_alerta');
      addCandidates(['card-1', 'card-2', 'card-3']);

      if (current.estadoResposta === 'agitado') {
        addReason('estado_agitado', 'checkin.triggers.estado_agitado');
      }
      if (rotulo.has('alerta_tenso')) {
        addReason('rotulo_alerta_tenso', 'checkin.states.alerta_tenso');
      }
      if (sinais.has('coracao_acelerado')) {
        addReason('sinal_coracao_acelerado', 'checkin.signals.coracao_acelerado');
      }
      if (sinais.has('mandibula_tensa') || sinais.has('ombros_rigidos')) {
        addReason('sinal_mandibula_tensa', 'checkin.signals.mandibula_tensa');
      }
    }

    // Class 2: Sobrecarga Sensorial
    const isHighSensoryScale =
      current.cargaSensorial !== undefined && current.cargaSensorial >= 4;
    const isChaoticSensoryContext =
      contexto.has('luz_forte') ||
      contexto.has('local_barulhento') ||
      contexto.has('multidao') ||
      contexto.has('ruido_continuo');
    const isClass2 = isHighSensoryScale || isChaoticSensoryContext;

    if (isClass2) {
      matchedClasses.push('sobrecarga_sensorial');
      addCandidates(['card-5', 'card-2', 'card-4']);

      if (isHighSensoryScale) {
        addReason('carga_sensorial_alta', 'checkin.triggers.carga_sensorial_alta');
      }
      if (contexto.has('luz_forte')) {
        addReason('ctx_luz_forte', 'checkin.contexts.luz_forte');
      }
      if (contexto.has('local_barulhento') || contexto.has('ruido_continuo')) {
        addReason('ctx_local_barulhento', 'checkin.contexts.local_barulhento');
      }
      if (contexto.has('multidao')) {
        addReason('ctx_multidao', 'checkin.contexts.multidao');
      }
    }

    // Class 3: Neblina / Alexitimia
    const isClass3 =
      sinais.has('nao_identifico') ||
      sinais.has('cabeca_cheia') ||
      rotulo.has('nao_sei_nomear');

    if (isClass3) {
      matchedClasses.push('neblina_alexitimia');
      addCandidates(['card-7', 'card-4']);

      if (sinais.has('nao_identifico')) {
        addReason('sinal_nao_identifico', 'checkin.signals.nao_identifico');
      }
      if (sinais.has('cabeca_cheia')) {
        addReason('sinal_cabeca_cheia', 'checkin.signals.cabeca_cheia');
      }
      if (rotulo.has('nao_sei_nomear')) {
        addReason('rotulo_nao_sei_nomear', 'checkin.states.nao_sei_nomear');
      }
    }

    // Class 4: Inquietação / Ruminação
    const effectiveEnergyForRumination = current.energia ?? 3;
    const isClass4 =
      (sinais.has('inquietacao_fisica') || rotulo.has('inquieto_repetitivo')) &&
      effectiveEnergyForRumination >= 3;

    if (isClass4) {
      matchedClasses.push('inquietacao_ruminacao');
      addCandidates(['card-6', 'card-3']);

      if (sinais.has('inquietacao_fisica')) {
        addReason('sinal_inquietacao_fisica', 'checkin.signals.inquietacao_fisica');
      }
      if (rotulo.has('inquieto_repetitivo')) {
        addReason('rotulo_inquieto_repetitivo', 'checkin.states.inquieto_repetitivo');
      }
    }

    // Class 5: Bateria Crítica / Desligamento
    const isClass5 =
      (current.energia !== undefined && current.energia <= 2) ||
      current.estadoResposta === 'desligando' ||
      rotulo.has('sem_bateria');

    if (isClass5) {
      matchedClasses.push('bateria_critica');
      addCandidates(['card-5', 'card-8']);

      if (current.energia !== undefined && current.energia <= 2) {
        addReason('energia_baixa', 'checkin.triggers.energia_baixa');
      }
      if (current.estadoResposta === 'desligando') {
        addReason('estado_desligando', 'checkin.triggers.estado_desligando');
      }
      if (rotulo.has('sem_bateria')) {
        addReason('rotulo_sem_bateria', 'checkin.states.sem_bateria');
      }
    }

    // Class 6: Desgaste Acumulado
    const isClass6 = hasConsecutiveCumulativeWear(allCheckinsIncludingCurrent);
    if (isClass6) {
      matchedClasses.push('desgaste_acumulado');
      addCandidates(['card-8', 'card-7']);
      addReason('desgaste_acumulado', 'checkin.triggers.desgaste_acumulado');
    }

    // Global Safety Locks
    const hasNoSinkLock =
      contexto.has('transporte') || contexto.has('sem_espaco_privado');
    const hasLowBatteryMotorLock = isClass5;
    const hasRuminationSilenceLock = isClass4;

    const safeCandidates = candidatePool.filter((cardId) => {
      if (hasNoSinkLock && SINK_REQUIRED_CARDS.has(cardId)) {
        return false;
      }
      if (hasLowBatteryMotorLock && MOTOR_EFFORT_CARDS.has(cardId)) {
        return false;
      }
      if (hasRuminationSilenceLock && cardId === 'card-5') {
        return false;
      }
      return true;
    });

    // Prioritize cards marked as 'ajudou' previously, deprioritize 'nao_funcionou', preserving deterministic class order
    const scoreRating = (cardId: LibraryCardId): number => {
      const rating = libraryFeedback[cardId]?.rating;
      if (rating === 'ajudou') return 2;
      if (rating === 'nao_funcionou') return 0;
      return 1;
    };

    const sortedCandidates = [...safeCandidates].sort((a, b) => {
      const diff = scoreRating(b) - scoreRating(a);
      if (diff !== 0) {
        return diff;
      }
      return safeCandidates.indexOf(a) - safeCandidates.indexOf(b);
    });

    const selectedCards = sortedCandidates.slice(0, 2);

    const forcedDirectStyle = isHighSensoryScale || isClass5;
    const effectiveStyle: CommunicationStyle = forcedDirectStyle
      ? 'direto'
      : preferredStyle;

    const recommendations: JitaiCardRecommendation[] = selectedCards.map((cardId) => {
      const markedHelpfulBefore = libraryFeedback[cardId]?.rating === 'ajudou';
      const adaptationNoteKey =
        cardId === 'card-4' && isClass2
          ? 'checkin.jitai.adapt_card4_single_point'
          : undefined;

      return {
        cardId,
        markedHelpfulBefore,
        adaptationNoteKey,
      };
    });

    return {
      matchedClasses,
      triggerReasons,
      recommendations,
      effectiveStyle,
      forcedDirectStyle,
      exploratoryTone: isClass3,
      showCumulativeWearNote: isClass6,
    };
  }
}

export const defaultJitaiEngine = new JitaiEngine();
