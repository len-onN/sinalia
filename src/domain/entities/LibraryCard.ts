import type { CommunicationStyle } from './AppState';

export type LibraryCardId =
  | 'card-1'
  | 'card-2'
  | 'card-3'
  | 'card-4'
  | 'card-5'
  | 'card-6'
  | 'card-7'
  | 'card-8';

export type LibraryContextTag =
  | 'em_publico'
  | 'trabalho'
  | 'em_casa'
  | 'baixa_energia';

export interface ParallelStateLink {
  questionKey: string;
  targetCardId: LibraryCardId;
}

export interface LibraryCardDefinition {
  id: LibraryCardId;
  number: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  titleKey: string;
  durationKey: string;
  contexts: LibraryContextTag[];
  requiresSink: boolean;
  requiresMotorEffort: boolean;
  styleKeys: Record<CommunicationStyle, string>;
  whenHelpsKey: string;
  contraindicationsKey: string;
  parallelStates: [ParallelStateLink, ParallelStateLink];
}
